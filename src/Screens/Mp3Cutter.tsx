// pages/Mp3Cutter.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {
  SpeakerWaveIcon,
  PlayIcon,
  PauseIcon,
} from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import Breadcrumb from "../components/BreadCrumb";

type AudioFormat = "mp3" | "wav" | "aac";


function Dropzone({ onFile }: { onFile: (file: File) => void }): JSX.Element {
  return (
    <label className="flex flex-col items-center gap-3 text-center p-14 rounded-xl border border-dashed border-border cursor-pointer">
      <input
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      <div className="p-3 rounded-lg bg-amber/10 border border-amber/30 w-fit">
        <SpeakerWaveIcon className="w-5 h-5 text-amber" />
      </div>
      <span className="text-md font-semibold text-text-hi font-body">Drop an audio file to trim</span>
      <span className="text-sm text-text-low font-mono">MP3 · WAV · AAC · M4A</span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose file
      </span>
    </label>
  );
}

// -------- time helpers --------

function secondsToTimestamp(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

function secondsToShort(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

// -------- real waveform peaks via Web Audio API --------
// Audio files are cheap enough to fully decode client-side (unlike video),
// so unlike the Video Cutter's decorative bars, these are real amplitude data.

async function extractWaveformPeaks(file: File, bucketCount: number): Promise<number[]> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx: AudioContext = new AudioCtx();

  try {
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0); // left channel is enough for a visual
    const samplesPerBucket = Math.floor(channelData.length / bucketCount);

    const peaks: number[] = [];
    for (let i = 0; i < bucketCount; i++) {
      let max = 0;
      const start = i * samplesPerBucket;
      for (let j = 0; j < samplesPerBucket; j++) {
        const v = Math.abs(channelData[start + j] ?? 0);
        if (v > max) max = v;
      }
      peaks.push(max);
    }

    // normalize so the tallest bar hits ~95%, avoids one loud transient
    // flattening every other bar into invisibility
    const maxPeak = Math.max(...peaks, 0.01);
    return peaks.map((p) => Math.max(6, (p / maxPeak) * 95));
  } finally {
    void audioCtx.close();
  }
}

// -------- draggable trim waveform with playhead --------

function TrimWaveform({
  peaks,
  startPct,
  endPct,
  playheadPct,
  onChange,
  duration,
}: {
  peaks: number[];
  startPct: number;
  endPct: number;
  playheadPct: number | null;
  onChange: (start: number, end: number) => void;
  duration: number;
}): JSX.Element {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"start" | "end" | null>(null);

  const pctFromClientX = useCallback((clientX: number): number => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    return Math.min(100, Math.max(0, pct));
  }, []);

  useEffect(() => {
    function handleMove(e: PointerEvent) {
      if (!draggingRef.current) return;
      const pct = pctFromClientX(e.clientX);
      if (draggingRef.current === "start") {
        onChange(Math.min(pct, endPct - 1), endPct);
      } else {
        onChange(startPct, Math.max(pct, startPct + 1));
      }
    }
    function handleUp() {
      draggingRef.current = null;
    }
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [startPct, endPct, onChange, pctFromClientX]);

  return (
    <div className="relative bg-bg-surface border border-border rounded-lg px-3 pt-4 pb-2">
      <div ref={trackRef} className="relative flex items-center gap-0.5 h-16 select-none">
        {peaks.length === 0
          ? Array.from({ length: 80 }).map((_, i) => (
              <div key={i} className="flex-1 bg-bg-elevated rounded-sm animate-pulse" style={{ height: "30%" }} />
            ))
          : peaks.map((h, i) => (
              <div
                key={i}
                className={
                  "flex-1 rounded-sm " +
                  (((i / peaks.length) * 100 >= startPct && (i / peaks.length) * 100 <= endPct)
                    ? "bg-amber"
                    : "bg-border")
                }
                style={{ height: `${h}%` }}
              />
            ))}

        <div
          className="absolute top-0 bottom-0 bg-amber/10 border-l-2 border-r-2 border-amber pointer-events-none"
          style={{ left: `${startPct}%`, width: `${endPct - startPct}%` }}
        />

        {playheadPct !== null && (
          <div
            className="absolute top-0 bottom-0 w-[1.5px] bg-white/90 pointer-events-none"
            style={{ left: `${playheadPct}%` }}
          />
        )}

        <div
          onPointerDown={(e) => {
            draggingRef.current = "start";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-8 rounded bg-amber cursor-ew-resize touch-none"
          style={{ left: `${startPct}%` }}
        />
        <div
          onPointerDown={(e) => {
            draggingRef.current = "end";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-8 rounded bg-amber cursor-ew-resize touch-none"
          style={{ left: `${endPct}%` }}
        />
      </div>

      <div className="flex justify-between mt-1.5 text-[10px] font-mono text-text-low">
        <span>00:00</span>
        <span>{secondsToShort(duration / 2)}</span>
        <span>{secondsToShort(duration)}</span>
      </div>
    </div>
  );
}

function TimeField({ label, value, accent }: { label: string; value: string; accent?: boolean }): JSX.Element {
  return (
    <div className="bg-bg-surface border border-border rounded-lg px-3 py-2">
      <div className="text-[10px] font-mono text-text-low mb-0.5">{label}</div>
      <div className={"font-mono text-sm " + (accent ? "text-amber" : "text-text-hi")}>{value}</div>
    </div>
  );
}

function FadeChips({
  fadeIn,
  fadeOut,
  onToggleIn,
  onToggleOut,
}: {
  fadeIn: boolean;
  fadeOut: boolean;
  onToggleIn: () => void;
  onToggleOut: () => void;
}): JSX.Element {
  return (
    <div className="flex gap-2">
      <button
        onClick={onToggleIn}
        className={
          "flex-1 py-1.5 rounded-lg border font-mono text-xs " +
          (fadeIn ? "bg-amber/10 border-amber/40 text-amber" : "border-border text-text-mid")
        }
      >
        Fade in
      </button>
      <button
        onClick={onToggleOut}
        className={
          "flex-1 py-1.5 rounded-lg border font-mono text-xs " +
          (fadeOut ? "bg-amber/10 border-amber/40 text-amber" : "border-border text-text-mid")
        }
      >
        Fade out
      </button>
    </div>
  );
}

function FormatChips({
  active,
  onSelect,
}: {
  active: AudioFormat;
  onSelect: (f: AudioFormat) => void;
}): JSX.Element {
  const formats: { key: AudioFormat; label: string }[] = [
    { key: "mp3", label: "MP3" },
    { key: "wav", label: "WAV" },
    { key: "aac", label: "AAC" },
  ];
  return (
    <div className="flex gap-2">
      {formats.map((f) => (
        <button
          key={f.key}
          onClick={() => onSelect(f.key)}
          className={
            "flex-1 text-center py-1.5 rounded-lg border font-mono text-xs " +
            (f.key === active ? "bg-amber/10 border-amber/40 text-amber" : "border-border text-text-mid")
          }
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

export default function Mp3CutterPage(): JSX.Element {
  const { loaded, loading, loadProgress, taskRunning, taskProgress, cutMedia } = useFFmpeg();

  const [file, setFile] = useState<File | null>(null);
  const [fileUrl, setFileUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [peaks, setPeaks] = useState<number[]>([]);
  const [startPct, setStartPct] = useState(10);
  const [endPct, setEndPct] = useState(65);
  const [fadeIn, setFadeIn] = useState(true);
  const [fadeOut, setFadeOut] = useState(true);
  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isPreviewing, setIsPreviewing] = useState(false);
  const [playheadPct, setPlayheadPct] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);

  const startSec = (startPct / 100) * duration;
  const endSec = (endPct / 100) * duration;
  const clipDuration = Math.max(0, endSec - startSec);

  async function handleFile(f: File) {
    setFile(f);
    setFileUrl(URL.createObjectURL(f));
    setOutputBlob(null);
    setError(null);
    setPeaks([]);
    setStartPct(10);
    setEndPct(65);
    stopPreview();

    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = URL.createObjectURL(f);
    audio.onloadedmetadata = () => {
      setDuration(audio.duration);
      URL.revokeObjectURL(audio.src);
    };

    try {
      const p = await extractWaveformPeaks(f, 120);
      setPeaks(p);
    } catch {
      // waveform is cosmetic — decoding failure (rare/exotic codec) shouldn't block cutting
    }
  }

  // -------- preview: play only the selected start→end range, looping --------

  function startPreview() {
    if (!audioRef.current || duration === 0) return;
    audioRef.current.currentTime = startSec;
    void audioRef.current.play();
    setIsPreviewing(true);
  }

  function stopPreview() {
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPreviewing(false);
    setPlayheadPct(null);
  }

  function togglePreview() {
    if (isPreviewing) {
      stopPreview();
    } else {
      startPreview();
    }
  }

  // loop back to start once playback passes the selected end point
  function handleTimeUpdate() {
    const audio = audioRef.current;
    if (!audio || duration === 0) return;

    if (audio.currentTime >= endSec) {
      audio.currentTime = startSec;
    }
    setPlayheadPct((audio.currentTime / duration) * 100);
  }

  // if the user drags a handle while previewing, keep playback inside the new range
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !isPreviewing) return;
    if (audio.currentTime < startSec || audio.currentTime > endSec) {
      audio.currentTime = startSec;
    }
  }, [startSec, endSec, isPreviewing]);

  async function handleCut() {
    if (!file || !loaded || clipDuration <= 0) return;
    setError(null);
    setOutputBlob(null);
    stopPreview();

    try {
      const blob = await cutMedia(file, secondsToTimestamp(startSec), secondsToTimestamp(endSec), {
        mode: "precise", // audio always re-encodes here since fades require touching sample data
        fadeIn: fadeIn ? 1.5 : undefined,
        fadeOut: fadeOut ? 1.5 : undefined,
        outputExt: format,
      });
      setOutputBlob(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cut failed");
    }
  }

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-bg-surface gap-3">
        <span className="text-sm text-text-mid font-mono">Loading engine… {loadProgress}%</span>
        <div className="w-48 h-1.5 rounded-full bg-border overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${loadProgress}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-scroll bg-bg-surface p-6">
      <Breadcrumb page={file?.name ?? "MP3 Cutter"}
 />

      {!file ? (
        <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
          <Dropzone onFile={handleFile} />
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
          {fileUrl && (
            <audio
              ref={audioRef}
              src={fileUrl}
              onTimeUpdate={handleTimeUpdate}
              onEnded={() => setIsPreviewing(false)}
              className="hidden"
            />
          )}

          <div className="flex items-center gap-3 mb-3">
            <button
              onClick={togglePreview}
              disabled={duration === 0}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-amber/10 border border-amber/40 text-amber hover:bg-amber/20 disabled:opacity-40"
            >
              {isPreviewing ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4 ml-0.5" />}
            </button>
            <div>
              <div className="text-sm text-text-hi font-medium">
                {isPreviewing ? "Previewing selection…" : "Preview selection"}
              </div>
              <div className="text-xs font-mono text-text-low">
                Loops {secondsToShort(startSec)} – {secondsToShort(endSec)}
              </div>
            </div>
          </div>

          <TrimWaveform
            peaks={peaks}
            startPct={startPct}
            endPct={endPct}
            playheadPct={playheadPct}
            duration={duration}
            onChange={(s, e) => {
              setStartPct(s);
              setEndPct(e);
            }}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4">
            <TimeField label="START" value={secondsToShort(startSec)} accent />
            <TimeField label="END" value={secondsToShort(endSec)} accent />
            <TimeField label="DURATION" value={secondsToShort(clipDuration)} />
            <TimeField
              label="OUTPUT"
              value={outputBlob ? `${(outputBlob.size / 1024 / 1024).toFixed(1)} MB` : "—"}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Fade</span>
              <FadeChips
                fadeIn={fadeIn}
                fadeOut={fadeOut}
                onToggleIn={() => setFadeIn((v) => !v)}
                onToggleOut={() => setFadeOut((v) => !v)}
              />
            </div>
            <div className="flex-1 flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Export format</span>
              <FormatChips active={format} onSelect={setFormat} />
            </div>
          </div>

          <button
            onClick={handleCut}
            disabled={!loaded || taskRunning || clipDuration <= 0}
            className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {taskRunning ? `Cutting… ${taskProgress}%` : "Cut & export audio"}
          </button>

          {error && <div className="text-xs text-red-400 font-mono mt-2">{error}</div>}

          {outputUrl && (
            <a
              href={outputUrl}
              download={`${file.name.replace(/\.\w+$/, "")}_clip.${format}`}
              className="block text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20 mt-3"
            >
              Download clip
            </a>
          )}

          <button
            onClick={() => {
              stopPreview();
              setFile(null);
              setOutputBlob(null);
            }}
            className="block w-full text-center text-xs text-text-low font-mono mt-3 hover:text-text-mid"
          >
            Choose a different file
          </button>
        </div>
      )}
    </div>
  );
}