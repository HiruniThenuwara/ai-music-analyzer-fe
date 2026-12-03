import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { mkdir, mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, resolve } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { verifySongInBrowser } from "./song-browser.mjs";

const backendRoot = resolve(process.env.MUSICAI_TEST_BACKEND_ROOT ?? "../../ai-music-analyzer-be");
const python = process.env.MUSICAI_TEST_PYTHON ?? resolve(
  backendRoot, process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python",
);
const backendPort = process.env.MUSICAI_TEST_BACKEND_PORT ?? "18327";
const frontendPort = process.env.MUSICAI_TEST_FRONTEND_PORT ?? "13019";
const origin = `http://127.0.0.1:${frontendPort}`;
const tempRoot = await realpath(tmpdir());
const scratch = await mkdtemp(resolve(tempRoot, "musicai-integration-"));
const services = [];

function start(command, args, options) {
  const child = spawn(command, args, { ...options, stdio: "inherit" });
  const exited = once(child, "close");
  void exited.catch(() => {});
  services.push({ child, exited });
  return child;
}

async function waitFor(url, child) {
  for (let attempt = 0; attempt < 45 && child.exitCode === null; attempt++) {
    const response = await fetch(url, { signal: AbortSignal.timeout(1000) }).catch(() => null);
    if (response?.ok) return;
    await delay(500);
  }
  throw new Error(`Service did not become ready at ${url}`);
}

function tone(frequency, phase) {
  const frames = 4000;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write("RIFF", 0);
  wav.writeUInt32LE(wav.length - 8, 4);
  wav.write("WAVEfmt ", 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24);
  wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write("data", 36);
  wav.writeUInt32LE(frames * 2, 40);
  for (let i = 0; i < frames; i++) {
    wav.writeInt16LE(Math.round(12000 * Math.sin(2 * Math.PI * frequency * i / 8000 + phase)), 44 + 2 * i);
  }
  return wav;
}

async function request(path, expected, options) {
  const headers = new Headers(options?.headers);
  if (options?.method) headers.set("Origin", origin);
  const response = await fetch(origin + path, { ...options, headers, signal: AbortSignal.timeout(120_000) });
  const data = await response.json();
  assert.equal(response.status, expected, JSON.stringify(data));
  return data;
}

const json = (method, body) => ({
  method, body: JSON.stringify(body), headers: { "Content-Type": "application/json" },
});

try {
  const datasetRoot = resolve(scratch, "datasets");
  let clip;
  for (const [index, split] of ["train", "valid", "test"].entries()) {
    const folder = resolve(datasetRoot, "nsynth", `nsynth-${split}`);
    await mkdir(resolve(folder, "audio"), { recursive: true });
    const examples = {};
    for (const [family, frequency] of [["bass", 110], ["guitar", 880]]) {
      const note = `${split}-${family}`;
      const audio = tone(frequency, index * 0.25);
      await writeFile(resolve(folder, "audio", `${note}.wav`), audio);
      examples[note] = { instrument_family_str: family, instrument_str: note };
      if (split === "test" && family === "guitar") clip = audio;
    }
    await writeFile(resolve(folder, "examples.json"), JSON.stringify(examples));
  }
  const wavPath = resolve(scratch, "upload.wav");
  const mp3Path = resolve(scratch, "upload.mp3");
  await writeFile(wavPath, clip);
  const encoder = spawnSync(python, ["-B", "-c",
    "import sys, soundfile as sf; samples, rate = sf.read(sys.argv[1]); sf.write(sys.argv[2], samples, rate, format='MP3')",
    wavPath, mp3Path], { stdio: "inherit" });
  assert.equal(encoder.status, 0, "Could not encode the MP3 test fixture");
  clip = await readFile(mp3Path);

  const backend = start(python, ["-B", "-c", [
    "import uvicorn",
    "from backend.main import create_app",
    "from config.settings import Settings",
    "settings = Settings(firebase_project_id=None)",
    "uvicorn.run(create_app(settings), host='127.0.0.1', port=settings.port)",
  ].join("\n")], {
    cwd: backendRoot, env: {
      ...process.env, MUSICAI_PORT: backendPort, MUSICAI_DATASET_ROOT: datasetRoot,
      MUSICAI_STORAGE_ROOT: resolve(scratch, "artifacts"),
    },
  });
  await waitFor(`http://127.0.0.1:${backendPort}/openapi.json`, backend);
  const frontend = start(process.execPath, ["node_modules/next/dist/bin/next", "start",
    "--hostname", "127.0.0.1", "--port", frontendPort], {
    env: { ...process.env, MUSICAI_BACKEND_PORT: backendPort },
  });
  await waitFor(origin + "/api/system", frontend);
  for (const page of ["/", "/datasets", "/datasets/explorer", "/training", "/models", "/analysis", "/experiments"]) {
    assert.equal((await fetch(origin + page)).status, 200, page);
  }
  const configuration = "instrument-v1";
  const trainingAvailability = "/api/models/train?configuration=" + configuration;
  assert.equal((await request(trainingAvailability, 200)).manifest, null);
  const sourceId = configuration + "-nsynth";
  const catalog = await request("/api/datasets/sources", 200);
  const source = catalog.sources.find((item) => item.id === sourceId);
  assert.ok(source);
  await request(`/api/datasets/sources/${sourceId}`, 200, json("PUT", {
    audio_path: "nsynth", annotation_path: null, enabled: true, accept_license: true, revision: source.revision,
  }));
  const imported = await request(`/api/datasets/import/${sourceId}`, 200, json("PUT", {
    path: "nsynth", license_accepted: true,
  }));
  assert.equal(imported.imported.examples, 6);
  const explorer = await request("/api/datasets/explorer", 200);
  assert.equal(explorer.manifests.find((item) => item.source === "nsynth").examples, 6);
  const queued = await request("/api/jobs", 202, json("POST", { configuration, kind: "prepare_dataset" }));
  let detail;
  for (let attempt = 0; attempt < 60; attempt++) {
    detail = await request("/api/jobs/" + queued.id, 200);
    if (!["queued", "running"].includes(detail.state)) break;
    await delay(500);
  }
  assert.equal(detail?.state, "succeeded", JSON.stringify(detail));
  assert.ok((await request(trainingAvailability, 200)).total > 0);
  const model = await request("/api/models/train", 201, json("POST", { configuration, sample_limit: 20 }));
  assert.deepEqual(model.instruments, ["guitar", "bass"]);
  assert.equal(model.test.micro_f1, 1);
  assert.equal((await request("/api/models", 200))[0].id, model.id);
  const uploadPath = "/api/analyses/" + model.id;
  const analyze = (body) => ({ method: "POST", body, headers: {
    "Content-Type": "application/octet-stream", "X-Audio-Filename": encodeURIComponent("Melody été.mp3"),
  } });
  await request(uploadPath, 422, analyze("not an audio clip"));
  const analysis = await request(uploadPath, 201, analyze(clip));
  assert.equal(analysis.predictions[0].instrument, "guitar");
  assert.equal(analysis.predictions[0].detected, true);
  assert.equal(analysis.filename, "Melody été.mp3");
  assert.equal(analysis.regions[0].instrument, "guitar");
  assert.equal(analysis.regions[0].start_seconds, 0);
  assert.equal(analysis.notes[0].midi, 81);
  const saved = (await request("/api/analyses", 200))[0];
  assert.equal(saved.id, analysis.id);
  assert.equal(saved.filename, analysis.filename);
  console.log("Next.js and FastAPI integration passed with generated audio fixtures.");
  if (process.env.MUSICAI_TEST_BROWSER) {
    await verifySongInBrowser(process.env.MUSICAI_TEST_BROWSER, scratch, origin, mp3Path);
  }
} finally {
  for (const { child } of services.reverse()) child.kill();
  await Promise.allSettled(services.map(({ exited }) => exited));
  const target = await realpath(scratch);
  if (dirname(target) === tempRoot && basename(target).startsWith("musicai-integration-")) {
    await rm(target, { recursive: true, force: true, maxRetries: 3 });
  }
}
