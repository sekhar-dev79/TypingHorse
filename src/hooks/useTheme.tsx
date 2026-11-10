import type { ReactNode } from "react";
import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useState,
} from "react";
import type { Theme } from "../themes/themes";
import { applyTheme, themes } from "../themes/themes";

interface ThemeContextValue {
  theme: Theme;
  themeName: string;
  setTheme: (name: string) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeName, setThemeName] = useState(() => {
    const saved = localStorage.getItem("typinghorse-theme");
    return saved && themes[saved] ? saved : "gruvboxDark";
  });

  const theme = themes[themeName] ?? themes["gruvboxDark"]!;

  useLayoutEffect(() => {
    applyTheme(theme);
    localStorage.setItem("typinghorse-theme", themeName);
  }, [theme, themeName]);

  const setTheme = useCallback((name: string) => {
    if (themes[name]) {
      setThemeName(name);
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, themeName, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
