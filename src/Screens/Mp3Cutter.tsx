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

type AudioFormat = "aac" | "wav" | "mp3";


function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function Dropzone({ onFile }: { onFile: (file: File) => void }): JSX.Element {
  return (
    <label className="flex flex-col items-center gap-3 text-center p-14 rounded-xl border border-dashed border-border cursor-pointer hover:bg-bg-surface/30 transition-colors">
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
      <span className="text-sm text-text-low font-mono">AAC · WAV · M4A</span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose file
      </span>
    </label>
  );
}

function secondsToTimestamp(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
}

// Enclosing complex text variables/math within inline standard blocks safely
function secondsToShort(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

async function extractWaveformPeaks(file: File, bucketCount: number): Promise<number[]> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx: AudioContext = new AudioCtx();

  try {
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer.slice(0));
    const channelData = audioBuffer.getChannelData(0); 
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

    const maxPeak = Math.max(...peaks, 0.01);
    return peaks.map((p) => Math.max(6, (p / maxPeak) * 95));
  } finally {
    void audioCtx.close();
  }
}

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
      <div ref={trackRef} className="relative flex items-center gap-0.5 h-16 select-none touch-none">
        {peaks.length === 0
          ? Array.from({ length: 60 }).map((_, i) => (
              <div key={i} className="flex-1 bg-bg-elevated rounded-sm animate-pulse" style={{ height: "30%" }} />
            ))
          : peaks.map((h, i) => (
              <div
                key={i}
                className={
                  "flex-1 rounded-sm transition-colors " +
                  (((i / peaks.length) * 100 >= startPct && (i / peaks.length) * 100 <= endPct)
                    ? "bg-amber"
                    : "bg-border/40")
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
            className="absolute top-0 bottom-0 w-[1.5px] bg-white pointer-events-none shadow"
            style={{ left: `${playheadPct}%` }}
          />
        )}

        <div
          onPointerDown={(e) => {
            draggingRef.current = "start";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-8 rounded bg-amber cursor-ew-resize touch-none border border-black/20 shadow-md"
          style={{ left: `${startPct}%` }}
        />
        <div
          onPointerDown={(e) => {
            draggingRef.current = "end";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-8 rounded bg-amber cursor-ew-resize touch-none border border-black/20 shadow-md"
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
    <div className="bg-bg-surface border border-border rounded-lg px-3 py-2 min-w-0">
      <div className="text-[10px] font-mono text-text-low mb-0.5 truncate">{label}</div>
      <div className={"font-mono text-sm truncate " + (accent ? "text-amber font-bold" : "text-text-hi")}>{value}</div>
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
  const [format, setFormat] = useState<AudioFormat>("aac");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [isPreviewing, setIsPreviewing] = useState(false);
  const [playheadPct, setPlayheadPct] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);

  const startSec = (startPct / 100) * duration;
  const endSec = (endPct / 100) * duration;
  const clipDuration = Math.max(0, endSec - startSec);

  useEffect(() => {
    return () => { if (fileUrl) URL.revokeObjectURL(fileUrl); };
  }, [fileUrl]);

  useEffect(() => {
    return () => { if (outputUrl) URL.revokeObjectURL(outputUrl); };
  }, [outputUrl]);

  async function handleFile(f: File) {
    stopPreview();
    setFile(f);
    setFileUrl(URL.createObjectURL(f));
    setOutputBlob(null);
    setError(null);
    setPeaks([]);
    setStartPct(10);
    setEndPct(65);

    const audio = new Audio();
    audio.preload = "metadata";
    audio.src = URL.createObjectURL(f);
    audio.onloadedmetadata = () => {
      setDuration(audio.duration);
      URL.revokeObjectURL(audio.src);
    };

    try {
      const p = await extractWaveformPeaks(f, 100);
      setPeaks(p);
    } catch (err) {
      setError("Failed to decode waveform display data. You can still trim and cut the audio file safely.");
    }
  }

  function startPreview() {
    if (!audioRef.current || duration === 0) return;
    setError(null);
    audioRef.current.currentTime = startSec;
    audioRef.current.muted = false; 
    
    audioRef.current.play()
      .then(() => {
        setIsPreviewing(true);
      })
      .catch((err) => {
        setIsPreviewing(false);
        if (err instanceof Error && err.name === "NotAllowedError") {
          setError("Audio interaction blocked by browser. Click the canvas waveform first to allow playback.");
        } else {
          setError("Failed to initialize player canvas. Stream structure might be unreadable.");
        }
      });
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

  function handleTimeUpdate() {
    const audio = audioRef.current;
    if (!audio || duration === 0) return;

    if (audio.currentTime >= endSec) {
      audio.currentTime = startSec;
    }
    setPlayheadPct((audio.currentTime / duration) * 100);
  }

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
        mode: "precise", 
        fadeIn: fadeIn ? 1.5 : undefined,
        fadeOut: fadeOut ? 1.5 : undefined,
        outputExt: format,
      });
      setOutputBlob(blob);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Surgical audio trimming sequence execution failed.");
    }
  }

  if (loading) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-bg-surface gap-3">
        <span className="text-sm text-text-mid font-mono">Loading dynamic engine modules… {loadProgress}%</span>
        <div className="w-48 h-1.5 rounded-full bg-border overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${loadProgress}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-bg-surface p-6">
      <Breadcrumb page={file ? "Cutter Node" : "MP3 Cutter"} />

      <div className=" mx-auto mt-4">
        {!file ? (
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={handleFile} />
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border space-y-4 shadow-xl">
            {fileUrl && (
              <audio
                ref={audioRef}
                src={fileUrl}
                onTimeUpdate={handleTimeUpdate}
                onEnded={() => setIsPreviewing(false)}
                className="hidden"
              />
            )}

            <div className="flex items-center justify-between bg-bg-surface/40 p-3 border border-border/60 rounded-xl">
              <div className="flex items-center gap-3">
                <button
                  onClick={togglePreview}
                  disabled={duration === 0}
                  className="flex items-center justify-center w-10 h-10 rounded-full bg-amber/10 border border-amber/40 text-amber hover:bg-amber/20 disabled:opacity-40 transition-colors shadow-sm shrink-0"
                >
                  {isPreviewing ? <PauseIcon className="w-4 h-4" /> : <PlayIcon className="w-4 h-4 ml-0.5" />}
                </button>
                <div className="min-w-0">
                  <div className="text-sm text-text-hi font-semibold truncate">
                    {isPreviewing ? "Previewing selection…" : "Preview selection"}
                  </div>
                  <div className="text-xs font-mono text-text-low truncate">
                    Bounds: {secondsToShort(startSec)} – {secondsToShort(endSec)}
                  </div>
                </div>
              </div>
              <span className="text-[9px] font-mono px-2 py-0.5 rounded border border-teal/20 text-teal bg-teal/5 select-none font-bold">
                AUDIO LIVE
              </span>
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
                value={outputBlob ? formatBytes(outputBlob.size) : "—"}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                <span className="text-xs text-text-mid">Crossfade envelopes</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFadeIn(!fadeIn)}
                    className={`flex-1 py-1.5 rounded-lg border font-mono text-xs transition-colors ${
                      fadeIn ? "bg-amber/10 border-amber/40 text-amber" : "border-border text-text-mid hover:border-border-soft"
                    }`}
                  >
                    Fade In
                  </button>
                  <button
                    onClick={() => setFadeOut(!fadeOut)}
                    className={`flex-1 py-1.5 rounded-lg border font-mono text-xs transition-colors ${
                      fadeOut ? "bg-amber/10 border-amber/40 text-amber" : "border-border text-text-mid hover:border-border-soft"
                    }`}
                  >
                    Fade Out
                  </button>
                </div>
              </div>
              <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                <span className="text-xs text-text-mid">Export layout container</span>
                <div className="flex gap-2">
                  {/* 👇 FIXED: Restricted option iteration exclusively to native WASM components */}
                  {(["aac", "wav"] as AudioFormat[]).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFormat(f)}
                      className={`flex-1 text-center py-1.5 rounded-lg border font-mono text-xs transition-colors uppercase ${
                        f === format ? "bg-amber/10 border-amber/40 text-amber" : "border-border text-text-mid hover:border-border-soft"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={handleCut}
                disabled={!loaded || taskRunning || clipDuration <= 0}
                className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shadow-md"
              >
                {taskRunning ? `Rendering audio layers… ${taskProgress}%` : "Cut & export audio"}
              </button>
              
              {!loaded && (
                <p className="text-center text-[11px] font-mono text-text-low animate-pulse">
                  ⚠️ Preparing WebAssembly localized runtime modules...
                </p>
              )}
            </div>

            {/* 👇 Expanded Error Reporting Panel */}
            {error && (
              <div className="text-xs text-red-400 font-mono mt-2 bg-red-500/10 p-3 rounded-lg border border-red-500/20 break-all leading-relaxed">
                <strong>Error details:</strong> {error}
              </div>
            )}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file.name.replace(/\.\w+$/, "")}_clip.${format}`}
                className="block text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20 transition-colors mt-3 shadow-sm"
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
              className="block w-full text-center text-xs text-text-low font-mono pt-2 hover:text-text-mid transition-colors"
            >
              Choose a different file
            </button>
          </div>
        )}
      </div>
    </div>
  );
}