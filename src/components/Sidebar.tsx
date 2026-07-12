import type { JSX } from "react/jsx-runtime";
import Logo from "../assets/svgviewer-output.svg"
import { Link, useLocation } from "react-router";
import { Cog6ToothIcon, FolderIcon, QuestionMarkCircleIcon, Squares2X2Icon } from "@heroicons/react/24/outline";

export default function Sidebar(): JSX.Element {
    const location = useLocation();
    
    const navItems = [
        { label: 'Dashboard', path: '/', Icon: Squares2X2Icon },
        { label: 'Projects', path: '/projects', Icon: FolderIcon },
        { label: 'Settings', path: '/settings', Icon: Cog6ToothIcon },
        { label: 'Help', path: '/help', Icon: QuestionMarkCircleIcon },
    ]

    return (
        <div className="hidden md:block p-4 h-full  lg:w-64 w-56 bg-bg-canvas flex flex-col">
            <img src={Logo} alt="" />
            <ul className="mt-6">
            {navItems.map((item) => {
                const isActive = location.pathname === item.path

                return (
                    <li key={item.path}>
                        <Link
                            to={item.path}
                            className={`flex items-center gap-3 px-4 py-2.5 rounded-md transition-colors duration-200 font-medium
                ${isActive ? 'text-text-hi bg-primary/25 outline-1  outline-primary ' : 'text-text-mid hover:text-text-hi hover:bg-bg-elevated'}`}
                        >
                            <item.Icon className={`w-6 h-6 shrink-0 ${isActive?"text-primary":"text-mid"} `} />
                            <span>{item.label}</span>
                        </Link>
                    </li>
                )
            })}
            </ul>
        </div>
    );
}