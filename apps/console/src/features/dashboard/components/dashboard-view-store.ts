import { create } from "zustand";
import { type DashboardCardId, type DashboardViewMode, dashboardCardIds } from "./chart-spec";

interface DashboardViewState {
  defaultMode: DashboardViewMode;
  cardModes: Partial<Record<DashboardCardId, DashboardViewMode>>;
  setAllMode: (mode: DashboardViewMode) => void;
  setCardMode: (cardId: DashboardCardId, mode: DashboardViewMode) => void;
}

export function selectGlobalMode(state: DashboardViewState): DashboardViewMode | "mixed" {
  const first = state.cardModes[dashboardCardIds[0]] ?? state.defaultMode;
  return dashboardCardIds.every((id) => (state.cardModes[id] ?? state.defaultMode) === first)
    ? first
    : "mixed";
}

export const useDashboardView = create<DashboardViewState>()((set) => ({
  defaultMode: "chart",
  cardModes: {},
  setAllMode: (mode) => set({ defaultMode: mode, cardModes: {} }),
  setCardMode: (cardId, mode) =>
    set((state) => ({
      cardModes: { ...state.cardModes, [cardId]: mode },
    })),
}));
