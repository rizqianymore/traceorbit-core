import { type RouteConfig, index, route } from "@react-router/dev/routes"

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("logout", "routes/logout.ts"),
  route("reset-password", "routes/reset-password.tsx"),
  route("auth/callback", "routes/auth.callback.ts"),
  route("api/health", "routes/api.health.ts"),
  route("api/history", "routes/api.history.ts"),
  route("api/agent", "routes/api.agent.ts"),
  route("api/live", "routes/api.live.ts"),
  route("api/live/stream", "routes/api.live.stream.ts"),
  route("api/cron/snapshot", "routes/api.cron.snapshot.ts"),
  route("api/audit", "routes/api.audit.ts"),
  route("api/audit/export", "routes/api.audit.export.ts"),
  route("api/ekonomi", "routes/api.ekonomi.ts"),
  route("api/berita-ekonomi", "routes/api.berita-ekonomi.ts"),
  route("api/feedback", "routes/api.feedback.ts"),
  route("api/ontology", "routes/api.ontology.ts"),
  route("api/admin/members", "routes/api.admin.members.ts"),
  route("dashboard", "routes/dashboard-layout.tsx", [
    index("routes/dashboard._index.tsx"),
    route("audit", "routes/dashboard.audit.tsx"),
    route("eval", "routes/dashboard.eval.tsx"),
    route("pengaturan", "routes/dashboard.settings.tsx"),
    route("admin", "routes/dashboard.admin.tsx"),
  ]),
] satisfies RouteConfig
