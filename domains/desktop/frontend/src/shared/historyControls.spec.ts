import { describe, expect, test } from "bun:test";
import type { HistoryState } from "./backend";
import { historyControls } from "./historyControls";

describe("historyControls", () => {
  test("disables everything on the first page with no history", () => {
    expect(historyControls(state({}))).toEqual({
      backEnabled: false,
      forwardEnabled: false,
      menuEnabled: false,
    });
  });

  test("enables back and the history menu once there is a page behind", () => {
    expect(historyControls(state({ canGoBack: true, hasHistory: true }))).toEqual({
      backEnabled: true,
      forwardEnabled: false,
      menuEnabled: true,
    });
  });

  test("enables forward after going back", () => {
    const controls = historyControls(state({ canGoForward: true, hasHistory: true }));
    expect(controls.forwardEnabled).toBe(true);
    expect(controls.backEnabled).toBe(false);
  });

  test("enables all three in the middle of the history", () => {
    const controls = historyControls(
      state({ canGoBack: true, canGoForward: true, hasHistory: true }),
    );
    expect(controls).toEqual({ backEnabled: true, forwardEnabled: true, menuEnabled: true });
  });
});

function state(overrides: Partial<HistoryState>): HistoryState {
  return { canGoBack: false, canGoForward: false, hasHistory: false, ...overrides };
}
