import { readApiError } from "./contracts";
import { audioLimit } from "./audio-limits";

function error(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status });
}

export async function proxyWorkspace(
  request: Request, path: string, contentType?: string, timeout = 5_000, upstream: typeof fetch = fetch,
) {
  const host = request.headers.get("host") ?? "";
  if (!/^(127\.0\.0\.1|localhost)(:\d{1,5})?$/.test(host)) {
    return error(400, "invalid_host", "Use a loopback host.");
  }
  if (contentType && (request.headers.get("origin") !== `http://${host}` ||
      request.headers.get("sec-fetch-site") === "cross-site")) {
    return error(403, "invalid_origin", "Submit this action from the workstation.");
  }
  const port = process.env.MUSICAI_BACKEND_PORT ?? "8000";
  if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    return error(500, "invalid_configuration", "Set MUSICAI_BACKEND_PORT to a valid TCP port.");
  }
  let body: Uint8Array<ArrayBuffer> | undefined;
  if (contentType) {
    if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== contentType) {
      return error(415, "invalid_content_type", "Unexpected request content type.");
    }
    const limit = contentType === "application/json" ? 8192 : audioLimit;
    const reader = request.body?.getReader();
    if (!reader) return error(422, "body_required", "Provide a request body.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > limit) {
          await reader.cancel();
          return error(413, "upload_too_large", "The request exceeds the upload size limit.");
        }
        chunks.push(value);
      }
    } catch {
      return error(400, "upload_interrupted", "The upload was interrupted.");
    }
    body = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
      body.set(chunk, offset);
      offset += chunk.byteLength;
    }
  }
  try {
    const headers = new Headers(contentType ? { "Content-Type": contentType } : undefined);
    const filename = request.headers.get("x-audio-filename");
    if (contentType === "application/octet-stream" && filename && filename.length <= 4096) {
      headers.set("X-Audio-Filename", filename);
    }
    const response = await upstream(`http://127.0.0.1:${port}${path}`, {
      method: request.method, body, cache: "no-store", redirect: "error",
      headers,
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(timeout)]),
    });
    const data: unknown = await response.json().catch(() => null);
    if (response.status === 404 && ["/api/models", "/api/models/train", "/api/analyses"].includes(path)) {
      return error(502, "backend_update_required",
        "The running backend does not serve this API. Restart FastAPI from the current backend checkout.");
    }
    if ((response.ok && data !== null) || (!response.ok && readApiError(data))) {
      return Response.json(data, { status: response.status, headers: { "Cache-Control": "no-store" } });
    }
    return error(502, "invalid_backend_response", "The backend returned an invalid response.");
  } catch {
    return error(503, "backend_unavailable", "The backend did not confirm the request. Refresh the relevant list before retrying a submission.");
  }
}
