import { expect, test } from "vitest";

import { render } from "@testing-library/react";
import { LazyReveal, Skeleton } from "../src";

test("inserts its stylesheet once, first in the head", () => {
  const styles = document.querySelectorAll("style#tideglass-styles");
  expect(styles).toHaveLength(1);
  expect(document.head.firstElementChild).toBe(styles[0]);
  expect(styles[0]!.textContent).toContain(".lg-button");
});

test("skeleton strokes do not resize, paint or animate the optical layer", () => {
  const { container } = render(
    <>
      <Skeleton />
      <LazyReveal ready={false} lazy={false} />
    </>,
  );
  const shells = container.querySelectorAll(".tg-placeholder,.tg-skeleton");
  expect(shells).toHaveLength(2);
  for (const host of shells) {
    const surface = document.createElement("i");
    surface.className = "lg-drawn";
    host.prepend(surface);
    const style = getComputedStyle(surface);
    expect(style.backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(style.width).not.toBe("47px");
    expect(style.height).not.toMatch(/^(11|47|10)px$/);
    expect(style.animationName).not.toContain("tg-pulse");
    expect(host.querySelectorAll("i:not(.lg-drawn)").length).toBeGreaterThan(1);
    surface.remove();
  }
});
