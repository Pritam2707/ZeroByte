import type { JSX } from "react/jsx-runtime";
import { Link, useLocation } from "react-router";
import { Cog6ToothIcon, FolderIcon, QuestionMarkCircleIcon, Squares2X2Icon } from "@heroicons/react/24/outline";

export default function Dock(): JSX.Element {
    const location = useLocation();
    
    const navItems = [
        {  path: '/', Icon: Squares2X2Icon },
        {  path: '/projects', Icon: FolderIcon },
        {  path: '/settings', Icon: Cog6ToothIcon },
        {  path: '/help', Icon: QuestionMarkCircleIcon },
    ]

    return (
    
        <div className=" md:hidden bg-bg-surface">
            <ul className="  p-4  h-16 w-full flex items-center justify-around bg-bg-canvas rounded-2xl border border-border">
        {navItems.map((item) => {
            const isActive = location.pathname === item.path

            return (
                <li key={item.path} className="flex-1 flex justify-center">
                    <Link
                        to={item.path}
                        className={`flex items-center px-4 py-2.5 rounded-md transition-colors duration-200 font-medium justify-center
            ${isActive ? 'text-text-hi bg-primary/25 outline-1 outline-primary' : 'text-text-mid hover:text-text-hi hover:bg-bg-elevated'}`}
                   replace
                   >
                        <item.Icon className={`w-6 h-6 shrink-0 ${isActive ? "text-primary" : "text-mid"}`} />
                    </Link>
                </li>
            )
        })}
        </ul>
        </div>
    );
}