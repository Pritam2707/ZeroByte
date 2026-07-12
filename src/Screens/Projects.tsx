import { Link } from "react-router";
import type { JSX } from "react/jsx-runtime";
import UnavailablePage from "./Unavailable";

export default function Projects(): JSX.Element {
  return (
       <div className="w-full text-text-hi p-6 border border-border h-full overflow-y-auto bg-bg-surface">

      <div className="w-full flex justify-between items-center my-4 pb-5">
        <div>
          <div className="text-xs  font-medium  tracking-wide uppercase mb-1 text-primary">
            <Link to="/" replace className="opacity-80" >Home</Link> 
             <span className="mx-1 text-text-hi">&rsaquo;</span>
             <span className=" font-semibold">Projects</span>
          </div>
          <h1 className="text-2xl font-bold  tracking-tight">All projects</h1>
        </div>
      </div>

           <UnavailablePage/>
      
       
      </div>
  );
}