import { PassThrough } from "node:stream"

import type { EntryContext, RouterContextProvider } from "react-router"
import { createReadableStreamFromReadable } from "@react-router/node"
import { ServerRouter } from "react-router"
import { isbot } from "isbot"
import type { RenderToPipeableStreamOptions } from "react-dom/server"
import { renderToPipeableStream } from "react-dom/server"

import { log, logError, newRequestId } from "~/lib/logger.server"

export const streamTimeout = 5_000

function applySecurityHeaders(request: Request, headers: Headers) {
  const url = new URL(request.url)
  const https =
    url.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https"

  headers.set("X-Content-Type-Options", "nosniff")
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin")
  headers.set("X-Frame-Options", "DENY")
  headers.set("Content-Security-Policy", "frame-ancestors 'self'")
  headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), payment=(), usb=(), geolocation=(self)"
  )
  if (https) {
    headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    )
  }
}

export default function handleRequest(
  request: Request,
  responseStatusCode: number,
  responseHeaders: Headers,
  routerContext: EntryContext,
  loadContext: RouterContextProvider
) {
  const startedAt = Date.now()
  const requestId =
    request.headers.get("x-request-id")?.slice(0, 64) || newRequestId()
  const path = new URL(request.url).pathname

  responseHeaders.set("x-request-id", requestId)
  applySecurityHeaders(request, responseHeaders)

  const finish = (status: number) => {
    log("info", "http_document", {
      requestId,
      method: request.method,
      path,
      status,
      durationMs: Date.now() - startedAt,
    })
  }

  if (request.method.toUpperCase() === "HEAD") {
    finish(responseStatusCode)
    return new Response(null, {
      status: responseStatusCode,
      headers: responseHeaders,
    })
  }

  return new Promise<Response>((resolve, reject) => {
    let shellRendered = false
    const userAgent = request.headers.get("user-agent")

    const readyOption: keyof RenderToPipeableStreamOptions =
      (userAgent && isbot(userAgent)) || routerContext.isSpaMode
        ? "onAllReady"
        : "onShellReady"

    const timeoutId: ReturnType<typeof setTimeout> | undefined = setTimeout(
      () => abort(),
      streamTimeout + 1_000
    )

    const { pipe, abort } = renderToPipeableStream(
      <ServerRouter context={routerContext} url={request.url} />,
      {
        [readyOption]() {
          shellRendered = true
          const body = new PassThrough({
            final(callback) {
              clearTimeout(timeoutId)
              callback()
            },
          })
          const stream = createReadableStreamFromReadable(body)

          responseHeaders.set("Content-Type", "text/html")
          finish(responseStatusCode)

          pipe(body)

          resolve(
            new Response(stream, {
              headers: responseHeaders,
              status: responseStatusCode,
            })
          )
        },
        onShellError(error: unknown) {
          clearTimeout(timeoutId)
          finish(500)
          logError("http_document_shell_error", error, { requestId, path })
          reject(error)
        },
        onError(error: unknown) {
          responseStatusCode = 500
          if (shellRendered) {
            logError("http_document_stream_error", error, { requestId, path })
          }
        },
      }
    )
  })
}
