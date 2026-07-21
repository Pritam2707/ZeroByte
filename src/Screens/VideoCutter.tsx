// pages/VideoCutter.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo, useRef, useEffect, useCallback } from "react";
import { ArrowUpTrayIcon, PlayIcon, PauseIcon } from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import { useSettings } from "../hooks/useSettings";
import Breadcrumb from "../components/BreadCrumb";

type Mode = "fast" | "precise";
type Container = "mp4" | "webm";

function Dropzone({ onFile }: { onFile: (file: File) => void }): JSX.Element {
  return (
    <label className="flex flex-col items-center gap-3 text-center p-14 rounded-xl border border-dashed border-border cursor-pointer hover:bg-bg-surface/30 transition-colors">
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
            <div key={i} className="flex-1 bg-bg-surface border-r border-border/10 animate-pulse" />
          ))
        : thumbnails.map((src, i) => (
            <img key={i} src={src} className="flex-1 object-cover h-full min-w-0" alt="" />
          ))}
    </div>
  );
}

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
    () => Array.from({ length: 48 }, (_, i) => 25 + Math.abs(Math.sin(i * 0.9 + 5)) * 45),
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
      <div ref={trackRef} className="relative flex items-center gap-0.5 h-14 select-none touch-none">
        {bars.map((h, i) => (
          <div key={i} className="flex-1 bg-border/40 rounded-sm" style={{ height: `${h}%` }} />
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
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-8 rounded bg-primary cursor-ew-resize touch-none shadow-md border border-black/20"
          style={{ left: `${startPct}%` }}
        />
        <div
          onPointerDown={(e) => {
            draggingRef.current = "end";
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-8 rounded bg-primary cursor-ew-resize touch-none shadow-md border border-black/20"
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
      <div className={"font-mono text-sm truncate " + (accent ? "text-primary" : "text-text-hi")}>{value}</div>
    </div>
  );
}

export default function VideoCutterPage(): JSX.Element {
  const { settings } = useSettings();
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

  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const sourceUrl = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);

  const startSec = (startPct / 100) * duration;
  const endSec = (endPct / 100) * duration;
  const clipDuration = Math.max(0, endSec - startSec);
  const estimatedOutputMB = file && duration > 0 ? ((clipDuration / duration) * file.size) / 1024 / 1024 : 0;

  // Track the configuration preference directly from user appSettings context
  const autoMute = settings.ffmpeg?.autoMutePreview ?? true;

  useEffect(() => {
    return () => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); };
  }, [sourceUrl]);

  useEffect(() => {
    return () => { if (outputUrl) URL.revokeObjectURL(outputUrl); };
  }, [outputUrl]);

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
        if (isFinite(targetSec)) {
          video.currentTime = targetSec;
        }
      }
    },
    [duration]
  );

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
      
      video.play()
        .then(() => setIsPlaying(true))
        .catch((err) => {
          console.warn("Playback prevented: ", err);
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
      const frames = await extractThumbnails(f, 8);
      setThumbnails(frames);
    } catch {
      // safe cosmetic fallback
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
        <span className="text-sm text-text-mid font-mono">Loading dynamic engine modules… {loadProgress}%</span>
        <div className="w-48 h-1.5 rounded-full bg-border overflow-hidden">
          <div className="h-full bg-primary transition-all" style={{ width: `${loadProgress}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-bg-surface p-6">
      <Breadcrumb page={file ? "Cutter Workplace" : "Video Cutter"} />

      <div className=" mx-auto mt-4">
        {!file ? (
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={handleFile} />
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border space-y-4 shadow-xl">
            
            {sourceUrl && (
              <div className="relative w-full rounded-xl bg-black overflow-hidden border border-border aspect-video group flex flex-col items-center justify-center">
                <video
                  ref={videoRef}
                  src={sourceUrl}
                  className="w-full h-full object-contain"
                  playsInline
                  muted={autoMute} 
                  autoPlay={false}
                  controls={false}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity flex items-end justify-between p-4">
                  <button
                    type="button"
                    onClick={togglePlayPreview}
                    className="p-2 rounded-lg bg-primary text-black hover:scale-105 transition-transform flex items-center gap-1.5 text-xs font-semibold z-10 shadow-md"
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
                  <span className="text-white text-[10px] font-mono bg-black/50 px-2 py-1 rounded tracking-wide">
                    {autoMute ? "PREVIEW MUTED" : "PREVIEW AUDIO LIVE"}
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
                label="ESTIMATED SIZE"
                value={outputBlob ? `${(outputBlob.size / 1024 / 1024).toFixed(1)} MB` : `${estimatedOutputMB.toFixed(1)} MB`}
              />
            </div>

            <div className="flex flex-col sm:flex-row gap-4 mb-4">
              <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                <span className="text-xs text-text-mid truncate">
                  Mode: <span className="font-mono text-primary font-bold">{mode}</span>
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setMode("fast")}
                    className={`flex-1 py-1.5 rounded-lg border font-mono text-xs transition-colors ${
                      mode === "fast" ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid hover:border-border-soft"
                    }`}
                  >
                    Fast (Keyframe)
                  </button>
                  <button
                    onClick={() => setMode("precise")}
                    className={`flex-1 py-1.5 rounded-lg border font-mono text-xs transition-colors ${
                      mode === "precise" ? "bg-violet/10 border-violet/40 text-violet" : "border-border text-text-mid hover:border-border-soft"
                    }`}
                  >
                    Precise (Re-encode)
                  </button>
                </div>
              </div>
              
              <div className="flex-1 flex flex-col gap-1.5 min-w-0">
                <span className="text-xs text-text-mid">Export container</span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setContainer("mp4")}
                    className={`flex-1 py-1.5 rounded-lg border font-mono text-xs transition-colors ${
                      container === "mp4" ? "bg-violet/10 border-violet/40 text-violet" : "border-border text-text-mid hover:border-border-soft"
                    }`}
                  >
                    MP4
                  </button>
                  <button
                    onClick={() => setContainer("webm")}
                    className={`flex-1 py-1.5 rounded-lg border font-mono text-xs transition-colors ${
                      container === "webm" ? "bg-violet/10 border-violet/40 text-violet" : "border-border text-text-mid hover:border-border-soft"
                    }`}
                  >
                    WebM
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                onClick={handleCut}
                disabled={taskRunning || clipDuration <= 0}
                className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shadow-md"
              >
                {taskRunning
                  ? mode === "fast"
                    ? "Slicing Stream Container..."
                    : `Re-rendering frames... ${taskProgress}%`
                  : "Cut & export clip"}
              </button>
              
              {!loaded && (
                <p className="text-center text-[11px] font-mono text-text-low animate-pulse">
                  ⚠️ Preparing WebAssembly secure environment execution layer...
                </p>
              )}
            </div>

            {error && <div className="text-xs text-red-400 font-mono mt-2 bg-red-500/10 p-3 rounded-lg border border-red-500/20 break-all">{error}</div>}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file.name.replace(/\.\w+$/, "")}_clip.${container}`}
                className="block text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20 transition-colors mt-3 shadow-sm"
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