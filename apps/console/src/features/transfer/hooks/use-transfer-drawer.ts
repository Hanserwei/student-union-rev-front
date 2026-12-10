import { create } from "zustand";
import {
  type TransferDrawerTab,
  type TransferExportDataset,
  type TransferImportDataset,
  type TransferSearch,
  transferSearch,
} from "../schemas/transfer";

export interface OpenTransferDrawerOptions {
  tab?: TransferDrawerTab;
  highlightJobId?: string | null;
  exportDataset?: TransferExportDataset | null;
  importDataset?: TransferImportDataset | null;
}

interface TransferDrawerState {
  open: boolean;
  search: TransferSearch;
  highlightJobId: string | null;
  presetExportDataset: TransferExportDataset | null;
  presetImportDataset: TransferImportDataset | null;
  openDrawer: (options?: OpenTransferDrawerOptions) => void;
  updateSearch: (patch: Partial<TransferSearch>) => void;
  setHighlightJobId: (jobId: string | null) => void;
  closeDrawer: () => void;
  reset: () => void;
}

const INITIAL_STATE: Pick<
  TransferDrawerState,
  "open" | "search" | "highlightJobId" | "presetExportDataset" | "presetImportDataset"
> = {
  open: false,
  search: transferSearch.parse({}),
  highlightJobId: null,
  presetExportDataset: null,
  presetImportDataset: null,
};

/**
 * 任务中心抽屉的纯客户端 UI 状态（仅保存开关、当前页签与待高亮任务编号，不镜像服务端列表数据）。
 */
export const useTransferDrawer = create<TransferDrawerState>()((set) => ({
  ...INITIAL_STATE,
  openDrawer: (options) =>
    set((state) => ({
      open: true,
      search: {
        ...state.search,
        tab: options?.tab ?? "jobs",
        ...(options?.highlightJobId ? { status: undefined, page: 0 } : {}),
      },
      highlightJobId:
        options?.highlightJobId !== undefined ? options.highlightJobId : state.highlightJobId,
      presetExportDataset:
        options?.exportDataset !== undefined ? options.exportDataset : state.presetExportDataset,
      presetImportDataset:
        options?.importDataset !== undefined ? options.importDataset : state.presetImportDataset,
    })),
  updateSearch: (patch) => set((state) => ({ search: { ...state.search, ...patch } })),
  setHighlightJobId: (highlightJobId) => set({ highlightJobId }),
  closeDrawer: () => set({ open: false }),
  reset: () => set(INITIAL_STATE),
}));
