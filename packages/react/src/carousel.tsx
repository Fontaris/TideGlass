import { useRef, type ReactElement, type ReactNode, type CSSProperties } from "react";
import { attachCarousel, slides } from "@tideglass/core/carousel";
import { useControllable } from "./internal/controllable";
import { useLayout } from "./internal/layout";
import { PageControl } from "./content";

export interface CarouselProps {
  count: number;
  value?: number;
  defaultValue?: number;
  label?: string;
  onValueChange?: (page: number) => void;
  children: (page: number) => ReactNode;
}

export function Carousel(p: CarouselProps): ReactElement {
  const [value, set] = useControllable(p.value, p.defaultValue ?? 1, p.onValueChange);
  const { page, count, pages } = slides(p.count, value);
  const view = useRef<HTMLDivElement>(null);
  const latest = useRef({ page, count, set });
  useLayout(() => {
    latest.current = { page, count, set };
  });
  useLayout(() => attachCarousel(view.current!, () => latest.current), []);
  return (
    <div className="tg-carousel" role="region" aria-label={p.label ?? "分页浏览"} aria-roledescription="轮播">
      <div
        className="tg-carousel-view"
        ref={view}
        tabIndex={count > 1 ? 0 : undefined}
        role="group"
        aria-label={count ? "第 " + page + " 页，共 " + count + " 页" : "暂无内容"}
      >
        {pages.map((i) => (
          <div
            className="tg-carousel-page"
            key={i}
            style={{ "--tg-slot": i - page } as CSSProperties}
            aria-hidden={i !== page || undefined}
            ref={(el) => {
              if (el) el.inert = i !== page;
            }}
          >
            {p.children(i)}
          </div>
        ))}
      </div>
      {count > 1 && <PageControl value={page} count={count} onValueChange={set} label="选择页面" />}
      <span role="status" aria-atomic="true" className="tg-sr">
        {count ? page + " / " + count : ""}
      </span>
    </div>
  );
}
