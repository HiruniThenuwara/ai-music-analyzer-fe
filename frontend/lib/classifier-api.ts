import { z } from "zod";
import { readApiError } from "./contracts";
import { audioDurationLimit } from "./audio-limits";

const id = z.string().regex(/^[a-f0-9]{32}$/);
const count = z.number().int().nonnegative();
const score = z.number().min(0).max(1);
const evaluation = z.object({ samples: count, known_labels: count, micro_f1: score.nullable() });
export const modelSchema = z.object({
  id, created_at: z.string().datetime({ offset: true }),
  configuration: z.enum(["instrument-v1", "instrument-exploratory-v1"]),
  dataset_sha256: z.string().regex(/^[a-f0-9]{64}$/),
  dataset_grouping: z.enum(["verified", "unverified"]),
  segment_seconds: z.number().min(0.25).max(10),
  analysis_window_seconds: z.number().min(0.25).max(10).nullish(),
  training_samples: count, instruments: z.array(z.string()).min(1),
  training_sources: z.array(z.string()).optional(),
  validation: evaluation, test: evaluation,
});
const analysisSchema = z.object({
  filename: z.string().nullish(),
  id, model_id: id, created_at: z.string().datetime({ offset: true }),
  duration_seconds: z.number().positive().max(audioDurationLimit),
  window_seconds: z.number().positive().nullish(),
  predictions: z.array(z.object({ instrument: z.string(), score, detected: z.boolean() })).min(1),
  regions: z.array(z.object({
    instrument: z.string(), start_seconds: z.number().nonnegative(), end_seconds: z.number().positive(),
    peak_score: score,
  })).nullish(),
  notes: z.array(z.object({
    start_seconds: z.number().nonnegative(), end_seconds: z.number().positive(), midi: z.number().int().min(0).max(127),
  })).nullish(),
});
export const trainingSchema = z.object({
  configuration: modelSchema.shape.configuration,
  sample_limit: z.number().int().min(2).max(1000),
});
export type TrainingInput = z.infer<typeof trainingSchema>;
export type Model = z.infer<typeof modelSchema>;
export type Evaluation = z.infer<typeof evaluation>;
export type Analysis = z.infer<typeof analysisSchema>;

function read<T>(schema: z.ZodType<T>, payload: unknown, ok: boolean): T {
  if (!ok) throw new Error(readApiError(payload)?.error.message ?? "The request could not be completed.");
  const parsed = schema.safeParse(payload);
  if (!parsed.success) throw new Error("The backend returned data that does not match the API contract.");
  return parsed.data;
}

async function json<T>(path: string, schema: z.ZodType<T>, options?: RequestInit): Promise<T> {
  const response = await fetch(path, { ...options, cache: "no-store" });
  return read(schema, await response.json().catch(() => null), response.ok);
}

export const listModels = (signal?: AbortSignal) => json("/api/models", z.array(modelSchema), { signal });
export const listAnalyses = (signal?: AbortSignal) => json("/api/analyses", z.array(analysisSchema), { signal });
export const trainModel = (input: TrainingInput) => json("/api/models/train", modelSchema, {
  method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(input),
});
export const preparedTraining = (configuration: TrainingInput["configuration"], signal?: AbortSignal) =>
  json(`/api/models/train?configuration=${configuration}`, z.object({
    total: count, manifest: z.object({ configuration: modelSchema.shape.configuration }).nullable(),
  }), { signal });

export function analyzeAudio(modelId: string, file: File, onUpload: (fraction: number | null) => void) {
  return new Promise<Analysis>((resolve, reject) => {
    const upload = new XMLHttpRequest();
    upload.open("POST", `/api/analyses/${encodeURIComponent(modelId)}`);
    upload.responseType = "json";
    upload.timeout = 210_000;
    upload.setRequestHeader("Content-Type", "application/octet-stream");
    upload.setRequestHeader("X-Audio-Filename", encodeURIComponent(file.name.toWellFormed()).slice(0, 4096));
    upload.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) onUpload(event.loaded / event.total);
    };
    upload.upload.onload = () => onUpload(null);
    upload.onerror = () => reject(new Error("The backend connection was lost. Check analysis history before retrying."));
    upload.ontimeout = () => reject(new Error("Analysis timed out. Check analysis history before retrying."));
    upload.onload = () => {
      try { resolve(read(analysisSchema, upload.response, upload.status >= 200 && upload.status < 300)); }
      catch (error) { reject(error); }
    };
    upload.send(file);
  });
}

export function evaluationCsv(models: readonly Model[]) {
  const header = ["model_id", "created_at", "configuration", "dataset_sha256", "dataset_grouping",
    "segment_seconds", "instruments", "training_samples", "validation_samples", "validation_known_labels",
    "validation_micro_f1", "test_samples", "test_known_labels", "test_micro_f1"];
  const rows = models.map((model) => [
    model.id, model.created_at, model.configuration, model.dataset_sha256, model.dataset_grouping,
    model.segment_seconds, model.instruments.join(";"), model.training_samples, model.validation.samples,
    model.validation.known_labels, model.validation.micro_f1, model.test.samples, model.test.known_labels, model.test.micro_f1,
  ]);
  return [header, ...rows].map((row) => row.map((value) => {
    let cell = String(value ?? "");
    if (/^[\s]*[=+@-]/.test(cell)) cell = "'" + cell;
    return `"${cell.replaceAll('"', '""')}"`;
  }).join(",")).join("\r\n");
}
