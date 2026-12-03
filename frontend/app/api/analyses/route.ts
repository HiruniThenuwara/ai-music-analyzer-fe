import { proxyWorkspace } from "@/lib/workspace-proxy";

export function GET(request: Request) {
  return proxyWorkspace(request, "/api/analyses");
}
