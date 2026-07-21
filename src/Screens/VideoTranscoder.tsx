// Screens/VideoTranscoder.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo, useEffect } from "react";
import {
  ArrowUpTrayIcon,
  ChevronDownIcon,
  VideoCameraIcon,
  ChevronUpIcon,
  ClipboardDocumentIcon,
} from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import { useProjectHistory } from "../hooks/useProjectHistory";
import { useSettings } from "../hooks/useSettings";
import Breadcrumb from "../components/BreadCrumb";
import { createLogger, getEnvironmentSnapshot, categorizeError, type EnvironmentSnapshot } from "../utils/Logger";

const log = createLogger("VideoTranscoder");

// Fixed: Kept only natively supported WASM codecs and container formats
type Codec = "H.264" | "VP9";
type Quality = "low" | "balanced" | "high";
type OutputContainer = "mp4" | "mkv" | "webm" | "mov";

const CODEC_KEY: Record<Codec, "h264" | "vp9"> = {
  "H.264": "h264",
  "VP9": "vp9",
};

function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

function Dropzone({
  onFile,
  fileName,
}: {
  onFile: (file: File) => void;
  fileName?: string;
}): JSX.Element {
  return (
    <label className="flex flex-1 flex-col items-center gap-3 text-center p-10 rounded-xl border border-dashed border-border cursor-pointer hover:bg-bg-surface/30 transition-colors">
      <input
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            log.info("File selected:", { name: f.name, size: f.size, type: f.type });
            onFile(f);
          }
        }}
      />
      <div className="p-3 rounded-lg bg-bg-surface border border-border-soft w-fit">
        <ArrowUpTrayIcon className="w-5 h-5 text-text-mid" />
      </div>
      <span className="text-sm md:text-md font-semibold text-text-hi font-body">
        {fileName ?? "Drop a video file"}
      </span>
      <span className="text-xs text-text-low font-mono">
        MP4 or MKV — processed 100% locally
      </span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose file
      </span>
    </label>
  );
}

function RecentlyConverted(): JSX.Element {
  const { history, loaded } = useProjectHistory();

  const transcodeHistory = useMemo(() => {
    return history.filter((item) => item.tool === "transcode").slice(0, 5);
  }, [history]);

  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
      <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
        Recently converted
      </span>
      {!loaded ? (
        <span className="text-xs text-text-low font-mono py-3 animate-pulse">Syncing storage log...</span>
      ) : transcodeHistory.length === 0 ? (
        <span className="text-xs text-text-low font-mono py-3">No conversions yet</span>
      ) : (
        <div className="divide-y divide-border/20">
          {transcodeHistory.map((item) => {
            return (
              <div key={item.id} className="flex items-center gap-3 py-3 last:pb-0">
                <div className="p-2 rounded-lg bg-bg-surface border border-border-soft">
                  <VideoCameraIcon className={`w-4 h-4 ${item.status === "done" ? "text-teal" : item.status === "failed" ? "text-red-400" : "text-primary animate-spin"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-text-hi truncate font-semibold">{item.name}</div>
                  <div className="text-xs font-mono text-text-low mt-0.5">
                    {item.status === "done" && item.outputSize
                      ? `${formatBytes(item.originalSize)} → ${formatBytes(item.outputSize)}`
                      : "Processed output"}
                  </div>
                </div>
                <span className={`text-xs font-mono px-2.5 py-1 rounded-full whitespace-nowrap ${item.status === "done" ? "bg-teal/10 text-teal" : item.status === "failed" ? "bg-red-400/10 text-red-400" : "bg-amber/10 text-amber"
                  }`}>
                  {item.status === "done" && item.originalSize && item.outputSize
                    ? `-${Math.round(((item.originalSize - item.outputSize) / item.originalSize) * 100)}%`
                    : item.status}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SqueezeGauge({ fromSize, toSize, taskRunning, taskProgress }: { fromSize: number; toSize: number | null; taskRunning: boolean; taskProgress: number }): JSX.Element {
  let compressionRatio = 1;
  if (toSize && fromSize > 0) {
    compressionRatio = Math.min(toSize / fromSize, 1);
  }

  let dynamicRightHeight = 100;
  if (taskRunning) {
    dynamicRightHeight = Math.max(40, 100 - (taskProgress * 0.4));
  } else if (toSize) {
    dynamicRightHeight = compressionRatio * 100;
  }

  const bars = [
    fromSize > 0 ? 70 : 15,
    fromSize > 0 ? 90 : 15,
    fromSize > 0 ? 80 : 15,
    fromSize > 0 ? dynamicRightHeight * 0.6 : 15,
    fromSize > 0 ? dynamicRightHeight * 0.8 : 15,
    fromSize > 0 ? dynamicRightHeight * 0.7 : 15
  ];

  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-bg-surface border border-border">
      <div className="flex flex-1 items-end gap-0.5 h-7">
        {bars.map((h, i) => (
          <div
            key={i}
            className={"flex-1 rounded-t-sm transition-all duration-300 " + (i < 3 ? "bg-border" : "bg-primary")}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="text-right font-mono text-xs whitespace-nowrap">
        <div className={toSize || taskRunning ? "text-text-low line-through" : "text-text-hi"}>
          {fromSize > 0 ? formatBytes(fromSize) : "—"}
        </div>
        <div className="text-primary font-semibold mt-0.5">
          {taskRunning ? `calculating…` : toSize ? `≈ ${formatBytes(toSize)}` : "—"}
        </div>
      </div>
    </div>
  );
}

function Select({
  value,
  options,
  onChange,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
}): JSX.Element {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full px-3 py-2 rounded-lg bg-bg-surface border border-border font-mono text-sm text-text-hi outline-none cursor-pointer"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o.toUpperCase()}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="w-3 h-3 text-text-low absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
    </div>
  );
}

function CodecChips({
  active,
  onSelect,
}: {
  active: Codec;
  onSelect: (c: Codec) => void;
}): JSX.Element {
  const codecs: Codec[] = ["H.264", "VP9"];
  return (
    <div className="grid grid-cols-2 gap-2">
      {codecs.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onSelect(c)}
          className={
            "text-center py-1.5 rounded-lg border font-mono text-xs transition-colors " +
            (c === active ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid hover:border-border-soft")
          }
        >
          {c}
        </button>
      ))}
    </div>
  );
}

function QualitySlider({
  value,
  onChange,
}: {
  value: Quality;
  onChange: (q: Quality) => void;
}): JSX.Element {
  const steps: Quality[] = ["low", "balanced", "high"];
  const idx = steps.indexOf(value);
  const pct = (idx / (steps.length - 1)) * 100;

  return (
    <div className="relative pt-1">
      <input
        type="range"
        min={0}
        max={2}
        step={1}
        value={idx}
        onChange={(e) => onChange(steps[Number(e.target.value)])}
        className="w-full appearance-none bg-transparent cursor-pointer z-10 relative h-2"
        style={{ accentColor: "rgb(var(--color-primary))" }}
      />
      <div className="absolute left-0 right-0 top-3.5 h-1.5 rounded-full bg-border pointer-events-none">
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-[10px] font-mono text-text-low mt-2">
        <span>Low</span>
        <span>Balanced</span>
        <span>High</span>
      </div>
    </div>
  );
}

// -------- diagnostics panel: collapsible, copyable, only meaningful data --------

function DiagnosticsPanel({
  env,
  usingMultithread,
  lastErrorMessage,
}: {
  env: EnvironmentSnapshot;
  usingMultithread: boolean;
  lastErrorMessage: string | null;
}): JSX.Element {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const report = useMemo(
    () =>
      JSON.stringify(
        {
          ...env,
          usingMultithread,
          lastErrorMessage,
          timestamp: new Date().toISOString(),
        },
        null,
        2
      ),
    [env, usingMultithread, lastErrorMessage]
  );

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      log.warn("Clipboard write failed — clipboard API may be unavailable in this context");
    }
  }

  return (
    <div className="border border-border rounded-lg overflow-hidden mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-3 py-2 text-[11px] font-mono text-text-low hover:text-text-mid"
      >
        <span>Diagnostics {usingMultithread ? "· multithread" : "· single-thread"}</span>
        {open ? <ChevronUpIcon className="w-3 h-3" /> : <ChevronDownIcon className="w-3 h-3" />}
      </button>
      {open && (
        <div className="px-3 pb-3">
          <pre className="text-[10px] font-mono text-text-mid bg-bg-surface border border-border-soft rounded-lg p-2.5 overflow-x-auto whitespace-pre-wrap break-all">
            {report}
          </pre>
          <button
            type="button"
            onClick={handleCopy}
            className="mt-2 flex items-center gap-1.5 text-[11px] font-mono text-teal hover:text-teal/80"
          >
            <ClipboardDocumentIcon className="w-3 h-3" />
            {copied ? "Copied" : "Copy diagnostics"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function VideoTranscoder(): JSX.Element {
  const { settings } = useSettings();
  const {
    loaded,
    loading,
    loadProgress,
    taskRunning,
    taskProgress,
    transcodeVideo,
    error: ffmpegError,
    usingMultithread,
  } = useFFmpeg();

  const [file, setFile] = useState<File | null>(null);
  const [codec, setCodec] = useState<Codec>("H.264");
  const [container, setContainer] = useState<OutputContainer>("mp4");
  const [quality, setQuality] = useState<Quality>((settings.general?.defaultQuality as Quality) || "balanced");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [env] = useState<EnvironmentSnapshot>(() => getEnvironmentSnapshot());

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);
  const currentError = ffmpegError?.message || error;

  // Log the environment once on mount — this is the single most useful thing
  // for comparing "works here, fails there" across hosts (Vite LAN, Firebase,
  // desktop, mobile). Grouped + collapsed so it doesn't spam the console.
  useEffect(() => {
    log.group("Environment snapshot on mount", () => {
      console.table(env);
    });
  }, [env]);

  useEffect(() => {
    if (ffmpegError) {
      const { label, hint } = categorizeError(ffmpegError.message);
      log.error(`Engine load failed — ${label}`, { message: ffmpegError.message, hint, env });
    }
  }, [ffmpegError, env]);

  useEffect(() => {
    log.info("Engine state:", { loaded, loading, usingMultithread });
  }, [loaded, loading, usingMultithread]);

  useEffect(() => {
    return () => { if (outputUrl) URL.revokeObjectURL(outputUrl); };
  }, [outputUrl]);

  async function handleStart() {
    if (!file || !loaded) return;
    setError(null);
    setOutputBlob(null);

    const opts = { codec: CODEC_KEY[codec], container, quality };
    log.group(`Transcode started — ${file.name}`, () => {
      console.log("options:", opts);
      console.log("file:", { name: file.name, size: file.size, type: file.type });
      console.log("usingMultithread:", usingMultithread);
    });

    const startedAt = performance.now();

    try {
      const blob = await transcodeVideo(file, opts);
      const elapsedMs = Math.round(performance.now() - startedAt);
      log.info("Transcode succeeded:", {
        elapsedMs,
        originalSize: file.size,
        outputSize: blob.size,
        reduction: `${Math.round((1 - blob.size / file.size) * 100)}%`,
      });
      setOutputBlob(blob);
    } catch (err) {
      const elapsedMs = Math.round(performance.now() - startedAt);
      const message = err instanceof Error ? err.message : "Conversion failed";
      const { label, hint } = categorizeError(message);

      log.error(`Transcode failed after ${elapsedMs}ms — ${label}`, {
        message,
        hint,
        stack: err instanceof Error ? err.stack : undefined,
        env,
        usingMultithread,
      });

      setError(message);
    }
  }

  if (loading || (!loaded && ffmpegError)) {
    const categorized = ffmpegError ? categorizeError(ffmpegError.message) : null;

    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-bg-surface gap-3 p-6 text-center">
        {ffmpegError ? (
          <div className="flex flex-col gap-2 max-w-md w-full">
            <span className="text-md font-bold text-red-400 font-mono">Engine Boot Blocked</span>
            {categorized && (
              <span className="text-xs font-mono text-amber">{categorized.label}</span>
            )}
            <p className="text-sm text-text-mid font-mono bg-red-500/10 border border-red-500/20 p-4 rounded-lg break-all">
              {ffmpegError.message}
            </p>
            {categorized && (
              <p className="text-xs text-text-low font-mono text-left leading-relaxed">
                {categorized.hint}
              </p>
            )}
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-4 px-4 py-2 bg-primary text-black rounded-lg text-sm font-semibold hover:bg-primary/90"
            >
              Retry Core Allocation
            </button>
            <DiagnosticsPanel env={env} usingMultithread={usingMultithread} lastErrorMessage={ffmpegError.message} />
          </div>
        ) : (
          <>
            <span className="text-sm text-text-mid font-mono">Loading dynamic engine modules… {loadProgress}%</span>
            <div className="w-48 h-1.5 rounded-full bg-border overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${loadProgress}%` }} />
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-auto bg-bg-surface p-6">
      <Breadcrumb page="Video Transcoder (Experimental)" />

      <div className="flex flex-col lg:flex-row gap-4 mt-4  mx-auto">
        <div className="flex flex-col flex-1 gap-4 min-w-0">
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={(f) => { setFile(f); setOutputBlob(null); }} fileName={file?.name} />
          </div>
          <RecentlyConverted />
        </div>

        <div className="flex flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border w-full lg:w-80 shrink-0">
          <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
            Conversion panel
          </span>

          <SqueezeGauge
            fromSize={file?.size ?? 0}
            toSize={outputBlob?.size ?? null}
            taskRunning={taskRunning}
            taskProgress={taskProgress}
          />

          <div className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Output container</span>
              <Select
                value={container}
                options={["mp4", "mkv", "webm", "mov"]}
                onChange={(v) => setContainer(v as any)}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Codec architecture</span>
              <CodecChips active={codec} onSelect={setCodec} />
              {codec === "VP9" && container !== "webm" && (
                <span className="text-[11px] font-mono text-amber -mt-1">
                  VP9 in {container.toUpperCase()} may not play in all video players — WebM is the safer pairing.
                </span>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Quality target — <span className="text-primary font-mono">{quality}</span>
              </span>
              <QualitySlider value={quality} onChange={setQuality} />
            </div>

            <button
              type="button"
              onClick={handleStart}
              disabled={!file || taskRunning}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity"
            >
              {taskRunning ? `Compressing… ${taskProgress}%` : "Start compression"}
            </button>

            {currentError && (
              <div className="flex flex-col gap-1">
                <span className="text-xs text-red-400 font-mono break-all">{currentError}</span>
                <span className="text-[11px] text-amber font-mono">
                  {categorizeError(currentError).hint}
                </span>
              </div>
            )}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file?.name.replace(/\.\w+$/, "")}_optimized.${container}`}
                className="block text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20"
              >
                Download result
              </a>
            )}

            <DiagnosticsPanel env={env} usingMultithread={usingMultithread} lastErrorMessage={currentError} />
          </div>
        </div>
      </div>
    </div>
  );
}