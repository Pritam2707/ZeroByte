import type { JSX } from "react/jsx-runtime";
import Logo from "../assets/svgviewer-output.svg"
import { Link, useLocation } from "react-router";
import { Cog6ToothIcon, FolderIcon, QuestionMarkCircleIcon, Squares2X2Icon } from "@heroicons/react/24/outline";

export default function Sidebar(): JSX.Element {
    const location = useLocation();
    
    // Split into structural navigation areas
    const NavItems = [
        { label: 'Dashboard', path: '/', Icon: Squares2X2Icon },
        { label: 'Projects', path: '/projects', Icon: FolderIcon },
        { label: 'Settings', path: '/settings', Icon: Cog6ToothIcon },
        { label: 'Help', path: '/help', Icon: QuestionMarkCircleIcon },
    ];

    // Reusable rendering function to keep markup clean
    const renderLinks = (items: typeof NavItems) => items.map((item) => {
        const isActive = location.pathname === item.path;
        return (
            <li key={item.path}>
                <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-md transition-colors duration-200 font-medium
                        ${isActive 
                            ? 'text-text-hi bg-primary/25 outline-1 outline-primary' 
                            : 'text-text-mid hover:text-text-hi hover:bg-bg-elevated'}`}
                            replace
                >
                    <item.Icon className={`w-6 h-6 shrink-0 ${isActive ? "text-primary" : "text-mid"}`} />
                    <span>{item.label}</span>
                </Link>
            </li>
        );
    });

    return (
        <div className="hidden md:flex flex-col p-4 h-full lg:w-64 w-56 bg-bg-canvas overflow-y-auto">
            <img src={Logo} alt="" className="w-auto h-16 self-start" />
            
            <ul className="mt-6 flex flex-col gap-1">
                {renderLinks(NavItems)}
            </ul>
            
            <div className="mt-auto flex flex-col gap-6">
               
                
                <div className="px-4 text-sm text-text-muted border-t border-border py-4 leading-relaxed">
                    <span className="font-semibold block text-text-low mb-0.5">RUNTIME <span className="text-text-mid">ffmpeg.wasm</span></span>
                   <span className="text-text-mid"> Files never leave this device.</span>
                </div>
            </div>
        </div>
    );
}