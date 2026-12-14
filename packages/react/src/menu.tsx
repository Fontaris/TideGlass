import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
} from "react";

import { Button } from "./button";
import { cx } from "@tideglass/core/cx";
import { quiet, unseen } from "@tideglass/core/lens";
import { attachDropdown } from "@tideglass/core/dropdown";
import type { MenuPhase as Phase } from "@tideglass/core/menu";
import type { Spring } from "@tideglass/motion/spring";
import { Rows, Surface, type MenuEntry, type MenuItem } from "./internal/menu-rows";
import { kindOf, rehearsing } from "./internal/refraction";

export type { MenuEntry, MenuItem };

export interface MenuProps extends Omit<HTMLAttributes<HTMLDivElement>, "children"> {
  items: MenuEntry[];
  "aria-label": string;
  icon?: ReactNode;
  align?: "start" | "end";
}

const ellipsis = (
  <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden>
    <circle cx="3" cy="8" r="1.4" />
    <circle cx="8" cy="8" r="1.4" />
    <circle cx="13" cy="8" r="1.4" />
  </svg>
);

export const Menu: ForwardRefExoticComponent<MenuProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  MenuProps
>(function Menu({ items, "aria-label": label, icon = ellipsis, align = "end", className, ...props }, ref) {
  const [phase, setPhase] = useState<Phase>("closed");
  const triggerRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const glyphRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLSpanElement>(null);
  const morphRef = useRef<Spring | null>(null);
  const latest = useRef(items);
  const mounted = phase !== "closed";
  const ahead = phase === "ahead";

  useEffect(() => {
    latest.current = items;
  });

  const drawn = useRef<((drew?: boolean) => void) | null>(null);
  const phaseNow = useRef(phase);
  useEffect(() => {
    phaseNow.current = phase;
    if (ahead) return;
    drawn.current?.(true);
    drawn.current = null;
  });
  useEffect(
    () =>
      rehearsing(
        (done) => {
          if (quiet() || phaseNow.current !== "closed" || unseen(triggerRef.current!)) return done();
          drawn.current = done;
          setPhase("ahead");
        },
        () => setPhase((now) => (now === "ahead" ? "closed" : now)),
        () => `menu|${latest.current.length}|${kindOf(triggerRef.current!)}`,
        triggerRef.current,
      ),
    [],
  );

  useEffect(() => {
    if (phase === "open") morphRef.current?.set(1);
    if (phase === "leaving") morphRef.current?.set(0);
  }, [phase]);

  useEffect(() => {
    if (!mounted) return;
    return attachDropdown({
      trigger: triggerRef.current!,
      card: cardRef.current!,
      surface: surfaceRef.current!,
      glyph: glyphRef.current!,
      content: contentRef.current!,
      plate: plateRef.current!,
      ahead,
      springRef: morphRef,
      setPhase,
      itemAt: (index) => latest.current[index],
    });
  }, [mounted, ahead]);

  const open = phase === "open";

  return (
    <div ref={ref} className={cx("lg-menu", className)} {...props}>
      <Button
        ref={triggerRef}
        icon={icon}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setPhase(open ? "leaving" : "open")}
      />
      {mounted ? (
        <div
          ref={cardRef}
          role="menu"
          aria-label={label}
          aria-hidden={ahead || undefined}
          className="lg-menu-card"
          data-phase={phase}
          data-lg-extent=""
          data-align={align}
        >
          <Surface at={surfaceRef} />
          <span ref={glyphRef} className="lg-menu-glyph" aria-hidden>
            {icon}
          </span>
          <div ref={contentRef} role="none" className="lg-menu-content">
            <Rows items={items} plate={plateRef} />
          </div>
        </div>
      ) : null}
    </div>
  );
});
