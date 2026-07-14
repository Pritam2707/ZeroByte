import type { JSX } from "react/jsx-runtime";
import { useState, useMemo, useEffect } from "react";
import {
  ArrowUpTrayIcon,
  ChevronDownIcon,
  VideoCameraIcon,
} from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import Breadcrumb from "../components/BreadCrumb";

type Codec = "VP9" | "H.264";
type Quality = "low" | "balanced" | "high";
type Status = "done" | "live";

interface RecentItem {
  name: string;
  meta: string;
  status: Status;
  label: string;
}

const CODEC_KEY: Record<Codec, "vp9" | "h264"> = {
  VP9: "vp9",
  "H.264": "h264",
};

const INITIAL_RECENT: RecentItem[] = [];


function Dropzone({
  onFile,
  fileName,
}: {
  onFile: (file: File) => void;
  fileName?: string;
}): JSX.Element {
  return (
    <label className="flex flex-1 flex-col items-center gap-3 text-center p-10 rounded-xl border border-dashed border-border cursor-pointer">
      <input
        type="file"
        accept="video/*,audio/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onFile(f);
        }}
      />
      <div className="p-3 rounded-lg bg-bg-surface border border-border-soft w-fit">
        <ArrowUpTrayIcon className="w-5 h-5 text-text-mid" />
      </div>
      <span className="text-md font-semibold text-text-hi font-body">
        {fileName ?? "Drop a video or audio file"}
      </span>
      <span className="text-sm text-text-low font-mono">
        MP4 · MOV · MKV · WAV — processed locally
      </span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose file
      </span>
    </label>
  );
}

function RecentRow({ item }: { item: RecentItem }): JSX.Element {
  return (
    <div className="flex items-center gap-3 py-3 border-b border-border-soft last:border-none">
      <div className="p-2 rounded-lg bg-bg-surface border border-border-soft">
        <VideoCameraIcon
          className={"w-4 h-4 " + (item.status === "done" ? "text-teal" : "text-amber")}
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm text-text-hi truncate">{item.name}</div>
        <div className="text-xs font-mono text-text-low">{item.meta}</div>
      </div>
      <span
        className={
          "text-xs font-mono px-2.5 py-1 rounded-full whitespace-nowrap " +
          (item.status === "done" ? "bg-teal/10 text-teal" : "bg-amber/10 text-amber")
        }
      >
        {item.label}
      </span>
    </div>
  );
}

function RecentlyConverted({ items }: { items: RecentItem[] }): JSX.Element {
  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
      <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-1">
        Recently converted
      </span>
      {items.length === 0 && (
        <span className="text-xs text-text-low font-mono py-3">No conversions yet</span>
      )}
      {items.map((item) => (
        <RecentRow key={item.name} item={item} />
      ))}
    </div>
  );
}

function SqueezeGauge({ fromSize, toSize, taskRunning, taskProgress }: { fromSize: number; toSize: number | null; taskRunning: boolean; taskProgress: number }): JSX.Element {
  // Dynamically calculate the visual squeeze ratio
  let compressionRatio = 1;
  if (toSize && fromSize > 0) {
    compressionRatio = Math.min(toSize / fromSize, 1);
  }

  // Visual feedback logic: 
  // Left 3 bars = Input File reference (stays constant when file loaded)
  // Right 3 bars = Output processing tracking. Shrinks or scales based on real data ratios.
  let dynamicRightHeight = 100;
  if (taskRunning) {
    // Simulates an active compression gauge drop down towards standard efficiency
    dynamicRightHeight = Math.max(40, 100 - (taskProgress * 0.4)); 
  } else if (toSize) {
    dynamicRightHeight = compressionRatio * 100;
  }

  const bars = [
    fromSize > 0 ? 70 : 15, // Input Baseline representation
    fromSize > 0 ? 90 : 15,
    fromSize > 0 ? 80 : 15,
    fromSize > 0 ? dynamicRightHeight * 0.6 : 15, // Output Scaled representation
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
          {fromSize > 0 ? `${(fromSize / 1024 / 1024).toFixed(1)} MB` : "—"}
        </div>
        <div className="text-primary font-semibold mt-0.5">
          {taskRunning ? `calculating…` : toSize ? `≈ ${(toSize / 1024 / 1024).toFixed(1)} MB` : "—"}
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
        className="appearance-none w-full px-3 py-2 rounded-lg bg-bg-surface border border-border font-mono text-sm text-text-hi"
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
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
  const codecs: Codec[] = ["VP9", "H.264"];
  return (
    <div className="flex gap-2">
      {codecs.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onSelect(c)}
          className={
            "flex-1 text-center py-1.5 rounded-lg border font-mono text-xs " +
            (c === active ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid")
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
    <div>
      <input
        type="range"
        min={0}
        max={2}
        step={1}
        value={idx}
        onChange={(e) => onChange(steps[Number(e.target.value)])}
        className="w-full appearance-none bg-transparent"
        style={{
          accentColor: "rgb(var(--color-primary))",
        }}
      />
      <div className="relative h-1.5 rounded-full bg-border -mt-3 pointer-events-none">
        <div className="absolute inset-y-0 left-0 rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
      <div className="flex justify-between text-[10px] font-mono text-text-low mt-1">
        <span>Low</span>
        <span>Balanced</span>
        <span>High</span>
      </div>
    </div>
  );
}

export default function VideoTranscoder(): JSX.Element {
  const { loaded, loading, loadProgress, taskRunning, taskProgress, transcodeVideo, error: ffmpegError } = useFFmpeg();

  const [file, setFile] = useState<File | null>(null);
  const [codec, setCodec] = useState<Codec>("H.264");
  const [quality, setQuality] = useState<Quality>("balanced");
  const [container, setContainer] = useState<"webm" | "mp4" | "mkv">("mp4");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>(INITIAL_RECENT);
  const [error, setError] = useState<string | null>(null);

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);
  const currentError = ffmpegError?.message || error;

  // Real-time tracking syncing active conversion progress parameters inside history arrays
  useEffect(() => {
    if (taskRunning && file) {
      setRecent((prev) =>
        prev.map((item) =>
          item.name === file.name && item.status === "live"
            ? { ...item, label: `${codec} · ${taskProgress}%` }
            : item
        )
      );
    }
  }, [taskProgress, taskRunning, file, codec]);

  async function handleStart() {
    if (!file || !loaded) return;
    setError(null);
    setOutputBlob(null);

    setRecent((prev) => [
      { name: file.name, meta: "processing frames…", status: "live", label: `${codec} · 0%` },
      ...prev,
    ]);

    try {
      const blob = await transcodeVideo(file, {
        codec: CODEC_KEY[codec],
        container,
        quality,
      });
      setOutputBlob(blob);

      setRecent((prev) =>
        prev.map((item) =>
          item.name === file.name && item.status === "live"
            ? {
                name: item.name,
                meta: `${(file.size / 1024 / 1024).toFixed(1)} MB → ${(blob.size / 1024 / 1024).toFixed(1)} MB`,
                status: "done",
                label: `${container.toUpperCase()} · done`,
              }
            : item
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Conversion failed");
      setRecent((prev) => prev.filter((item) => !(item.name === file.name && item.status === "live")));
    }
  }

  if (loading || (!loaded && ffmpegError)) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-bg-surface gap-3 p-6 text-center">
        {ffmpegError ? (
          <div className="flex flex-col gap-2 max-w-md">
            <span className="text-md font-bold text-red-400 font-mono">Initialization Error</span>
            <p className="text-sm text-text-mid font-mono bg-red-500/10 border border-red-500/20 p-4 rounded-lg break-words">
              {ffmpegError.message}
            </p>
            <button 
              type="button"
              onClick={() => window.location.reload()} 
              className="mt-4 px-4 py-2 bg-primary text-black rounded-lg text-sm font-semibold"
            >
              Retry Page Load
            </button>
          </div>
        ) : (
          <>
            <span className="text-sm text-text-mid font-mono">Loading engine… {loadProgress}%</span>
            <div className="w-48 h-1.5 rounded-full bg-border overflow-hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${loadProgress}%` }} />
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="w-full h-full overflow-y-scroll bg-bg-surface p-6">
      <Breadcrumb page="Video Transcoder" />

      <div className="flex flex-col lg:flex-row gap-4 mt-4">
        <div className="flex flex-col flex-1 gap-4">
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={(f) => { setFile(f); setOutputBlob(null); }} fileName={file?.name} />
          </div>
          <RecentlyConverted items={recent} />
        </div>

        <div className="flex flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border w-full lg:w-80">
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
              <span className="text-xs text-text-mid">Output format</span>
              <Select value={container} options={["mp4", "webm", "mkv"]} onChange={(v) => setContainer(v as any)} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Codec</span>
              <CodecChips active={codec} onSelect={setCodec} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Quality — <span className="text-primary font-mono">{quality}</span>
              </span>
              <QualitySlider value={quality} onChange={setQuality} />
            </div>

            <button
              type="button"
              onClick={handleStart}
              disabled={!file || taskRunning}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {taskRunning ? `Compressing… ${taskProgress}%` : "Start compression"}
            </button>

            {currentError && <span className="text-xs text-red-400 font-mono">{currentError}</span>}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file?.name.replace(/\.\w+$/, "")}_optimized.${container}`}
                className="text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20 animate-fade-in"
              >
                Download result
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}