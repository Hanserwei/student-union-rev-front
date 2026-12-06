import { create } from "zustand";
import {
  hasStoredCompletion,
  isTourCompleted,
  ONBOARDING_VERSION,
  type PersistedOnboardingState,
  saveTourCompletion,
  type TourId,
} from "./progress";

export interface PendingTourRequest {
  tourId: TourId;
  targetPath: string;
}

export interface OnboardingState {
  completed: PersistedOnboardingState["completed"];
  open: boolean;
  activeTour: TourId | null;
  currentStep: number;
  pendingTour: PendingTourRequest | null;
  startTour: (tourId: TourId) => void;
  queueTour: (tourId: TourId, targetPath: string) => void;
  consumePendingTour: (pathname: string) => boolean;
  setCurrentStep: (step: number) => void;
  closeTour: (markAccountKey?: string) => void;
  hasCompleted: (accountKey: string, tourId: TourId) => boolean;
  markCompleted: (accountKey: string, tourId: TourId) => void;
  resetRuntime: () => void;
}

export const useOnboarding = create<OnboardingState>((set, get) => ({
  completed: {},
  open: false,
  activeTour: null,
  currentStep: 0,
  pendingTour: null,
  startTour: (tourId) =>
    set({
      open: true,
      activeTour: tourId,
      currentStep: 0,
      pendingTour: null,
    }),
  queueTour: (tourId, targetPath) =>
    set({
      open: false,
      activeTour: null,
      currentStep: 0,
      pendingTour: { tourId, targetPath },
    }),
  consumePendingTour: (pathname) => {
    const pending = get().pendingTour;
    if (!pending) return false;
    if (pathname === pending.targetPath || pathname.startsWith(`${pending.targetPath}/`)) {
      set({
        open: true,
        activeTour: pending.tourId,
        currentStep: 0,
        pendingTour: null,
      });
      return true;
    }
    return false;
  },
  setCurrentStep: (step) => set({ currentStep: step }),
  closeTour: (accountKey) => {
    const { activeTour, markCompleted, resetRuntime } = get();
    if (accountKey && activeTour) markCompleted(accountKey, activeTour);
    resetRuntime();
  },
  hasCompleted: (accountKey, tourId) =>
    isTourCompleted(get().completed, accountKey, tourId) || hasStoredCompletion(accountKey, tourId),
  markCompleted: (accountKey, tourId) => {
    saveTourCompletion(accountKey, tourId);
    set(({ completed }) => ({
      completed: {
        ...completed,
        [accountKey]: { ...completed[accountKey], [tourId]: ONBOARDING_VERSION },
      },
    }));
  },
  resetRuntime: () =>
    set({
      open: false,
      activeTour: null,
      currentStep: 0,
      pendingTour: null,
    }),
}));
