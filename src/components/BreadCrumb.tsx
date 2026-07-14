import { Link } from "react-router";
import type { JSX } from "react/jsx-runtime";

interface BreadcrumbProps {
  page: string;
}

export default function Breadcrumb({ page }: BreadcrumbProps): JSX.Element {
  return (
    
    <nav className="text-primary text-md flex flex-col   mt-4   pb-5">
      <span className="text-sm  text-primary">
        <Link to="/" className="opacity-60" replace>HOME</Link>
        {" "}<span className="text-text-hi">›</span>{" "}
        <span className="opacity-80">{page.toUpperCase()}</span>
      </span>
      <span className="text-2xl font-bold text-text-hi font-display mt-1">
        Image Compressor
      </span>
    </nav>
  );
}