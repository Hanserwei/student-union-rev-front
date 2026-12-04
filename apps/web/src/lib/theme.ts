import { create } from "zustand";
import { persist } from "zustand/middleware";

type Theme = "light" | "dark";
interface ThemeState {
  theme: Theme;
  toggleTheme: () => void;
}

const initialTheme = document.documentElement.dataset.theme;

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      theme:
        initialTheme === "light" || initialTheme === "dark"
          ? initialTheme
          : globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light",
      toggleTheme: () => set(({ theme }) => ({ theme: theme === "dark" ? "light" : "dark" })),
    }),
    {
      name: "su.web.appearance",
      partialize: ({ theme }) => ({ theme }),
      // 首屏脚本已读取并校验偏好，挂载时直接沿用，避免损坏的记录再次覆盖主题。
      skipHydration: true,
    },
  ),
);
