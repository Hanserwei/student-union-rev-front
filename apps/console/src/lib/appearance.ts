import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Appearance {
  theme: "dark" | "light";
  toggle: () => void;
}
const initialTheme = document.documentElement.dataset.theme;

export const useAppearance = create<Appearance>()(
  persist(
    (set) => ({
      theme:
        initialTheme === "light" || initialTheme === "dark"
          ? initialTheme
          : globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light",
      toggle: () => set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
    }),
    {
      name: "su.console.appearance",
      partialize: ({ theme }) => ({ theme }),
      // 首屏脚本已读取并校验偏好，挂载时直接沿用，避免损坏的记录再次覆盖主题。
      skipHydration: true,
    },
  ),
);
