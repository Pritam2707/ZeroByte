import type { JSX } from "react/jsx-runtime";
import UnavailablePage from "./Unavailable";
import Breadcrumb from "../components/BreadCrumb";

export default function Projects(): JSX.Element {
  return (
       <div className="w-full text-text-hi p-6 border border-border h-full overflow-y-auto bg-bg-surface">

                  <Breadcrumb page="Projects"/>


           <UnavailablePage/>
      
       
      </div>
  );
}