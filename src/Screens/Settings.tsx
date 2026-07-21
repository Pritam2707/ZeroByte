// Screens/Settings.tsx
import type { JSX } from "react/jsx-runtime";
import { useState } from "react";
import { useSettings } from "../hooks/useSettings";
import { useProjectHistory } from "../hooks/useProjectHistory";
import Breadcrumb from "../components/BreadCrumb";
import { TrashIcon } from "@heroicons/react/24/outline";

export default function SettingsScreen(): JSX.Element {
  const { settings, updateGeneral, updateFFmpeg, resetAll } = useSettings();
  const { clearHistory, history } = useProjectHistory();
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  // App version declaration
  const APP_VERSION = "v0.1.2-beta";

  // Clean toggle layout sub-component to eliminate duplicate markup blocks
  const SettingToggle = ({
    title,
    description,
    checked,
    onChange,
    disabled = false,
  }: {
    title: string;
    description: string;
    checked: boolean;
    onChange: (val: boolean) => void;
    disabled?: boolean;
  }) => (
    <div className={`flex items-center justify-between py-3 gap-6 ${disabled ? "opacity-50" : ""}`}>
      <div className="flex flex-col">
        <span className="text-md font-semibold text-text-hi font-body">{title}</span>
        <span className="text-sm text-text-low mt-0.5 font-body leading-relaxed">{description}</span>
      </div>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out outline-none ${checked ? "bg-primary" : "bg-bg-surface border border-border"
          } ${disabled ? "cursor-not-allowed" : ""}`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full shadow ring-0 transition duration-200 ease-in-out ${checked ? "translate-x-5 bg-black" : "translate-x-0 bg-text-low"
            }`}
        />
      </button>
    </div>
  );

  const handleClearHistory = async () => {
    await clearHistory();
    setIsConfirmingClear(false);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-bg-surface p-6">
      <div className="flex justify-between items-center mb-6 mx-auto">
        <Breadcrumb page="Settings" />
        <button
          onClick={resetAll}
          className="text-xs font-mono text-text-low hover:text-text-hi border border-border rounded-lg px-3 py-1 bg-bg-elevated/40 hover:bg-bg-elevated transition-colors"
        >
          Reset to Defaults
        </button>
      </div>

      {/* Main Container Card */}
      <div className="w-full bg-bg-elevated outline-1 outline-border rounded-xl mx-auto p-6 space-y-8 shadow-xl mb-8">

        {/* ==================== GENERAL PREFERENCES ==================== */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-mono font-bold tracking-wider text-primary uppercase select-none">
            Preferences
          </h2>

          {/* Theme Config Selection */}
          <div className="flex items-center justify-between py-3 gap-6">
            <div className="flex flex-col">
              <span className="text-md font-semibold text-text-hi font-body">Application Theme</span>
              <span className="text-sm text-text-low mt-0.5 font-body">
                Adjust the layout's baseline style
              </span>
            </div>
            <select
              value={settings.general?.theme ?? "dark"}
              onChange={(e) => updateGeneral({ theme: e.target.value as any })}
              className="bg-bg-surface border border-border text-text-hi rounded-lg px-3 py-2 text-sm font-mono outline-none min-w-[160px] cursor-pointer hover:border-border-soft transition-colors"
            >
              <option value="dark">Deep Charcoal</option>
              <option value="oled">Pure Black (OLED)</option>
              <option value="light">Crisp Light</option>
              <option value="forest">Nord Forest</option>
              <option value="cyberpunk">Neon Cyberpunk</option>
              <option value="sepia">Warm Sepia</option>
              <option value="dracula">Dracula Dark</option>
              <option value="tokyonight">Tokyo Night</option>
              <option value="neonfrenzy">Neon Frenzy</option>
              <option value="colorful">Candy Colorful</option>
              <option value="system">Match System</option>
            </select>
          </div>
        </div>

        {/* ==================== PROCESSING SECTION ==================== */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-mono font-bold tracking-wider text-primary uppercase select-none">
            Processing
          </h2>

          <div className="divide-y divide-border/20">
            {/* Default Quality Dropdown */}
            <div className="flex items-center justify-between py-3 gap-6">
              <div className="flex flex-col">
                <span className="text-md font-semibold text-text-hi font-body">Default quality</span>
                <span className="text-sm text-text-low mt-0.5 font-body">
                  Used when a tool doesn't set its own quality
                </span>
              </div>
              <select
                value={settings.general?.defaultQuality ?? "balanced"}
                onChange={(e) => updateGeneral({ defaultQuality: e.target.value as any })}
                className="bg-bg-surface border border-border text-text-hi rounded-lg px-3 py-2 text-sm font-mono outline-none min-w-[140px] cursor-pointer hover:border-border-soft transition-colors"
              >
                <option value="low">Low Quality</option>
                <option value="balanced">Balanced</option>
                <option value="high">High Quality</option>
              </select>
            </div>

            <div className="pt-2">
              <SettingToggle
                title="Multi-threaded encoding"
                description="Uses more CPU cores, faster on large files"
                checked={settings.ffmpeg?.threads === 2}
                onChange={(checked) => updateFFmpeg({ threads: checked ? 2 : 1 })}
              />
            </div>

            {/* Contextual Video Tool Setting: Auto-mute Preview Loops */}
            <div className="pt-2">
              <SettingToggle
                title="Auto-mute video previews"
                description="Mute the cutter interface canvas player viewport automatically"
                checked={settings.ffmpeg?.autoMutePreview ?? true}
                onChange={(checked) => updateFFmpeg({ autoMutePreview: checked })}
              />
            </div>

            <div className="pt-2">
              <SettingToggle
                title="Keep original files"
                description="Never overwrite the source file"
                checked={settings.general?.keepOriginals ?? true}
                onChange={(checked) => updateGeneral({ keepOriginals: checked })}
              />
            </div>
          </div>
        </div>

        {/* ==================== STORAGE SECTION ==================== */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-mono font-bold tracking-wider text-primary uppercase select-none">
            Storage
          </h2>

          <div className="divide-y divide-border/20">
            <SettingToggle
              title="Auto-clear cache"
              description="Remove temporary buffers after export"
              checked={settings.general?.autoClearCache ?? true}
              onChange={(checked) => updateGeneral({ autoClearCache: checked })}
            />

            {/* Clear History Button Feature Node */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between py-4 gap-4">
              <div className="flex flex-col">
                <span className="text-md font-semibold text-text-hi font-body">Clear Conversion History</span>
                <span className="text-sm text-text-low mt-0.5 font-body">
                  Permanently purge localized project index lists from IndexedDB ({history.length} items logged)
                </span>
              </div>

              <div className="flex items-center gap-2 self-start sm:self-center">
                {isConfirmingClear ? (
                  <div className="flex gap-1.5 font-mono text-xs">
                    <button
                      onClick={handleClearHistory}
                      className="px-3 py-1.5 bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg hover:bg-red-500/30 transition-colors"
                    >
                      Confirm Delete
                    </button>
                    <button
                      onClick={() => setIsConfirmingClear(false)}
                      className="px-3 py-1.5 bg-bg-surface border border-border rounded-lg text-text-mid hover:text-text-hi transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    disabled={history.length === 0}
                    onClick={() => setIsConfirmingClear(true)}
                    className="flex items-center gap-1.5 text-xs font-mono text-text-low hover:text-red-400 border border-border hover:border-red-500/20 rounded-lg px-3 py-1.5 bg-bg-surface/50 hover:bg-red-500/5 disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:text-text-low disabled:hover:border-border disabled:hover:bg-bg-surface/50 transition-all"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                    Clear Records
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* ==================== PRIVACY & SYSTEM ==================== */}
        <div className="space-y-4">
          <h2 className="text-[10px] font-mono font-bold tracking-wider text-primary uppercase select-none">
            Privacy & System
          </h2>

          <div className="divide-y divide-border/20">
            <SettingToggle
              title="Local-only processing"
              description="All tools run in-browser via WebAssembly — nothing is uploaded"
              checked={true}
              onChange={() => { }}
              disabled={true}
            />

            <div className="pt-2">
              <SettingToggle
                title="Usage analytics"
                description="Anonymous, aggregate — never file contents"
                checked={settings.general?.analyticsEnabled ?? false}
                onChange={() => { }}
                disabled={true}
              />
            </div>
          </div>
        </div>

      </div>

      {/* ==================== APP VERSION METADATA FOOTER ==================== */}
      <div className="max-w-3xl mx-auto flex flex-col items-center justify-center gap-1.5 py-4 border-t border-border/20">
        <div className="flex items-center gap-2 text-xs font-mono text-text-low">
          <span className="px-2 py-0.5 rounded bg-bg-elevated border border-border font-bold text-text-hi">
            {APP_VERSION}
          </span>
          <span>•</span>
          <span>WebAssembly Sandbox Stable</span>
        </div>
        <p className="text-[10px] font-mono text-text-low text-center max-w-md px-4 leading-relaxed">
          ZeroByte uses high-performance localized memory spaces. Engine libraries compile natively under secure origin structures on your device.
        </p>
      </div>
    </div>
  );
}