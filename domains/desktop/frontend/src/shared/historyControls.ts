import type { HistoryState } from "./backend";

export interface HistoryControls {
  backEnabled: boolean;
  forwardEnabled: boolean;
  menuEnabled: boolean;
}

export function historyControls(state: HistoryState): HistoryControls {
  return {
    backEnabled: state.canGoBack,
    forwardEnabled: state.canGoForward,
    menuEnabled: state.hasHistory,
  };
}
