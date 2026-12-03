"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  analyzeAudio, evaluationCsv, listAnalyses, listModels, preparedTraining, trainModel, trainingSchema,
  type Evaluation, type TrainingInput,
} from "@/lib/classifier-api";
import { download } from "@/lib/download";
import { audioDurationLimit, audioLimit } from "@/lib/audio-limits";
import { SampleAudio } from "./sample-audio";
import { SongResults } from "./song-results";
import { Alert, Card, DataTable, EmptyState } from "./workstation-ui";

const modelsKey = ["instrument-models"];
const analysesKey = ["instrument-analyses"];
const date = (value: string) => new Date(value).toLocaleString();
const percent = (value: number) => new Intl.NumberFormat(undefined, {
  style: "percent", maximumFractionDigits: 1,
}).format(value);

function useModels() {
  return useQuery({ queryKey: modelsKey, queryFn: ({ signal }) => listModels(signal), retry: false });
}

function useAnalyses() {
  return useQuery({ queryKey: analysesKey, queryFn: ({ signal }) => listAnalyses(signal), retry: false });
}

export function RecentResearch() {
  const models = useModels();
  const analyses = useAnalyses();
  return <div className="research-grid">
    <Card title="Latest model runs">
      {models.isPending && <p role="status">Loading model evaluations…</p>}
      {models.isError && <p role="status">{models.error.message}</p>}
      {models.data?.length === 0 && <p>No models trained yet.</p>}
      {!!models.data?.length && <DataTable caption="Latest saved model evaluations"
        headers={["Trained", "Validation F1", "Test F1"]}
        rows={models.data.slice(0, 4).map((model) => ({
          key: model.id, cells: [date(model.created_at), score(model.validation), score(model.test)],
        }))} />}
      <p><Link href="/training">Open training</Link></p>
    </Card>
    <Card title="Recent analyses">
      {analyses.isPending && <p role="status">Loading saved analyses…</p>}
      {analyses.isError && <p role="status">{analyses.error.message}</p>}
      {analyses.data?.length === 0 && <p>No clips analyzed yet.</p>}
      {!!analyses.data?.length && <DataTable caption="Latest saved instrument predictions"
        headers={["Analyzed", "Duration", "Detected instruments"]}
        rows={analyses.data.slice(0, 4).map((analysis) => ({
          key: analysis.id, cells: [date(analysis.created_at), `${analysis.duration_seconds.toFixed(1)} s`,
            analysis.predictions.filter((item) => item.detected).map((item) => item.instrument).join(", ") || "None above threshold"],
        }))} />}
      <p><Link href="/analysis">Open analysis</Link></p>
    </Card>
  </div>;
}

export function TrainingView() {
  const client = useQueryClient();
  const form = useForm<TrainingInput>({
    resolver: zodResolver(trainingSchema), defaultValues: { configuration: "instrument-v1", sample_limit: 400 },
  });
  const configuration = useWatch({ control: form.control, name: "configuration" });
  const prepared = useQuery({
    queryKey: ["prepared-training", configuration],
    queryFn: ({ signal }) => preparedTraining(configuration, signal),
    retry: false,
  });
  const canTrain = prepared.isSuccess && prepared.data.manifest !== null && prepared.data.total > 0;
  const train = useMutation({
    mutationFn: trainModel,
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: modelsKey }), client.invalidateQueries({ queryKey: ["system"] }),
    ]),
  });

  return <div className="system-stack">
    <Card title="Train a model">
      <p>Use a <Link href="/datasets">prepared dataset</Link> to fit a CPU instrument classifier.
        The spectral logistic baseline evaluates separate validation and test splits.</p>
      <form className="filter-form classifier-form" onSubmit={form.handleSubmit((input) => {
        if (canTrain) train.mutate(input);
      })}>
        <label className="field">Prepared dataset
          <select {...form.register("configuration")} disabled={train.isPending}>
            <option value="instrument-v1">Instrument</option>
            <option value="instrument-exploratory-v1">Instrument exploratory</option>
          </select>
        </label>
        <label className="field">Maximum training segments
          <input type="number" min={2} max={1000} required disabled={train.isPending}
            {...form.register("sample_limit", { valueAsNumber: true })} />
        </label>
        {form.formState.errors.sample_limit && <p role="alert">Enter a whole number from 2 to 1,000.</p>}
        <button type="submit" disabled={!canTrain || train.isPending}>{train.isPending ? "Training…" : "Train model"}</button>
      </form>
      {prepared.isPending && <p role="status">Checking prepared training segments.</p>}
      {prepared.isSuccess && !canTrain && <p>Prepare a dataset with training segments under <Link href="/datasets">Datasets</Link>, then return here.</p>}
      {prepared.isError && <Alert title="Could not check training data" error><p>{prepared.error.message}</p></Alert>}
      {train.isPending && <p role="status">Keep this tab open for the training result.</p>}
      {train.isError && <Alert title="Training did not complete" error><p>{train.error.message}</p></Alert>}
      {train.data && <Alert title="Model registered"><p>{train.data.instruments.join(", ")}.
        {" "}<Link href="/analysis">Analyze a clip</Link></p></Alert>}
    </Card>
    <ModelsView />
  </div>;
}

function score(evaluation: Evaluation) {
  return evaluation.micro_f1 === null
    ? "Unavailable"
    : `${percent(evaluation.micro_f1)} (${evaluation.samples} segments)`;
}

export function ModelsView({ experiments = false }: { experiments?: boolean }) {
  const models = useModels();
  const [selection, setSelection] = useState<string[]>([]);
  const compared = models.data?.filter((model) => selection.includes(model.id)) ?? [];
  return <Card title={experiments ? "Training evaluations" : "Registered instrument models"}>
    {models.isPending && <p role="status">Loading models…</p>}
    {models.isError && <Alert title="Models unavailable" error><p>{models.error.message}</p>
      <button type="button" onClick={() => void models.refetch()}>Retry</button>
    </Alert>}
    {models.data?.length === 0 && <EmptyState title="No instrument models">
      Open <Link href="/training">Training</Link> to register a model.
    </EmptyState>}
    {!!models.data?.length && <DataTable caption="Evaluation uses known labels for trained instruments."
      headers={["Trained", "Dataset", "Instruments", "Training segments", "Validation F1", "Test F1"]}
      rows={models.data.map((model) => ({
        key: model.id,
        cells: [date(model.created_at), <span key="dataset" title={model.dataset_sha256}>
          {model.configuration}{model.dataset_grouping === "unverified" && " · Groups unverified"}
        </span>,
          model.instruments.join(", "), model.training_samples, score(model.validation), score(model.test)],
      }))} />}
    {experiments && <p>Compare persisted baseline runs. The backend has no separate experiment runner for CNN, attention, separation, or fusion.</p>}
    {experiments && !!models.data?.length && <>
      <fieldset className="source-edit">
        <legend>Compare up to four runs</legend>
        {models.data.map((model) => <label key={model.id} className="check-field">
          <input type="checkbox" checked={selection.includes(model.id)}
            disabled={selection.length >= 4 && !selection.includes(model.id)}
            onChange={(event) => setSelection(event.target.checked
              ? [...selection, model.id] : selection.filter((id) => id !== model.id))} />
          {model.configuration} · {date(model.created_at)} · {model.id.slice(0, 8)}
        </label>)}
      </fieldset>
      {!!compared.length && <>
        {compared.some((model) => model.validation.micro_f1 !== null || model.test.micro_f1 !== null) &&
          <div className="evaluation-chart" aria-hidden="true">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={compared.map((model) => ({
                model: model.id.slice(0, 8), Validation: model.validation.micro_f1, Test: model.test.micro_f1,
              }))}>
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis dataKey="model" stroke="var(--muted)" />
                <YAxis domain={[0, 1]} stroke="var(--muted)" tickFormatter={percent} />
                <Tooltip formatter={(value) => typeof value === "number" ? percent(value) : "Unavailable"}
                  contentStyle={{ background: "var(--surface)", borderColor: "var(--border)", color: "inherit" }}
                  labelStyle={{ color: "var(--muted)" }} />
                <Legend />
                <Bar dataKey="Validation" fill="var(--primary)" isAnimationActive={false} />
                <Bar dataKey="Test" fill="#19968f" isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>}
        <DataTable caption="Measured micro-F1 for selected runs"
          headers={["Split", ...compared.map((model) => model.id.slice(0, 8))]}
          rows={(["validation", "test"] as const).map((split) => ({
            key: split, cells: [split, ...compared.map((model) => {
              const result = model[split];
              return <div key={model.id} className="score-cell">{score(result)}
                {result.micro_f1 !== null && <meter min={0} max={1} value={result.micro_f1} aria-hidden="true" />}
              </div>;
            })],
          }))} />
        <div className="explorer-actions">
          <button type="button" onClick={() => download("musicai-evaluations.json", JSON.stringify(compared, null, 2), "application/json")}>Export JSON</button>
          <button type="button" onClick={() => download("musicai-evaluations.csv", evaluationCsv(compared), "text/csv")}>Export CSV</button>
        </div>
      </>}
    </>}
  </Card>;
}

export function AnalysisView() {
  const client = useQueryClient();
  const models = useModels();
  const history = useAnalyses();
  const [modelId, setModelId] = useState("");
  const [selectedResult, setSelectedResult] = useState("");
  const [fileError, setFileError] = useState("");
  const [file, setFile] = useState<File>();
  const [duration, setDuration] = useState<number>();
  const [upload, setUpload] = useState<number | null>(0);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [playbackResult, setPlaybackResult] = useState("");
  const [position, setPosition] = useState(0);
  const [seek, setSeek] = useState<{ seconds: number }>();
  const analyze = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => analyzeAudio(id, file, setUpload),
    onSuccess: (result) => {
      setSelectedResult(result.id);
      setPlaybackResult(result.id);
      return Promise.all([
        client.invalidateQueries({ queryKey: analysesKey }), client.invalidateQueries({ queryKey: ["system"] }),
      ]);
    },
  });
  const result = analyze.data?.id === selectedResult ? analyze.data
    : history.data?.find((entry) => entry.id === selectedResult);
  const activeModel = models.data?.find((model) => model.id === modelId) ?? models.data?.[0];
  const historyEntries = history.data ?? [];
  const canSync = !!file && !!result && result.id === playbackResult;

  function chooseAudio(candidate?: File) {
    setDuration(undefined);
    setPreviewVersion((version) => version + 1);
    setFile(undefined);
    setPlaybackResult("");
    setPosition(0);
    setSeek(undefined);
    analyze.reset();
    if (!candidate) { setFileError(""); return; }
    if (!/\.(wav|flac|mp3)$/i.test(candidate.name) || !candidate.size || candidate.size > audioLimit) {
      setFileError("Choose a WAV, FLAC, or MP3 file up to 32 MiB.");
      return;
    }
    setFileError("");
    setFile(candidate);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeModel && file && (duration === undefined || duration <= audioDurationLimit)) {
      setUpload(0);
      analyze.mutate({ id: activeModel.id, file });
    }
  }

  return <div className="system-stack">
    <Card title="Analyze a song">
      <p>Choose a model trained on your prepared dataset. Upload an MP3, WAV, or FLAC up to five minutes and 32 MiB.</p>
      {models.isPending && <p role="status">Loading models…</p>}
      {models.isError && <Alert title="Models unavailable" error><p>{models.error.message}</p>
        <button type="button" onClick={() => void models.refetch()}>Retry</button>
      </Alert>}
      {models.data?.length === 0 && <EmptyState title="A trained model is required">
        Start on the <Link href="/training">Training</Link> screen.
      </EmptyState>}
      {activeModel && <form className="filter-form classifier-form" onSubmit={submit}>
        <label className="field">Model
          <select value={activeModel.id} onChange={(event) => setModelId(event.target.value)} disabled={analyze.isPending}>
            {models.data?.map((model) => <option key={model.id} value={model.id}>
              {model.configuration} · {date(model.created_at)}
            </option>)}
          </select>
        </label>
        <p>Model instruments <strong>{activeModel.instruments.join(", ")}</strong></p>
        {activeModel.training_sources?.includes("synthetic") && <p className="alert">
          This model was trained with generated test tones. Train on real instrument recordings for useful song estimates.
        </p>}
        <label className="field audio-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          if (!analyze.isPending) chooseAudio(event.dataTransfer.files[0]);
        }}>Drop an audio file here or browse
          <input type="file" accept=".wav,.flac,.mp3" disabled={analyze.isPending}
            onChange={(event) => chooseAudio(event.target.files?.[0])} />
        </label>
        {file && <p>{file.name} · {(file.size / 1024 / 1024).toFixed(2)} MiB
          {duration !== undefined && ` · ${duration.toFixed(1)} s`}</p>}
        {duration !== undefined && duration > audioDurationLimit && <p role="alert">Choose a song of five minutes or less.</p>}
        <button type="submit" disabled={!file || analyze.isPending || (duration !== undefined && duration > audioDurationLimit)}>
          {analyze.isPending ? "Analysis in progress…" : "Analyze audio"}
        </button>
      </form>}
      {analyze.isPending && (upload === null ? <p role="status">Waiting for the backend analysis result.</p>
        : <label className="job-progress mt-3">Uploading {percent(upload)}
          <progress value={upload} max={1} />
        </label>)}
      {(fileError || analyze.isError) && <Alert title="Analysis did not complete" error>
        <p>{fileError || analyze.error?.message}</p>
      </Alert>}
    </Card>
    {file && <Card title="Song playback">
      <p>{file.name}</p>
      <SampleAudio key={previewVersion} file={file} onDuration={setDuration} onPosition={setPosition} seek={seek} />
      {canSync && <p>Select a time range in the timeline or note list to seek.</p>}
    </Card>}
    <Card title="Analysis history">
      {history.isPending && <p role="status">Loading history…</p>}
      {history.isError && <Alert title="History unavailable" error><p>{history.error.message}</p>
        <button type="button" onClick={() => void history.refetch()}>Retry</button>
      </Alert>}
      {!!historyEntries.length && <label className="field classifier-history">Saved analysis
        <select value={selectedResult} onChange={(event) => setSelectedResult(event.target.value)}>
          <option value="">Choose an analysis</option>
          {historyEntries.map((entry) => <option key={entry.id} value={entry.id}>
            {date(entry.created_at)} · {entry.duration_seconds.toFixed(1)} s · {entry.id.slice(0, 8)}
          </option>)}
        </select>
      </label>}
      {result ? <>
        <p>{result.duration_seconds.toFixed(1)} s clip · Model {result.model_id.slice(0, 8)}</p>
        {!canSync && <p>Playback and seeking are available for audio analyzed in this tab.</p>}
      </> : history.data?.length === 0 && <EmptyState title="No analyses yet">Analyze a clip to see the results here.</EmptyState>}
    </Card>
    {result && <SongResults key={result.id} result={result} position={canSync ? position : undefined}
      onSeek={canSync ? (seconds) => { setPosition(seconds); setSeek({ seconds }); } : undefined} />}
  </div>;
}
