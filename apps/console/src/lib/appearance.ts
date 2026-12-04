import { create } from "zustand";
import { persist } from "zustand/middleware";

interface Appearance {
  theme: "dark" | "light";
  toggle: () => void;
}
export const useAppearance = create<Appearance>()(
  persist(
    (set) => ({
      theme: globalThis.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light",
      toggle: () => set((state) => ({ theme: state.theme === "dark" ? "light" : "dark" })),
    }),
    { name: "su.console.appearance", partialize: ({ theme }) => ({ theme }) },
  ),
);
