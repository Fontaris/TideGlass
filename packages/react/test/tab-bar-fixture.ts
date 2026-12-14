import { afterEach, vi } from "vitest";

afterEach(() => vi.restoreAllMocks());

export const items: { value: string; label: string }[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];
