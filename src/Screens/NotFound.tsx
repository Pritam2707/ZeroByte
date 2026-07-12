import { Link } from "react-router";
import type { JSX } from "react/jsx-runtime";

// NotFoundPage.jsx
export default function NotFoundPage():JSX.Element {
  return (
    <div className="h-full bg-bg-canvas flex items-center justify-center px-6">
      <div className="max-w-sm w-full text-center">

        {/* broken squeeze-gauge illustration — same motif as the conversion panel */}
        <div className="flex items-end justify-center gap-1 h-16 mb-8 opacity-80">
          <div className="w-2 bg-border rounded-t" style={{ height: "40%" }} />
          <div className="w-2 bg-border rounded-t" style={{ height: "70%" }} />
          <div className="w-2 bg-primary/40 rounded-t" style={{ height: "20%" }} />
          <div className="w-2 bg-border rounded-t" style={{ height: "55%" }} />
          <div className="w-2 bg-primary rounded-t" style={{ height: "85%" }} />
          <div className="w-2 bg-border rounded-t" style={{ height: "30%" }} />
        </div>

        <div className="font-mono text-xs tracking-widest uppercase text-text-low mb-2">
          Error 404
        </div>
        <h1 className="font-display font-semibold text-2xl text-text-hi mb-2">
          Nothing to compress here
        </h1>
        <p className="text-sm text-text-mid mb-8 leading-relaxed">
          The page you're looking for doesn't exist, or the link's outdated.
        </p>

        <Link
          to="/"
          className="inline-block bg-primary text-black font-semibold text-sm
                     rounded-lg px-6 py-2.5 hover:bg-primary/90 transition-colors"
        >
          Back to dashboard
        </Link>
      </div>
    </div>
  );
}