// hooks/useThemeSync.ts
import { useEffect } from "react";
import { useSettings } from "./useSettings";

const ALL_THEME_CLASSES = ["theme-dark", "theme-oled", "theme-light", "theme-forest", "theme-cyberpunk", "theme-sepia",
    "theme-dracula",     
    "theme-tokyonight",  
    "theme-neonfrenzy",   
    "theme-colorful"
];

export function useThemeSync(): void {
    const { settings } = useSettings();

    useEffect(() => {
        const currentTheme = settings.general?.theme || "dark";
        const root = window.document.documentElement;
        const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

        const applyTheme = () => {
            root.classList.remove(...ALL_THEME_CLASSES);
            if (currentTheme === "system") {
                root.classList.add(mediaQuery.matches ? "theme-dark" : "theme-light");
            } else {
                root.classList.add(`theme-${currentTheme}`);
            }
        };

        applyTheme();

        const handleSystemChange = () => {
            if (currentTheme === "system") applyTheme();
        };

        mediaQuery.addEventListener("change", handleSystemChange);
        return () => mediaQuery.removeEventListener("change", handleSystemChange);
    }, [settings.general?.theme]); 
}