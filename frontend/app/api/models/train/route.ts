import { proxyWorkspace } from "@/lib/workspace-proxy";

export function GET(request: Request) {
  const configuration = new URL(request.url).searchParams.get("configuration");
  if (configuration !== "instrument-v1" && configuration !== "instrument-exploratory-v1") {
    return Response.json({ error: { code: "unknown_configuration", message: "Unknown dataset configuration." } }, { status: 404 });
  }
  return proxyWorkspace(request, `/api/datasets/${configuration}/samples?limit=1&split=train`);
}

export function POST(request: Request) {
  return proxyWorkspace(request, "/api/models/train", "application/json", 300_000);
}
