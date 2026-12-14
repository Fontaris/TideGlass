import { type ReactNode, type RefObject, useEffect } from "react";
import { attachScrollEdges } from "@tideglass/core/scroll-edges";
import { Glass } from "../glass";

export function ScrollEdges({
  view,
  bar = false,
  foot = false,
}: {
  view: RefObject<HTMLElement | null>;
  bar?: boolean;
  foot?: boolean;
}): ReactNode {
  useEffect(() => attachScrollEdges(view.current, foot), [view, bar, foot]);

  return (
    <>
      <div className="lg-scroll-edge" data-bar={bar ? "" : undefined} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      {foot ? (
        <div className="lg-scroll-edge" data-foot="" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
      ) : null}
      <div className="lg-scroller" aria-hidden="true" tabIndex={-1}>
        <i />
        <div className="tg-scroll-lane">
          <Glass className="tg-scroll-nub" />
        </div>
      </div>
    </>
  );
}
