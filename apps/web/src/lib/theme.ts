import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark";
interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      theme: globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light",
      toggleTheme: () => set(({ theme }) => ({ theme: theme === "dark" ? "light" : "dark" })),
    }),
    { name: "su.web.appearance", partialize: ({ theme }) => ({ theme }) },
  ),
);
