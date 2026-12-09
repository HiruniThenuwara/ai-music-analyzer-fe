"use client";

import { useState } from "react";
import { Download, Music2, ScanLine } from "lucide-react";
import type { Analysis } from "@/lib/classifier-api";
import { download } from "@/lib/download";
import { Card, DataTable, EmptyState } from "./workstation-ui";

type Region = NonNullable<Analysis["regions"]>[number];
type Note = NonNullable<Analysis["notes"]>[number];
const pageSize = 15;
const pitchNames = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const score = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });

function time(seconds: number) {
  const tenths = Math.floor(Math.max(0, seconds) * 10);
  return `${Math.floor(tenths / 600)}:${String(Math.floor(tenths / 10) % 60).padStart(2, "0")}.${tenths % 10}`;
}

function noteName(midi: number) {
  return `${pitchNames[midi % 12]}${Math.floor(midi / 12) - 1}`;
}

function rangeLabel(start: number, end: number) {
  return `${time(start)} – ${time(end)}`;
}

function isActive(item: Region | Note, position?: number) {
  return position !== undefined && position >= item.start_seconds && position < item.end_seconds;
}

function horizontal(item: Region | Note, duration: number) {
  return {
    left: `${100 * item.start_seconds / duration}%`,
    width: `${100 * (item.end_seconds - item.start_seconds) / duration}%`,
  };
}

function TimeScale({ duration }: { duration: number }) {
  return <div className="time-scale" aria-hidden="true">
    {[0, 0.25, 0.5, 0.75, 1].map((fraction) => <span key={fraction}>{time(duration * fraction)}</span>)}
  </div>;
}

function Playhead({ position, duration }: { position?: number; duration: number }) {
  if (position === undefined) return null;
  return <span className="analysis-playhead" style={{ left: `${Math.min(100, 100 * position / duration)}%` }} />;
}

function Pagination({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  if (total <= pageSize) return null;
  const pages = Math.ceil(total / pageSize);
  return <div className="explorer-actions">
    <button type="button" disabled={page === 0} onClick={() => onPage(page - 1)}>Previous</button>
    <span>Page {page + 1} of {pages}</span>
    <button type="button" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)}>Next</button>
  </div>;
}

type Playback = { position?: number; onSeek?: (seconds: number) => void };

function SegmentTime({ item, onSeek }: { item: Region | Note; onSeek?: Playback["onSeek"] }) {
  const label = rangeLabel(item.start_seconds, item.end_seconds);
  return onSeek ? <button type="button" className="seek-time" onClick={() => onSeek(item.start_seconds)}
    aria-label={`Seek to ${time(item.start_seconds)}`}>{label}</button> : label;
}

function InstrumentTimeline({ result, position, onSeek }: { result: Analysis } & Playback) {
  const [selected, setSelected] = useState("");
  const [page, setPage] = useState(0);
  const regions = result.regions ?? [];
  const byInstrument = Map.groupBy(regions, (region) => region.instrument);
  const instrument = byInstrument.has(selected) ? selected : byInstrument.keys().next().value;
  const selectedRegions = instrument ? byInstrument.get(instrument) ?? [] : [];
  return <Card title="Instrument timeline">
    {result.regions == null ? <EmptyState title="Timeline unavailable">Run this audio again to generate instrument positions.</EmptyState>
      : !regions.length ? <EmptyState title="No instrument regions detected">
        None of the selected model’s instrument scores crossed its detection threshold.
      </EmptyState> : <>
        <p>Highlighted ranges are estimates from the trained model
          {result.window_seconds ? ` using ${result.window_seconds.toFixed(2)} s windows` : ""}.
          Short or overlapping sounds may be missed.</p>
        <div className="instrument-timeline">
          <TimeScale duration={result.duration_seconds} />
          {[...byInstrument].map(([name, spans]) => (
            <div className="instrument-track" key={name}>
              <button type="button" className="track-label" aria-pressed={name === instrument}
                onClick={() => { setSelected(name); setPage(0); }}>{name}</button>
              <div className="time-track" aria-hidden="true">
                {spans.map((region) => <span key={region.start_seconds}
                  className={isActive(region, position) ? "time-region playing" : "time-region"}
                  style={horizontal(region, result.duration_seconds)} />)}
                <Playhead position={position} duration={result.duration_seconds} />
              </div>
            </div>
          ))}
        </div>
        <DataTable caption={`Detected ranges for ${instrument}`} headers={["Time range", "Peak score"]}
          rows={selectedRegions.slice(page * pageSize, (page + 1) * pageSize).map((region) => ({
            key: String(region.start_seconds),
            cells: [<SegmentTime key="time" item={region} onSeek={onSeek} />, score.format(region.peak_score)],
          }))} />
        <Pagination page={page} total={selectedRegions.length} onPage={setPage} />
      </>}
  </Card>;
}

function Melody({ result, position, onSeek }: { result: Analysis } & Playback) {
  const [page, setPage] = useState(0);
  const notes = result.notes ?? [];
  const low = Math.min(...notes.map((note) => note.midi));
  const high = Math.max(...notes.map((note) => note.midi));
  const pitchCount = high - low + 1;
  const playing = notes.find((note) => isActive(note, position));
  return <Card title="Estimated melody notes">
    <p>The pitch tracker follows one dominant note at a time in the mix. Chords and separate instrument parts are outside this estimate.</p>
    {result.notes == null ? <EmptyState title="Notes unavailable">Run this audio again to estimate its melody.</EmptyState>
      : !notes.length ? <EmptyState title="No stable melody detected">The tracker found no pitch lasting long enough to report.</EmptyState>
      : <>
        <div className="melody-label"><Music2 size={18} aria-hidden="true" />
          <span>{notes.length} notes · {noteName(low)} to {noteName(high)}</span>
          {playing && <strong>{noteName(playing.midi)}</strong>}
        </div>
        <div className="melody-roll" aria-hidden="true" style={{ backgroundSize: `100% ${100 / pitchCount}%` }}>
          {notes.map((note) => <span key={note.start_seconds}
            className={isActive(note, position) ? "melody-note playing" : "melody-note"}
            style={{ ...horizontal(note, result.duration_seconds), bottom: `${100 * (note.midi - low) / pitchCount}%`,
              height: `${100 / pitchCount}%` }} />)}
          <Playhead position={position} duration={result.duration_seconds} />
        </div>
        <TimeScale duration={result.duration_seconds} />
        <DataTable caption="Melody note events" headers={["Note", "Time range", "Duration"]}
          rows={notes.slice(page * pageSize, (page + 1) * pageSize).map((note) => ({
            key: String(note.start_seconds),
            cells: [noteName(note.midi), <SegmentTime key="time" item={note} onSeek={onSeek} />,
              `${(note.end_seconds - note.start_seconds).toFixed(2)} s`],
          }))} />
        <Pagination page={page} total={notes.length} onPage={setPage} />
      </>}
  </Card>;
}

export function SongResults({ result, position, onSeek }: { result: Analysis } & Playback) {
  const detected = result.predictions.filter((item) => item.detected);
  return <div className="system-stack">
    <Card title="Detected instruments">
      <div className="analysis-summary">
        <span><ScanLine size={18} aria-hidden="true" /> {detected.length} detected · {time(result.duration_seconds)}</span>
<<<<<<< HEAD
        <button type="button" onClick={() => download(`melodify-analysis-${result.id}.json`,
=======
        <button type="button" onClick={() => download(`musicai-analysis-${result.id}.json`,
>>>>>>> origin/dev
          JSON.stringify(result, null, 2), "application/json")}><Download size={16} aria-hidden="true" /> Export JSON</button>
      </div>
      <p>{detected.length ? detected.map((item) => item.instrument).join(", ") : "No instruments detected."}</p>
      <details className="inline-options">
        <summary>Instrument scores</summary>
        <DataTable caption="Mean scores from the selected model"
        headers={["Instrument", "Mean score", "Detection"]}
        rows={result.predictions.map((item) => ({
          key: item.instrument,
          cells: [item.instrument, <div className="score-cell" key="score">{score.format(item.score)}
            <meter min={0} max={1} value={item.score} aria-hidden="true" /></div>,
          item.detected ? "Detected" : "Below threshold"],
        }))} />
      </details>
    </Card>
    <InstrumentTimeline result={result} position={position} onSeek={onSeek} />
    <Melody result={result} position={position} onSeek={onSeek} />
  </div>;
}
