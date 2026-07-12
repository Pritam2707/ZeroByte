// import { Link } from "react-router";
import { Link } from "react-router";
import type { JSX } from "react/jsx-runtime"

// UnavailablePage.jsx
export default function UnavailablePage(): JSX.Element {
    return (
        <div className="min-h-screen bg-bg-canvas flex items-center justify-center px-6">
            <div className="max-w-sm w-full text-center">

                {/* flatlined gauge — signals "engine offline" rather than "not found" */}
                <div className="flex items-end justify-center gap-1 h-16 mb-8">
                    <div className="w-2 bg-amber/50 rounded-t" style={{ height: "18%" }} />
                    <div className="w-2 bg-amber/50 rounded-t" style={{ height: "16%" }} />
                    <div className="w-2 bg-amber rounded-t" style={{ height: "20%" }} />
                    <div className="w-2 bg-amber/50 rounded-t" style={{ height: "15%" }} />
                    <div className="w-2 bg-amber/50 rounded-t" style={{ height: "17%" }} />
                    <div className="w-2 bg-amber/50 rounded-t" style={{ height: "18%" }} />
                </div>

                <div className="font-mono text-xs tracking-widest uppercase text-text-low mb-2">
                    Error 503
                </div>
                <h1 className="font-display font-semibold text-2xl text-text-hi mb-2">
                    Compression engine unavailable
                </h1>
                <p className="text-sm text-text-mid mb-8 leading-relaxed">
                    {/* ffmpeg.wasm couldn't start in this browser. This can happen if
                    WebAssembly is blocked, or the tab lost too much memory. */}
                    The App is under development
                </p>

                <div className="flex items-center justify-center gap-3">
                    <button
                        onClick={() => window.location.reload()}
                        className="bg-primary text-black font-semibold text-sm
                       rounded-lg px-6 py-2.5 hover:bg-primary/90 transition-colors"
                    >
                        Retry
                    </button>
                    <Link
                        to="/"
                        className="border border-border text-text-hi font-semibold text-sm
                       rounded-lg px-6 py-2.5 hover:bg-bg-elevated transition-colors"
                    replace
                    >
                        Go home
                    </Link>
                </div>
            </div>
        </div>
    );
}