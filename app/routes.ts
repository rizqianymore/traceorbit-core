import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("api/agent", "routes/api.agent.ts"),
  route("api/live", "routes/api.live.ts"),
  route("api/audit", "routes/api.audit.ts"),
  route("api/ekonomi", "routes/api.ekonomi.ts"),
  route("dashboard", "routes/dashboard-layout.tsx", [
    index("routes/dashboard._index.tsx"),
    route("ekonomi", "routes/dashboard.ekonomi.tsx"),
    route("audit", "routes/dashboard.audit.tsx"),
    route("pengaturan", "routes/dashboard.settings.tsx"),
  ]),
] satisfies RouteConfig;
