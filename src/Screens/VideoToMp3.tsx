// pages/VideoToMp3.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo, useEffect } from "react";
import {
  MusicalNoteIcon,
  ChevronDownIcon,

} from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import { useProjectHistory } from "../hooks/useProjectHistory";
import Breadcrumb from "../components/BreadCrumb";

// 👇 FIXED: Kept only natively supported WASM audio format types
type AudioFormat = "aac" | "wav" | "mp3";

const BITRATES = ["128 kbps", "192 kbps", "256 kbps", "320 kbps"];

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
          if (f) onFile(f);
        }}
      />
      <div className="p-3 rounded-lg bg-teal/10 border border-teal/30 w-fit">
        <MusicalNoteIcon className="w-5 h-5 text-teal" />
      </div>
      <span className="text-sm md:text-md font-semibold text-text-hi font-body truncate max-w-full px-4">
        {fileName ?? "Drop a video to extract audio"}
      </span>
      <span className="text-xs text-text-low font-mono">
        MP4 or MKV — extracts audio track locally
      </span>
      <span className="mt-2 px-5 py-2 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90">
        Choose file
      </span>
    </label>
  );
}

function RecentlyExtracted(): JSX.Element {
  const { history, loaded } = useProjectHistory();

  const audioHistory = useMemo(() => {
    return history.filter((item) => item.tool === "video-to-mp3").slice(0, 5);
  }, [history]);

  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
      <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
        Recently extracted
      </span>
      {!loaded ? (
        <span className="text-xs text-text-low font-mono py-3 animate-pulse">Syncing storage records...</span>
      ) : audioHistory.length === 0 ? (
        <span className="text-xs text-text-low font-mono py-3">No audio extracted yet</span>
      ) : (
        <div className="divide-y divide-border/20">
          {audioHistory.map((item) => {
            return (
              <div key={item.id} className="flex items-center gap-3 py-3 last:pb-0">
                <div className="p-2 rounded-lg bg-bg-surface border border-border-soft">
                  <MusicalNoteIcon className={`w-4 h-4 ${item.status === "done" ? "text-teal" : item.status === "failed" ? "text-red-400" : "text-primary animate-spin"}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-text-hi truncate font-semibold">{item.name}</div>
                  <div className="text-xs font-mono text-text-low mt-0.5">
                    {item.status === "done" && item.outputSize
                      ? `${formatBytes(item.originalSize)} → ${formatBytes(item.outputSize)}`
                      : "Processing track..."}
                  </div>
                </div>
                <span className={`text-xs font-mono px-2.5 py-1 rounded-full whitespace-nowrap ${
                  item.status === "done" ? "bg-teal/10 text-teal" : item.status === "failed" ? "bg-red-400/10 text-red-400" : "bg-amber/10 text-amber"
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

function SqueezeGauge({ from, to }: { from: string; to: string | null }): JSX.Element {
  const bars = [90, 85, 95, 8, 10, 6];
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg bg-bg-surface border border-border">
      <div className="flex flex-1 items-end gap-0.5 h-7">
        {bars.map((h, i) => (
          <div
            key={i}
            className={"flex-1 rounded-t-sm " + (i < 3 ? "bg-border" : "bg-primary")}
            style={{ height: `${h}%` }}
          />
        ))}
      </div>
      <div className="text-right font-mono text-xs whitespace-nowrap">
        <div className="text-text-low line-through">{from}</div>
        <div className="text-primary font-semibold mt-0.5">{to ?? "—"}</div>
      </div>
    </div>
  );
}

function Select({
  value,
  options,
  onChange,
  disabled = false,
}: {
  value: string;
  options: string[];
  onChange: (v: string) => void;
  disabled?: boolean;
}): JSX.Element {
  return (
    <div className={`relative ${disabled ? "opacity-40 cursor-not-allowed" : ""}`}>
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full px-3 py-2 rounded-lg bg-bg-surface border border-border font-mono text-sm text-text-hi outline-none cursor-pointer disabled:cursor-not-allowed"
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

function FormatChips({
  active,
  onSelect,
}: {
  active: AudioFormat;
  onSelect: (f: AudioFormat) => void;
}): JSX.Element {
  // 👇 FIXED: Removed unsupported fallback extension targets to prevent crashing on runtime boot sequences
  const formats: { key: AudioFormat; label: string }[] = [
    { key: "aac", label: "AAC" },
    { key: "wav", label: "WAV" },
  ];
  return (
    <div className="grid grid-cols-2 gap-2">
      {formats.map((f) => (
        <button
          key={f.key}
          type="button"
          onClick={() => onSelect(f.key)}
          className={
            "text-center py-1.5 rounded-lg border font-mono text-xs transition-colors " +
            (f.key === active ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid hover:border-border-soft")
          }
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

export default function VideoToMp3Page(): JSX.Element {
  const { loaded, loading, loadProgress, taskRunning, taskProgress, extractAudio } = useFFmpeg();

  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<AudioFormat>("aac"); // 👇 FIXED: Modified baseline default selection token to AAC
  const [bitrate, setBitrate] = useState("192 kbps");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [error, setError] = useState<string | null>(null);

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);
  const bitrateArg = bitrate.replace(" kbps", "k"); 

  const isLossless = format === "wav";

  useEffect(() => {
    return () => { if (outputUrl) URL.revokeObjectURL(outputUrl); };
  }, [outputUrl]);

  async function handleExtract() {
    if (!file || !loaded) return;
    setError(null);
    setOutputBlob(null);

    try {
      const blob = await extractAudio(file, format, bitrateArg);
      setOutputBlob(blob);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Extraction failed";
      setError(message.includes("Stream map") ? "This video file contains no valid audio channels." : message);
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
      <Breadcrumb page="Video to Audio Extractor" />

      <div className="flex flex-col lg:flex-row gap-4 mt-4  mx-auto">
        <div className="flex flex-col flex-1 gap-4 min-w-0">
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={(f) => { setFile(f); setOutputBlob(null); }} fileName={file?.name} />
          </div>
          <RecentlyExtracted />
        </div>

        <div className="flex flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border w-full lg:w-80 shrink-0">
          <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
            Extraction panel
          </span>

          <SqueezeGauge
            from={file ? formatBytes(file.size) : "—"}
            to={outputBlob ? `≈ ${formatBytes(outputBlob.size)}` : null}
          />

          <div className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Audio format target</span>
              <FormatChips active={format} onSelect={(f) => { setFormat(f); setOutputBlob(null); }} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Encoding bitrate
                {isLossless && (
                  <span className="text-text-low font-mono text-[10px]"> (N/A — WAV is Uncompressed)</span>
                )}
              </span>
              <Select value={bitrate} options={BITRATES} onChange={setBitrate} disabled={isLossless} />
            </div>

            <button
              onClick={handleExtract}
              disabled={!file || !loaded || taskRunning}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity shadow-md"
            >
              {taskRunning ? `Extracting track… ${taskProgress}%` : "Extract audio"}
            </button>

            {error && <span className="text-xs text-red-400 font-mono bg-red-500/10 p-3 rounded-lg border border-red-500/20 break-all">{error}</span>}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file?.name.replace(/\.\w+$/, "")}.${format}`}
                className="block text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20 transition-colors mt-2 shadow-sm"
              >
                Download extracted audio
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}