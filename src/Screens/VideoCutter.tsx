// pages/VideoCutter.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import {  ArrowUpTrayIcon, PlayIcon, PauseIcon } from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import Breadcrumb from "../components/BreadCrumb";

type Mode = "fast" | "precise";
type Container = "mp4" | "webm";

function Dropzone({ onFile }: { onFile: (file: File) => void }): JSX.Element {
  return (
    <label className="flex flex-col items-center gap-3 text-center p-14 rounded-xl border border-dashed border-border cursor-pointer">
      <input
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      <div className="p-3 rounded-lg bg-bg-surface border border-border-soft w-fit">
        <ArrowUpTrayIcon className="w-5 h-5 text-text-mid" />
      </div>
      <span className="text-md font-semibold text-text-hi font-body">Drop a video to trim</span>
      <span className="text-sm text-text-low font-mono">Cuts are fast — no full re-encode by default</span>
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

// -------- real filmstrip thumbnails --------

async function extractThumbnails(file: File, count: number): Promise<string[]> {
  const video = document.createElement("video");
  video.preload = "metadata";
  video.muted = true;
  video.src = URL.createObjectURL(file);

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error("Could not read video metadata"));
  });

  const duration = video.duration;
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = Math.round((160 * video.videoHeight) / video.videoWidth) || 90;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const frames: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = (duration / count) * (i + 0.5);
    await new Promise<void>((resolve) => {
      video.onseeked = () => resolve();
      video.currentTime = t;
    });
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    frames.push(canvas.toDataURL("image/jpeg", 0.6));
  }

  URL.revokeObjectURL(video.src);
  return frames;
}

function Filmstrip({ thumbnails }: { thumbnails: string[] }): JSX.Element {
  return (
    <div className="flex gap-0.5 h-12 rounded-lg overflow-hidden mb-1.5">
      {thumbnails.length === 0
        ? Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex-1 bg-bg-surface animate-pulse" />
          ))
        : thumbnails.map((src, i) => (
            <img key={i} src={src} className="flex-1 object-cover h-full" alt="" />
          ))}
    </div>
  );
}

// -------- draggable trim waveform --------

interface TrimWaveformProps {
  startPct: number;
  endPct: number;
  onChange: (start: number, end: number, activeHandle: "start" | "end" | null) => void;
  duration: number;
}

function TrimWaveform({ startPct, endPct, onChange, duration }: TrimWaveformProps): JSX.Element {
  const trackRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<"start" | "end" | null>(null);

  const bars = useMemo(
    () => Array.from({ length: 64 }, (_, i) => 18 + Math.abs(Math.sin(i * 0.7 + 3)) * 34),
    []
  );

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
        onChange(Math.min(pct, endPct - 1), endPct, "start");
      } else {
        onChange(startPct, Math.max(pct, startPct + 1), "end");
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
    <div className="relative bg-bg-surface border border-border rounded-lg px-3 pt-3.5 pb-2">
      <div ref={trackRef} className="relative flex items-center gap-0.5 h-14 select-none">
        {bars.map((h, i) => (
          <div key={i} className="flex-1 bg-border rounded-sm" style={{ height: `${h}%` }} />
        ))}

        <div
          className="absolute top-0 bottom-0 bg-primary/15 border-l-2 border-r-2 border-primary pointer-events-none"
          style={{ left: `${startPct}%`, width: `${endPct - startPct}%` }}
        />

        <div
          onPointerDown={(e) => {
            draggingRef.current = "start";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-7 rounded bg-primary cursor-ew-resize touch-none"
          style={{ left: `${startPct}%` }}
        />
        <div
          onPointerDown={(e) => {
            draggingRef.current = "end";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-7 rounded bg-primary cursor-ew-resize touch-none"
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
      <div className={"font-mono text-sm " + (accent ? "text-primary" : "text-text-hi")}>{value}</div>
    </div>
  );
}

function ModeToggle({ mode, onChange }: { mode: Mode; onChange: (m: Mode) => void }): JSX.Element {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => onChange("fast")}
        className={
          "flex-1 py-1.5 rounded-lg border font-mono text-xs " +
          (mode === "fast" ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid")
        }
      >
        Fast
      </button>
      <button
        onClick={() => onChange("precise")}
        className={
          "flex-1 py-1.5 rounded-lg border font-mono text-xs " +
          (mode === "precise" ? "bg-violet/10 border-violet/40 text-violet" : "border-border text-text-mid")
        }
      >
        Precise
      </button>
    </div>
  );
}

function ContainerChips({ active, onSelect }: { active: Container; onSelect: (c: Container) => void }): JSX.Element {
  return (
    <div className="flex gap-2">
      <button
        onClick={() => onSelect("mp4")}
        className={
          "flex-1 py-1.5 rounded-lg border font-mono text-xs " +
          (active === "mp4" ? "bg-violet/10 border-violet/40 text-violet" : "border-border text-text-mid")
        }
      >
        MP4
      </button>
      <button
        onClick={() => onSelect("webm")}
        className={
          "flex-1 py-1.5 rounded-lg border font-mono text-xs " +
          (active === "webm" ? "bg-violet/10 border-violet/40 text-violet" : "border-border text-text-mid")
        }
      >
        WebM
      </button>
      <button
        disabled
        className="flex-1 py-1.5 rounded-lg border border-border text-text-low/50 font-mono text-xs cursor-not-allowed"
      >
        GIF
      </button>
    </div>
  );
}

export default function VideoCutterPage(): JSX.Element {
  const { loaded, loading, loadProgress, taskRunning, taskProgress, cutMedia } = useFFmpeg();

  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState(0);
  const [thumbnails, setThumbnails] = useState<string[]>([]);
  const [startPct, setStartPct] = useState(20);
  const [endPct, setEndPct] = useState(60);
  const [mode, setMode] = useState<Mode>("fast");
  const [container, setContainer] = useState<Container>("mp4");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Preview Engine Ref States
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const sourceUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);

  const startSec = (startPct / 100) * duration;
  const endSec = (endPct / 100) * duration;
  const clipDuration = Math.max(0, endSec - startSec);
  const estimatedOutputMB = file && duration > 0 ? ((clipDuration / duration) * file.size) / 1024 / 1024 : 0;

  // Track allocation management lifecycle loops
  useEffect(() => {
    return () => {
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
    };
  }, [sourceUrl]);

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl);
    };
  }, [outputUrl]);

  // Sync video timeline frame when user adjusts handle bars
  const handleRangeChange = useCallback(
    (s: number, e: number, activeHandle: "start" | "end" | null) => {
      setStartPct(s);
      setEndPct(e);

      const video = videoRef.current;
      if (video) {
        if (!video.paused) {
          video.pause();
          setIsPlaying(false);
        }
        const targetSec = activeHandle === "end" ? (e / 100) * duration : (s / 100) * duration;
        // Safeguard viewport calculation checks against infinity/NAN conditions
        if (isFinite(targetSec)) {
          video.currentTime = targetSec;
        }
      }
    },
    [duration]
  );

  // Monitor preview playback position to loop or stop right at the end handle boundary
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      if (video.currentTime >= endSec) {
        video.pause();
        video.currentTime = startSec; 
        setIsPlaying(false);
      }
    };

    video.addEventListener("timeupdate", handleTimeUpdate);
    return () => video.removeEventListener("timeupdate", handleTimeUpdate);
  }, [startSec, endSec]);

  const togglePlayPreview = () => {
    const video = videoRef.current;
    if (!video) return;

    if (!video.paused) {
      video.pause();
      setIsPlaying(false);
    } else {
      if (video.currentTime < startSec || video.currentTime >= endSec) {
        video.currentTime = startSec;
      }
      
      // Explicitly catch browser engine promise context rules
      video.play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn("Playback engine prevented by environment initialization sequence: ", err);
        });
    }
  };

  async function handleFile(f: File) {
    setFile(f);
    setOutputBlob(null);
    setError(null);
    setThumbnails([]);
    setStartPct(20);
    setEndPct(60);
    setIsPlaying(false);

    const video = document.createElement("video");
    video.preload = "metadata";
    video.src = URL.createObjectURL(f);
    video.onloadedmetadata = () => {
      setDuration(video.duration);
      URL.revokeObjectURL(video.src);
      if (videoRef.current) {
        videoRef.current.currentTime = (20 / 100) * video.duration;
      }
    };

    try {
      const frames = await extractThumbnails(f, 10);
      setThumbnails(frames);
    } catch {
      // cosmetic fallbacks
    }
  }

  async function handleCut() {
    if (!file || clipDuration <= 0) return;
    setError(null);
    setOutputBlob(null);

    try {
      const blob = await cutMedia(file, secondsToTimestamp(startSec), secondsToTimestamp(endSec), {
        mode,
        outputExt: container,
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
      <Breadcrumb page={file?.name ?? "Video Cutter"} />

      {!file ? (
        <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
          <Dropzone onFile={handleFile} />
        </div>
      ) : (
        <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border max-w-4xl mx-auto space-y-4">
          
          {/* Working Video Live Preview Engine Window */}
          {sourceUrl && (
            <div className="relative w-full rounded-xl bg-black overflow-hidden border border-border aspect-video group flex flex-col items-center justify-center">
              <video
                ref={videoRef}
                src={sourceUrl}
                className="w-full h-full object-contain"
                playsInline
                muted // safely satisfies browser validation models
                autoPlay={false}
                controls={false}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-end justify-between p-4">
                <button
                  type="button"
                  onClick={togglePlayPreview}
                  className="p-2 rounded-lg bg-primary text-black hover:scale-105 transition-transform flex items-center gap-1.5 text-xs font-semibold z-10"
                >
                  {isPlaying ? (
                    <>
                      <PauseIcon className="w-4 h-4" /> Pause Preview
                    </>
                  ) : (
                    <>
                      <PlayIcon className="w-4 h-4" /> Test Clip Cut
                    </>
                  )}
                </button>
                <span className="text-white text-xs font-mono bg-black/40 px-2 py-1 rounded">
                  Preview Boundary Loop
                </span>
              </div>
            </div>
          )}

          <Filmstrip thumbnails={thumbnails} />

          <TrimWaveform
            startPct={startPct}
            endPct={endPct}
            duration={duration}
            onChange={handleRangeChange}
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 my-4">
            <TimeField label="START" value={secondsToShort(startSec)} accent />
            <TimeField label="END" value={secondsToShort(endSec)} accent />
            <TimeField label="DURATION" value={secondsToShort(clipDuration)} />
            <TimeField
              label="OUTPUT SIZE"
              value={outputBlob ? `${(outputBlob.size / 1024 / 1024).toFixed(1)} MB` : `≈ ${estimatedOutputMB.toFixed(1)} MB`}
            />
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="flex-1 flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Mode
                {mode === "fast" && <span className="text-text-low"> — instant, snaps to nearest keyframe</span>}
                {mode === "precise" && <span className="text-text-low"> — exact cut, re-encodes (slower)</span>}
              </span>
              <ModeToggle mode={mode} onChange={setMode} />
            </div>
            <div className="flex-1 flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Export format</span>
              <ContainerChips active={container} onSelect={setContainer} />
            </div>
          </div>

          <div className="space-y-2">
            <button
              onClick={handleCut}
              disabled={taskRunning || clipDuration <= 0}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {taskRunning
                ? mode === "fast"
                  ? "Cutting…"
                  : `Cutting… ${taskProgress}%`
                : "Cut & export clip"}
            </button>
            
            {!loaded && (
              <p className="text-center text-[11px] font-mono text-text-low">
                ⚠️ FFmpeg Web Assembly core engine preparing... Export will unlock upon boot.
              </p>
            )}
          </div>

          {error && <div className="text-xs text-red-400 font-mono mt-2">{error}</div>}

          {outputUrl && (
            <a
              href={outputUrl}
              download={`${file.name.replace(/\.\w+$/, "")}_clip.${container}`}
              className="block text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20 mt-3"
            >
              Download clip
            </a>
          )}

          <button
            onClick={() => {
              setFile(null);
              setOutputBlob(null);
              setIsPlaying(false);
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