"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  analyzeAudio, evaluationCsv, listAnalyses, preparedTraining, trainModel, trainingSchema,
  type Evaluation, type TrainingInput,
} from "@/lib/classifier-api";
import { download } from "@/lib/download";
import { audioDurationLimit, audioLimit } from "@/lib/audio-limits";
import { SampleAudio } from "./sample-audio";
import { SongResults } from "./song-results";
import { modelsKey, trainingKey, useModels } from "./health";
<<<<<<< HEAD
import { AudioLines, ChevronRight, CloudUpload, History, Info, ListMusic, Music2, ScanLine } from "lucide-react";
import { Alert, AudioPageBanner, Card, DataTable, EmptyState } from "./workstation-ui";

const analysesKey = ["instrument-analyses"];
const audioAnalysisEnabled = false;
=======
import { CloudUpload } from "lucide-react";
import { Alert, Card, DataTable, EmptyState } from "./workstation-ui";

const analysesKey = ["instrument-analyses"];
>>>>>>> origin/dev
const date = (value: string) => new Date(value).toLocaleString();
const percent = (value: number) => new Intl.NumberFormat(undefined, {
  style: "percent", maximumFractionDigits: 1,
}).format(value);

export function useAnalyses() {
  return useQuery({ queryKey: analysesKey, queryFn: ({ signal }) => listAnalyses(signal), retry: false });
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
    mutationKey: trainingKey,
    mutationFn: trainModel,
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: modelsKey }), client.invalidateQueries({ queryKey: ["system"] }),
    ]),
  });

  return <div className="system-stack">
    <Card title="Train a model">
      <p>Choose a <Link href="/datasets">prepared dataset</Link> for your instrument model.</p>
      <form className="filter-form classifier-form" onSubmit={form.handleSubmit((input) => {
        if (canTrain) train.mutate(input);
      })}>
        <label className="field">Prepared dataset
          <select {...form.register("configuration")} disabled={train.isPending}>
            <option value="instrument-v1">Instrument</option>
            <option value="instrument-exploratory-v1">Instrument exploratory</option>
          </select>
        </label>
        <details className="inline-options">
          <summary>Training options</summary>
          <label className="field">Maximum training segments
            <input type="number" min={2} max={1000} required disabled={train.isPending}
              {...form.register("sample_limit", { valueAsNumber: true })} />
          </label>
        </details>
        {form.formState.errors.sample_limit && <p role="alert">Enter a whole number from 2 to 1,000.</p>}
        <button type="submit" disabled={!canTrain || train.isPending}>{train.isPending ? "Training…" : "Train model"}</button>
      </form>
      {prepared.isPending && <p role="status">Checking prepared training segments.</p>}
      {prepared.isSuccess && !canTrain && <p>Prepare a dataset with training segments under <Link href="/datasets">Datasets</Link>, then return here.</p>}
      {prepared.isError && <Alert title="Could not check training data" error><p>{prepared.error.message}</p></Alert>}
      {train.isPending && <p role="status">Keep this tab open for the training result.</p>}
      {train.isError && <Alert title="Training did not complete" error><p>{train.error.message}</p></Alert>}
      {train.data && <Alert title="Model trained and active"><p>{train.data.instruments.join(", ")}.
        {" "}<Link href="/analysis">Analyze a clip</Link></p></Alert>}
    </Card>
    <Link href="/models">View trained models</Link>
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
<<<<<<< HEAD
          <button type="button" onClick={() => download("melodify-evaluations.json", JSON.stringify(compared, null, 2), "application/json")}>Export JSON</button>
          <button type="button" onClick={() => download("melodify-evaluations.csv", evaluationCsv(compared), "text/csv")}>Export CSV</button>
=======
          <button type="button" onClick={() => download("musicai-evaluations.json", JSON.stringify(compared, null, 2), "application/json")}>Export JSON</button>
          <button type="button" onClick={() => download("musicai-evaluations.csv", evaluationCsv(compared), "text/csv")}>Export CSV</button>
>>>>>>> origin/dev
        </div>
      </>}
    </>}
  </Card>;
}

export function AnalysisView() {
  const client = useQueryClient();
  const models = useModels();
  const [fileError, setFileError] = useState("");
  const [file, setFile] = useState<File>();
<<<<<<< HEAD
  const [dragging, setDragging] = useState(false);
=======
>>>>>>> origin/dev
  const [duration, setDuration] = useState<number>();
  const [upload, setUpload] = useState<number | null>(0);
  const [previewVersion, setPreviewVersion] = useState(0);
  const [position, setPosition] = useState(0);
  const [seek, setSeek] = useState<{ seconds: number }>();
  const analyze = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => analyzeAudio(id, file, setUpload),
    onSuccess: () => {
      return Promise.all([
        client.invalidateQueries({ queryKey: analysesKey }), client.invalidateQueries({ queryKey: ["system"] }),
      ]);
    },
  });
  const result = analyze.data;
  const activeModel = models.isSuccess ? models.data[0] : undefined;

  function chooseAudio(candidate?: File) {
    setDuration(undefined);
    setPreviewVersion((version) => version + 1);
    setFile(undefined);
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
<<<<<<< HEAD
    if (!audioAnalysisEnabled) return;
=======
>>>>>>> origin/dev
    if (activeModel && file && (duration === undefined || duration <= audioDurationLimit)) {
      setUpload(0);
      analyze.mutate({ id: activeModel.id, file });
    }
  }

<<<<<<< HEAD
  return <div className="system-stack analysis-page">
    <AudioPageBanner title="Audio analysis" icon={<AudioLines size={24} />}
      description="Find out which instruments are likely playing, when they come in, and how the dominant melody moves through a song." />
    <div className="analysis-workspace">
      <Card title="Upload a song">
        <p>Choose a single audio file from your device.</p>
        {models.isPending && <p role="status">Loading models…</p>}
        {models.isError && <Alert title="Models unavailable" error><p>{models.error.message}</p>
          <button type="button" onClick={() => void models.refetch()}>Retry</button>
        </Alert>}
        {models.data?.length === 0 && <EmptyState title="A trained model is required">
          Start on the <Link href="/training">Training</Link> screen.
        </EmptyState>}
        {activeModel && <form className="filter-form song-upload-form" onSubmit={submit}>
          <label className="song-drop" data-dragging={dragging} onDragOver={(event) => {
            event.preventDefault();
            if (!analyze.isPending && event.dataTransfer.types.includes("Files")) setDragging(true);
          }} onDragLeave={(event) => {
            if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) {
              setDragging(false);
            }
          }} onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!analyze.isPending) chooseAudio(event.dataTransfer.files[0]);
          }}>
            <span className="song-drop-icon">{file ? <Music2 size={26} aria-hidden="true" /> : <CloudUpload size={26} aria-hidden="true" />}</span>
            <strong>{file?.name ?? "Drop an audio file here"}</strong>
            {file && <span className="song-file-details" role="status">{(file.size / 1024 / 1024).toFixed(2)} MiB
              {duration !== undefined && ` · ${duration.toFixed(1)} s`}</span>}
            <span className="song-browse" aria-hidden="true">{file ? "Choose another file" : "Browse files"}</span>
            <input type="file" accept=".wav,.flac,.mp3" disabled={analyze.isPending}
              aria-label={file ? "Choose another file" : "Browse files"} aria-describedby="analysis-upload-limits"
              onChange={(event) => {
                chooseAudio(event.currentTarget.files?.[0]);
                event.currentTarget.value = "";
              }} />
          </label>
          {duration !== undefined && duration > audioDurationLimit && <p role="alert">Choose a song of five minutes or less.</p>}
          <div className="song-upload-actions">
            <p id="analysis-upload-limits"><strong>MP3, WAV or FLAC</strong><br />Up to 5 minutes and 32 MiB</p>
            <button type="submit" disabled={!audioAnalysisEnabled || !file || analyze.isPending || (duration !== undefined && duration > audioDurationLimit)}>
              <AudioLines size={18} aria-hidden="true" />{analyze.isPending ? "Analysis in progress…" : "Analyze audio"}
            </button>
          </div>
        </form>}
        {activeModel?.training_sources?.includes("synthetic") && <div className="analysis-model-note">
          <Info size={18} aria-hidden="true" />
          <div><strong>Test model active</strong><p>This model learned from generated tones. Its instrument estimates are intended for testing.</p></div>
        </div>}
        {analyze.isPending && (upload === null ? <p role="status">Waiting for the backend analysis result.</p>
          : <label className="job-progress mt-3">Uploading {percent(upload)}
            <progress value={upload} max={1} />
          </label>)}
        {(fileError || analyze.isError) && <Alert title="Analysis did not complete" error>
          <p>{fileError || analyze.error?.message}</p>
        </Alert>}
      </Card>
      <Card title="What you’ll get">
        <ul className="analysis-guide">
          <li><span><ScanLine size={20} aria-hidden="true" /></span><div><strong>Instrument detection</strong>
            <p>See likely instruments and inspect the model’s scores.</p></div></li>
          <li><span><ListMusic size={20} aria-hidden="true" /></span><div><strong>Instrument timeline</strong>
            <p>Jump to sections where the model detected an instrument.</p></div></li>
          <li><span><Music2 size={20} aria-hidden="true" /></span><div><strong>Melody notes</strong>
            <p>Follow the dominant pitch over time alongside playback.</p></div></li>
        </ul>
        <Link className="analysis-history-link" href="/history"><History size={19} aria-hidden="true" />
          View saved analyses <ChevronRight size={17} aria-hidden="true" /></Link>
      </Card>
    </div>
=======
  return <div className="system-stack">
    <Card title="Upload a song">
      <p>See which instruments were detected and explore the estimated melody.</p>
      {models.isPending && <p role="status">Loading models…</p>}
      {models.isError && <Alert title="Models unavailable" error><p>{models.error.message}</p>
        <button type="button" onClick={() => void models.refetch()}>Retry</button>
      </Alert>}
      {models.data?.length === 0 && <EmptyState title="A trained model is required">
        Start on the <Link href="/training">Training</Link> screen.
      </EmptyState>}
      {activeModel && <form className="filter-form song-upload-form" onSubmit={submit}>
        <label className="field song-drop" onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
          event.preventDefault();
          if (!analyze.isPending) chooseAudio(event.dataTransfer.files[0]);
        }}>
          <span className="workflow-icon"><CloudUpload size={24} aria-hidden="true" /></span>
          <strong>{file?.name ?? "Drop an audio file here"}</strong>
          <span>MP3, WAV, or FLAC · Up to 5 min and 32 MiB</span>
          <input type="file" accept=".wav,.flac,.mp3" disabled={analyze.isPending}
            onChange={(event) => chooseAudio(event.target.files?.[0])} />
        </label>
        {file && <p>{(file.size / 1024 / 1024).toFixed(2)} MiB
          {duration !== undefined && ` · ${duration.toFixed(1)} s`}</p>}
        {duration !== undefined && duration > audioDurationLimit && <p role="alert">Choose a song of five minutes or less.</p>}
        <button type="submit" disabled={!file || analyze.isPending || (duration !== undefined && duration > audioDurationLimit)}>
          {analyze.isPending ? "Analysis in progress…" : "Analyze audio"}
        </button>
      </form>}
      {activeModel?.training_sources?.includes("synthetic") && <p className="analysis-model-note">
        The active model was trained on generated test tones. Its instrument estimates are for testing.
      </p>}
      {analyze.isPending && (upload === null ? <p role="status">Waiting for the backend analysis result.</p>
        : <label className="job-progress mt-3">Uploading {percent(upload)}
          <progress value={upload} max={1} />
        </label>)}
      {(fileError || analyze.isError) && <Alert title="Analysis did not complete" error>
        <p>{fileError || analyze.error?.message}</p>
      </Alert>}
    </Card>
>>>>>>> origin/dev
    {file && <Card title="Song playback">
      <p>{file.name}</p>
      <SampleAudio key={previewVersion} file={file} onDuration={setDuration} onPosition={setPosition} seek={seek} />
      {result && <p>Select a time range in the results to jump to that point in the song.</p>}
    </Card>}
    {result && <SongResults key={result.id} result={result} position={position}
      onSeek={(seconds) => { setPosition(seconds); setSeek({ seconds }); }} />}
<<<<<<< HEAD
=======
    <Link href="/history">View saved analyses</Link>
>>>>>>> origin/dev
  </div>;
}
