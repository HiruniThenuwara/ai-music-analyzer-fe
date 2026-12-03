import { proxyWorkspace } from "@/lib/workspace-proxy";

export async function POST(request: Request, { params }: { params: Promise<{ modelId: string }> }) {
  const { modelId } = await params;
  if (!/^[a-f0-9]{32}$/.test(modelId)) {
    return Response.json({ error: { code: "model_not_found", message: "Choose a registered model." } }, { status: 404 });
  }
  return proxyWorkspace(request, `/api/analyses/${modelId}`, "application/octet-stream", 180_000);
}
