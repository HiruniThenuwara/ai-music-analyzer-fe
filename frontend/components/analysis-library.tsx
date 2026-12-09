"use client";

<<<<<<< HEAD
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, AudioLines, MessageSquare, Send } from "lucide-react";
=======
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, AudioLines } from "lucide-react";
>>>>>>> origin/dev
import { useAnalyses } from "./classifier-view";
import { SongResults } from "./song-results";
import { Alert, Card, EmptyState } from "./workstation-ui";

function analysisName({ filename, id }: { filename?: string | null; id: string }) {
  return filename || `Analysis ${id.slice(0, 8)}`;
}

export function AnalysisHistory() {
  const history = useAnalyses();
  const id = useSearchParams().get("analysis");
  const result = history.data?.find((entry) => entry.id === id);

  if (history.isPending) return <p role="status">Loading analyses…</p>;
  if (history.isError) return <Alert title="Analyses unavailable" error>
    <p>{history.error.message}</p>
    <button type="button" onClick={() => void history.refetch()}>Retry</button>
  </Alert>;
  if (id !== null) return <div className="system-stack">
    <Link href="/history">← Back to history</Link>
    {result ? <>
      <Card title={analysisName(result)}>
        <p>{new Date(result.created_at).toLocaleString()}</p>
      </Card>
      <SongResults key={result.id} result={result} />
    </> : <EmptyState title="Analysis unavailable">This saved analysis could not be found.</EmptyState>}
  </div>;
  if (!history.data.length) return <EmptyState title="No saved analyses">
    <Link href="/analysis">Analyze a song</Link> to get started.
  </EmptyState>;
  return <ul className="history-list">
    {history.data.map((entry) => <li key={entry.id}>
      <Link className="panel workflow-link" href={`/history?analysis=${encodeURIComponent(entry.id)}`}>
        <span className="workflow-icon"><AudioLines size={20} aria-hidden="true" /></span>
        <span><strong>{analysisName(entry)}</strong>
          <span>{new Date(entry.created_at).toLocaleString()} · {entry.duration_seconds.toFixed(1)} s</span>
        </span>
        <ArrowRight className="workflow-arrow" size={19} aria-hidden="true" />
      </Link>
    </li>)}
  </ul>;
}

<<<<<<< HEAD
export function AssistantPreview() {
  return <section className="panel assistant-chat" aria-label="Assistant chat preview">
    <div className="assistant-chat-heading">
      <span className="workflow-icon"><MessageSquare size={21} aria-hidden="true" /></span>
      <div><h2>Melo</h2><p>Chat preview</p></div>
    </div>
    <ol className="assistant-messages" aria-label="Example conversation">
      <li><strong>Melo</strong><p>Hi! What would you like to know about your song?</p></li>
      <li className="assistant-user-message"><strong>You</strong><p>How do I read the instrument timeline?</p></li>
      <li><strong>Melo</strong><p>Each row represents an instrument. Highlighted sections show when the model estimates it was playing.</p></li>
    </ol>
    <div className="assistant-composer">
      <input type="text" disabled aria-label="Message" placeholder="Messaging is unavailable in this preview" />
      <button type="button" disabled aria-label="Send message"><Send size={19} aria-hidden="true" /></button>
    </div>
  </section>;
=======
export function AnalysisLibrary() {
  const history = useAnalyses();
  const [selected, setSelected] = useState("");
  const result = history.data?.find(({ id }) => id === selected) ?? history.data?.[0];
  const instruments = result?.predictions.filter(({ detected }) => detected).map(({ instrument }) => instrument) ?? [];

  return <div className="system-stack">
    <Card title="Choose an analysis to explain">
      {history.isPending && <p role="status">Loading analyses…</p>}
      {history.isError && <Alert title="Analyses unavailable" error>
        <p>{history.error.message}</p>
        <button type="button" onClick={() => void history.refetch()}>Retry</button>
      </Alert>}
      {history.data?.length === 0 && <EmptyState title="No saved analyses">
        <Link href="/analysis">Analyze a song</Link> to get started.
      </EmptyState>}
      {result && <label className="field classifier-history">Analysis
        <select value={result.id} onChange={(event) => setSelected(event.target.value)}>
          {history.data?.map((entry) => <option key={entry.id} value={entry.id}>
            {analysisName(entry)} · {new Date(entry.created_at).toLocaleString()}
          </option>)}
        </select>
      </label>}
    </Card>
    {result && <Card title="What the analysis found">
      <p>MusicAI analyzed {result.duration_seconds.toFixed(1)} seconds of audio.</p>
      <p>{instruments.length ? `The model detected ${instruments.join(", ")}.` : "No instrument crossed the model’s detection threshold."}</p>
      <p>{result.regions == null ? "Run the song again to generate an instrument timeline."
        : `It marked ${result.regions.length} instrument ranges. Overlapping sounds can affect these estimates.`}</p>
      <p>{result.notes == null ? "Run the song again to estimate melody notes."
        : `The pitch tracker estimated ${result.notes.length} notes along the dominant melody.`}</p>
      <p>This explanation is generated from saved results using built-in rules.</p>
      <p><Link href="/history">Open analysis history</Link></p>
    </Card>}
  </div>;
>>>>>>> origin/dev
}
