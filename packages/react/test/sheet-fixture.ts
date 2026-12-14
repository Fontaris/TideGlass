import { act, cleanup, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => void vi.useFakeTimers());
afterEach(async () => {
  cleanup();
  await act(() => vi.advanceTimersByTimeAsync(2000));
  vi.useRealTimers();
});

export async function settle(): Promise<void> {
  await act(() => vi.advanceTimersByTimeAsync(2000));
}
export const dialog = (): HTMLDialogElement => document.querySelector<HTMLDialogElement>("dialog.lg-sheet")!;
export const panel = (): HTMLElement => document.querySelector<HTMLElement>(".lg-sheet-panel")!;

export async function drag(step: number, moves: number): Promise<void> {
  let y = 100;
  fireEvent.pointerDown(panel(), { pointerId: 1, isPrimary: true, button: 0, clientY: y });
  for (let i = 0; i < moves; i++) {
    await act(() => vi.advanceTimersByTimeAsync(16));
    fireEvent.pointerMove(window, { pointerId: 1, clientY: (y += step) });
  }
  fireEvent.pointerUp(window, { pointerId: 1, clientY: y });
}
