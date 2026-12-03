import assert from "node:assert/strict";
import test from "node:test";
import { evaluationCsv, modelSchema, trainingSchema } from "../lib/classifier-api";
import { proxyWorkspace } from "../lib/workspace-proxy";

const model = {
  id: "a".repeat(32), configuration: "instrument-v1",
  created_at: "2026-12-01T07:00:00.123456+00:00",
  dataset_sha256: "b".repeat(64), dataset_grouping: "unverified",
  segment_seconds: 0.5, training_samples: 2, instruments: ["guitar", "bass"],
  validation: { samples: 1, known_labels: 2, micro_f1: 0.5 },
  test: { samples: 0, known_labels: 0, micro_f1: null },
};

test("classifier contracts preserve missing evaluation scores and validate number inputs", () => {
  const parsed = modelSchema.parse(model);
  assert.equal(parsed.test.micro_f1, null);
  assert.equal(modelSchema.safeParse({ ...model, test: { ...model.test, micro_f1: 1.2 } }).success, false);
  for (const sample_limit of [0, 2.5, 1001]) {
    assert.equal(trainingSchema.safeParse({ configuration: "instrument-v1", sample_limit }).success, false);
  }
  const csv = evaluationCsv([parsed]).split("\r\n");
  assert.match(csv[1], /"0\.5","0","0",""$/);
  assert.match(evaluationCsv([{ ...parsed, instruments: ["=HYPERLINK()"] }]), /"'=HYPERLINK\(\)"/);
});

test("workspace proxy preserves raw audio bytes and backend validation errors", async () => {
  const bytes = new Uint8Array([82, 73, 70, 70]);
  const path = "/api/analyses/" + model.id;
  const request = new Request("http://127.0.0.1:3000" + path, {
    method: "POST", body: bytes,
    headers: { Host: "127.0.0.1:3000", Origin: "http://127.0.0.1:3000", "Content-Type": "application/octet-stream" },
  });
  const response = await proxyWorkspace(request, path, "application/octet-stream", 1000, async (url, options) => {
    assert.equal(new URL(String(url)).pathname, path);
    assert.deepEqual(options?.body, bytes);
    assert.equal(options?.redirect, "error");
    return Response.json({ error: { code: "invalid_audio", message: "Audio could not be decoded." } }, { status: 422 });
  });
  assert.equal(response.status, 422);
  assert.equal((await response.json()).error.code, "invalid_audio");
});
