export function AuthFeedback({
  error,
  notice,
}: {
  error?: string | null
  notice?: string | null
}) {
  return (
    <>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      {notice ? (
        <p role="status" className="text-sm text-emerald-300">
          {notice}
        </p>
      ) : null}
    </>
  )
}
