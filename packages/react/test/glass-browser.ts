import { vi } from "vitest";

export const SAFARI = "Mozilla/5.0 (Macintosh) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15";
export const CHROME = "Mozilla/5.0 (Macintosh) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
export const browse = (userAgent: string): void =>
  void vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);

export const filterOf = (element: HTMLElement): HTMLElement | null => {
  const id = /url\("#([^"]+)"\)/.exec(element.style.filter)?.[1];
  return id ? document.getElementById(id) : null;
};
