// pages/VideoToMp3.tsx
import type { JSX } from "react/jsx-runtime";
import { useState, useMemo } from "react";
import {
  MusicalNoteIcon,
  ChevronDownIcon,
} from "@heroicons/react/24/outline";
import { useFFmpeg } from "../hooks/useFFMPEG";
import Breadcrumb from "../components/BreadCrumb";

type AudioFormat = "mp3" | "aac" | "wav";
type Status = "done" | "live";

interface RecentItem {
  name: string;
  meta: string;
  status: Status;
}

const BITRATES = ["128 kbps", "192 kbps", "256 kbps", "320 kbps"];

const INITIAL_RECENT: RecentItem[] = [
  { name: "podcast_ep14.mp4", meta: "210 MB → 6.4 MB", status: "done" },
  { name: "lecture_09.mkv", meta: "340 MB → 11.2 MB", status: "done" },
];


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
      <span className="text-md font-semibold text-text-hi font-body">
        {fileName ?? "Drop a video to extract audio"}
      </span>
      <span className="text-sm text-text-low font-mono">
        MP4 · MOV · MKV — keeps audio track only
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
        <MusicalNoteIcon className={"w-4 h-4 " + (item.status === "done" ? "text-teal" : "text-amber")} />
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
        {item.status === "done" ? "done" : "running"}
      </span>
    </div>
  );
}

function RecentlyExtracted({ items }: { items: RecentItem[] }): JSX.Element {
  return (
    <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
      <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-1">
        Recently extracted
      </span>
      {items.length === 0 && (
        <span className="text-xs text-text-low font-mono py-3">No audio extracted yet</span>
      )}
      {items.map((item) => (
        <RecentRow key={item.name} item={item} />
      ))}
    </div>
  );
}

function SqueezeGauge({ from, to }: { from: string; to: string | null }): JSX.Element {
  // steeper drop than the transcode gauge — dropping the video track is a much
  // bigger cut than a normal re-encode, worth reflecting visually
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

function FormatChips({
  active,
  onSelect,
}: {
  active: AudioFormat;
  onSelect: (f: AudioFormat) => void;
}): JSX.Element {
  const formats: { key: AudioFormat; label: string }[] = [
    { key: "mp3", label: "MP3" },
    { key: "aac", label: "AAC" },
    { key: "wav", label: "WAV" },
  ];
  return (
    <div className="flex gap-2">
      {formats.map((f) => (
        <button
          key={f.key}
          onClick={() => onSelect(f.key)}
          className={
            "flex-1 text-center py-1.5 rounded-lg border font-mono text-xs " +
            (f.key === active ? "bg-teal/10 border-teal/40 text-teal" : "border-border text-text-mid")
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
  const [format, setFormat] = useState<AudioFormat>("mp3");
  const [bitrate, setBitrate] = useState("192 kbps");
  const [outputBlob, setOutputBlob] = useState<Blob | null>(null);
  const [recent, setRecent] = useState<RecentItem[]>(INITIAL_RECENT);
  const [error, setError] = useState<string | null>(null);

  const outputUrl = useMemo(() => (outputBlob ? URL.createObjectURL(outputBlob) : null), [outputBlob]);
  const bitrateArg = bitrate.replace(" kbps", "k"); // "192 kbps" -> "192k", what ffmpeg -b:a expects

  async function handleExtract() {
    if (!file || !loaded) return;
    setError(null);
    setOutputBlob(null);

    setRecent((prev) => [{ name: file.name, meta: "estimating…", status: "live" }, ...prev]);

    try {
      const blob = await extractAudio(file, format, bitrateArg);
      setOutputBlob(blob);

      setRecent((prev) =>
        prev.map((item) =>
          item.name === file.name && item.status === "live"
            ? {
                name: item.name,
                meta: `${(file.size / 1024 / 1024).toFixed(1)} MB → ${(blob.size / 1024 / 1024).toFixed(1)} MB`,
                status: "done",
              }
            : item
        )
      );
    } catch (err) {
      // no audio track is the most common real failure here — surface it plainly
      // rather than a raw ffmpeg stderr dump
      const message = err instanceof Error ? err.message : "Extraction failed";
      setError(message.includes("Stream map") ? "This video has no audio track to extract." : message);
      setRecent((prev) => prev.filter((item) => !(item.name === file.name && item.status === "live")));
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
      <Breadcrumb page="Video to Audio"/>

      <div className="flex flex-col lg:flex-row gap-4 mt-4">
        <div className="flex flex-col flex-1 gap-4">
          <div className="p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <Dropzone onFile={setFile} fileName={file?.name} />
          </div>
          <RecentlyExtracted items={recent} />
        </div>

        <div className="flex flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border w-full lg:w-80">
          <span className="text-xs font-mono tracking-wide uppercase text-text-low mb-3">
            Extraction panel
          </span>

          <SqueezeGauge
            from={file ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : "—"}
            to={outputBlob ? `≈ ${(outputBlob.size / 1024 / 1024).toFixed(1)} MB` : null}
          />

          <div className="flex flex-col gap-4 mt-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">Audio format</span>
              <FormatChips active={format} onSelect={setFormat} />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-text-mid">
                Bitrate
                {format === "wav" && (
                  <span className="text-text-low"> (n/a — WAV is uncompressed)</span>
                )}
              </span>
              <Select value={bitrate} options={BITRATES} onChange={setBitrate} />
            </div>

            <button
              onClick={handleExtract}
              disabled={!file || !loaded || taskRunning}
              className="w-full py-2.5 rounded-lg bg-primary text-black font-semibold text-sm hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {taskRunning ? `Extracting… ${taskProgress}%` : "Extract audio"}
            </button>

            {error && <span className="text-xs text-red-400 font-mono">{error}</span>}

            {outputUrl && (
              <a
                href={outputUrl}
                download={`${file?.name.replace(/\.\w+$/, "")}.${format === "mp3" ? "mp3" : format}`}
                className="text-center text-sm font-semibold text-teal border border-teal/30 bg-teal/10 rounded-lg py-2 hover:bg-teal/20"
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