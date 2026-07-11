import type { JSX } from "react/jsx-runtime";

export default function NotFound(): JSX.Element {
  return (
    <div className="absolute z-[999] bg-white p-2 border shadow-md bottom-2 right-2 rounded"> 
        <span className="block sm:hidden">mobile</span>
        <span className="hidden sm:block lg:hidden">tab</span>
        <span className="hidden lg:block">desktop</span>
    </div>
  );
}