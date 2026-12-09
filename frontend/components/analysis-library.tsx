"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, AudioLines, MessageSquare, Send } from "lucide-react";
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
}
