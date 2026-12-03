"use client";

import { useEffect, useRef, useState } from "react";
import { readApiError } from "@/lib/contracts";
import { Alert } from "./workstation-ui";

type PreviewState = { state: "loading" | "ready" } | { state: "error"; message: string };

type AudioSource = { url: string; seconds: number; file?: never } | { file: File; url?: never; seconds?: never };

export function SampleAudio({ url, seconds, file, onDuration, onPosition, seek }: AudioSource & {
  onDuration?: (duration: number) => void;
  onPosition?: (seconds: number) => void;
  seek?: { seconds: number };
}) {
  const waveform = useRef<HTMLDivElement>(null);
  const media = useRef<HTMLAudioElement>(null);
  const [preview, setPreview] = useState<PreviewState>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const audio = media.current;
    if (audio && seek && Number.isFinite(audio.duration)) {
      audio.currentTime = Math.min(seek.seconds, audio.duration);
    }
  }, [seek]);

  useEffect(() => {
    const abort = new AbortController();
    const audio = media.current;
    const container = waveform.current;
    if (!audio || !container) return;
    let player: { destroy: () => void } | undefined;

    async function load() {
      let blob: Blob;
      if (file) {
        blob = file;
      } else {
        const response = await fetch(url!, { signal: abort.signal, cache: "no-store" });
        if (!response.ok) {
          const payload: unknown = await response.json().catch(() => null);
          throw new Error(readApiError(payload)?.error.message ?? `Audio request failed (HTTP ${response.status}).`);
        }
        blob = await response.blob();
      }
      const { default: WaveSurfer } = await import("wavesurfer.js");
      if (abort.signal.aborted || !audio || !container) return;
      const instance = WaveSurfer.create({
        container, media: audio, waveColor: "#8581c1", progressColor: "#413bb4",
        cursorColor: "#182238", height: 84,
      });
      player = instance;
      try {
        await instance.loadBlob(blob);
      } catch {
        throw new Error("The browser could not decode the audio preview.");
      }
      if (!abort.signal.aborted) setPreview({ state: "ready" });
    }
    void load().catch((error: unknown) => {
      if (!abort.signal.aborted) setPreview({ state: "error", message: error instanceof Error ? error.message : "Audio preview unavailable." });
    });

    return () => {
      abort.abort();
      audio.pause();
      player?.destroy();
      audio.removeAttribute("src");
      audio.load();
    };
  }, [url, file, attempt]);

  return <>
    {seconds !== undefined && <p>Audio preview, up to {seconds} seconds from the start of the recording.</p>}
    {preview.state === "loading" && <p role="status">Loading audio and waveform.</p>}
    {preview.state === "error" && <Alert title="Audio unavailable" error>
      <p>{preview.message}</p>
      <button type="button" onClick={() => { setPreview({ state: "loading" }); setAttempt(attempt + 1); }}>Retry audio</button>
    </Alert>}
    <div className="waveform" ref={waveform} aria-hidden="true" hidden={preview.state !== "ready"} />
    <audio ref={media} className="sample-media" controls aria-label={file ? "Selected clip playback" : "Sample audio preview"}
      onTimeUpdate={(event) => onPosition?.(event.currentTarget.currentTime)}
      onLoadedMetadata={(event) => {
        const duration = event.currentTarget.duration;
        if (Number.isFinite(duration)) onDuration?.(duration);
      }}
      hidden={preview.state !== "ready"} onError={() => {
        if (preview.state === "ready") setPreview({ state: "error", message: "The browser could not play the audio preview." });
      }} />
  </>;
}
