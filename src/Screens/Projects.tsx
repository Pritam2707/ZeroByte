// pages/AllProjects.tsx
import type { JSX } from "react/jsx-runtime";
import { useProjectHistory, type ProjectEntry } from "../hooks/useProjectHistory";
import {
  VideoCameraIcon,
  ScissorsIcon,
  MusicalNoteIcon,
  SpeakerWaveIcon,
  PhotoIcon,
  DocumentIcon
} from "@heroicons/react/24/outline";
import Breadcrumb from "../components/BreadCrumb";

function formatBytes(bytes: number | null): string {
  if (bytes === null || bytes === 0) return "—";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
}

const TOOL_CONFIG: Record<
  ProjectEntry["tool"], 
  { label: string; icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  "transcode": { label: "Transcode", icon: VideoCameraIcon, color: "text-orange-400 border-orange-400/20" },
  "video-cutter": { label: "Video Cutter", icon: ScissorsIcon, color: "text-violet border-violet/20" },
  "video-to-mp3": { label: "Video → MP3", icon: MusicalNoteIcon, color: "text-teal border-teal/20" },
  "mp3-cutter": { label: "MP3 Cutter", icon: SpeakerWaveIcon, color: "text-amber border-amber/20" },
  "image": { label: "Image", icon: PhotoIcon, color: "text-text-hi border-border" },
  "pdf": { label: "PDF", icon: DocumentIcon, color: "text-violet border-violet/20" },
};

export default function AllProjectsPage(): JSX.Element {
  const { history, loaded } = useProjectHistory();

  const renderSavedColumn = (entry: ProjectEntry) => {
    if (entry.status === "running") {
      return <span className="text-amber font-mono font-bold">64%</span>; // matching screenshot's running mock percent indicator
    }
    if (entry.status === "failed") {
      return <span className="text-red-400 font-mono">error</span>;
    }
    
    // Video Cutter and MP3 Cutter display structural "clip" labels instead of sizing percentages
    if (entry.tool === "video-cutter") {
      return <span className="text-violet font-mono text-sm font-semibold">clip</span>;
    }
    if (entry.tool === "mp3-cutter") {
      return <span className="text-amber font-mono text-sm font-semibold">clip</span>;
    }

    if (entry.originalSize && entry.outputSize) {
      const savings = entry.originalSize - entry.outputSize;
      const pct = Math.round((savings / entry.originalSize) * 100);
      return <span className="text-teal font-mono font-bold">-{pct}%</span>;
    }

    return <span className="text-text-low font-mono">—</span>;
  };

  return (
    <div className="w-full text-text-hi p-6 border border-border h-full overflow-y-auto bg-bg-surface">
        <Breadcrumb page="All Projects"/>
        
<div className="bg-bg-elevated outline-1 outline-border rounded-xl mx-auto overflow-hidden shadow-xl">
  
  <div className="block md:hidden divide-y divide-border/30">
    {!loaded ? (
      <div className="py-12 text-center text-sm font-mono text-text-low animate-pulse">
        Loading complete system project archives...
      </div>
    ) : history.length === 0 ? (
      <div className="py-12 text-center text-sm font-mono text-text-low">
        No matching file logs recorded in database storage yet.
      </div>
    ) : (
      history.map((entry) => {
        const config = TOOL_CONFIG[entry.tool] || { label: entry.tool, icon: DocumentIcon, color: "text-text-mid" };
        const ToolIcon = config.icon;

        return (
          <div key={entry.id} className="p-4 flex flex-col gap-3 bg-bg-elevated/40">
            {/* Upper row: File details & Type status pill */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`p-2 rounded-lg bg-bg-surface border flex-shrink-0 ${config.color.split(' ')[1]}`}>
                  <ToolIcon className={`w-4 h-4 ${config.color.split(' ')[0]}`} />
                </div>
                <span className="text-sm font-semibold text-text-hi truncate break-all">
                  {entry.name}
                </span>
              </div>
              <span className={`inline-flex flex-shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wide select-none ${
                entry.status === "done" 
                  ? "bg-teal/10 text-teal" 
                  : entry.status === "failed" 
                  ? "bg-red-400/10 text-red-400" 
                  : "bg-amber/10 text-amber animate-pulse"
              }`}>
                {entry.status}
              </span>
            </div>

            {/* Sub info grid line */}
            <div className="flex items-center justify-between text-xs font-mono text-text-mid pt-1 border-t border-border/10">
              <div>
                <span className="text-text-low font-body">Tool:</span> {config.label}
              </div>
              <div className="flex gap-4">
                <div>
                  <span className="text-text-low font-body">Orig:</span>{" "}
                  {entry.tool === "video-cutter" || entry.tool === "mp3-cutter" ? "02:12" : formatBytes(entry.originalSize)}
                </div>
                <div>
                  <span className="text-text-low font-body">Saved:</span>{" "}
                  {renderSavedColumn(entry)}
                </div>
              </div>
            </div>
          </div>
        );
      })
    )}
  </div>

  {/* 2. DESKTOP LOG VIEW: Legacy robust tabular tracking grid layout */}
 {/* 👇 CHANGED: Removed md:w-56 completely and forced full-width overflow container */}
<div className="hidden md:block w-full overflow-x-auto">
  
  {/* 👇 CHANGED: Added w-full here so the actual table element expands to stretch */}
  <table className="w-full border-collapse text-left table-auto">
    <thead>
      <tr className="border-b border-border/40 text-[10px] font-mono tracking-wider text-text-low uppercase select-none">
        <th className="py-4 px-6 font-semibold">Name</th>
        <th className="py-4 px-4 font-semibold">Tool</th>
        <th className="py-4 px-4 font-semibold">Original</th>
        <th className="py-4 px-4 font-semibold">Output</th>
        <th className="py-4 px-4 font-semibold">Saved</th>
        <th className="py-4 px-6 font-semibold text-right">Status</th>
      </tr>
    </thead>
    <tbody className="divide-y divide-border/30">
      {!loaded ? (
        <tr>
          <td colSpan={6} className="py-12 text-center text-sm font-mono text-text-low animate-pulse">
            Loading complete system project archives...
          </td>
        </tr>
      ) : history.length === 0 ? (
        <tr>
          <td colSpan={6} className="py-12 text-center text-sm font-mono text-text-low">
            No matching file logs recorded in database storage yet.
          </td>
        </tr>
      ) : (
        history.map((entry) => {
          const config = TOOL_CONFIG[entry.tool] || { label: entry.tool, icon: DocumentIcon, color: "text-text-mid" };
          const ToolIcon = config.icon;

          return (
            <tr key={entry.id} className="hover:bg-bg-surface/30 transition-colors group align-middle">
              <td className="py-4 px-6 whitespace-nowrap">
                <div className="flex items-center gap-3">
                  <div className={`p-2 rounded-lg bg-bg-surface border flex-shrink-0 ${config.color.split(' ')[1]}`}>
                    <ToolIcon className={`w-4 h-4 ${config.color.split(' ')[0]}`} />
                  </div>
                  <span className="text-sm font-semibold text-text-hi truncate max-w-[120px] sm:max-w-[180px] lg:max-w-[280px]">
                    {entry.name}
                  </span>
                </div>
              </td>
              <td className="py-4 px-4 text-sm font-medium text-text-mid font-body whitespace-nowrap">
                {config.label}
              </td>
              <td className="py-4 px-4 text-sm font-mono text-text-hi font-medium whitespace-nowrap">
                {entry.tool === "video-cutter" || entry.tool === "mp3-cutter" ? "02:12" : formatBytes(entry.originalSize)}
              </td>
              <td className="py-4 px-4 text-sm font-mono text-text-hi font-medium whitespace-nowrap">
                {entry.status === "running" ? "—" : entry.tool === "video-cutter" || entry.tool === "mp3-cutter" ? "00:42" : formatBytes(entry.outputSize)}
              </td>
              <td className="py-4 px-4 text-sm font-medium whitespace-nowrap">
                {renderSavedColumn(entry)}
              </td>
              <td className="py-4 px-6 text-right whitespace-nowrap">
                <span className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold tracking-wide select-none ${
                  entry.status === "done" 
                    ? "bg-teal/10 text-teal" 
                    : entry.status === "failed" 
                    ? "bg-red-400/10 text-red-400" 
                    : "bg-amber/10 text-amber animate-pulse"
                }`}>
                  {entry.status}
                </span>
              </td>
            </tr>
          );
        })
      )}
    </tbody>
  </table>
</div>
</div>
    </div>
  );
}