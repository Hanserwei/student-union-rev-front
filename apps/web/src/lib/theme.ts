import { create } from "zustand";

type Theme = "light" | "dark";
interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
}

export const useTheme = create<ThemeState>((set) => ({
  theme: globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light",
  toggleTheme: () => set(({ theme }) => ({ theme: theme === "dark" ? "light" : "dark" })),
}));
