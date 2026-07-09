import { createContext, useContext } from "react";
import type { ThemeTokens } from "@intake/engine";

const ThemeContext = createContext<ThemeTokens | null>(null);

export function ThemeProvider({ theme, children }: { theme: ThemeTokens; children: React.ReactNode }) {
  return <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>;
}

/** Mirrors the original app's single-token-object pattern (`C.teal`, `C.fontBody`, ...) but sourced from schema JSON instead of a hardcoded file — re-skinning per prospect is editing data, not code. */
export function useTheme(): ThemeTokens {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error("useTheme() called outside <ThemeProvider>");
  return theme;
}
