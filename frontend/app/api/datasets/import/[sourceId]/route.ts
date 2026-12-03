import { proxyWorkspace } from "@/lib/workspace-proxy";

export async function PUT(request: Request, { params }: { params: Promise<{ sourceId: string }> }) {
  const { sourceId } = await params;
  const source = /^instrument-v1-([a-z0-9]+)$/.exec(sourceId)?.[1];
  if (!source) {
    return Response.json({ error: { code: "source_not_found", message: "Unknown dataset source." } }, { status: 404 });
  }
  return proxyWorkspace(request, `/api/datasets/instrument-v1/sources/${source}`, "application/json", 300_000);
}
