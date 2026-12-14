import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type RefAttributes,
} from "react";
import { createPortal } from "react-dom";

import { cx } from "@tideglass/core/cx";
import { quiet, unseen } from "@tideglass/core/lens";
import { attachContextMenu, bindContextHold, requestContextMenu } from "@tideglass/core/context-menu";
import type { MenuPhase as Phase } from "@tideglass/core/menu";
import type { Spring } from "@tideglass/motion/spring";
import { Rows, Surface, type MenuEntry } from "./internal/menu-rows";
import { kindOf, rehearsing } from "./internal/refraction";

export interface ContextMenuProps extends Omit<HTMLAttributes<HTMLDivElement>, "aria-label"> {
  items: MenuEntry[];
  "aria-label": string;
  disabled?: boolean;
  onOpenChange?: (open: boolean) => void;
}

export const ContextMenu: ForwardRefExoticComponent<ContextMenuProps & RefAttributes<HTMLDivElement>> = forwardRef<
  HTMLDivElement,
  ContextMenuProps
>(function ContextMenu(
  { items, "aria-label": label, disabled = false, onOpenChange, className, children, onContextMenu, ...props },
  ref,
) {
  const [phase, setPhase] = useState<Phase>("closed");
  const [run, setRun] = useState(0);
  const areaRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const surfaceRef = useRef<HTMLSpanElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const plateRef = useRef<HTMLSpanElement>(null);
  const springRef = useRef<Spring | null>(null);
  const point = useRef({ x: 0, y: 0, keys: false });
  const before = useRef<Element | null>(null);
  const held = useRef(-Infinity);
  const pressed = useRef<Element | null>(null);
  const latest = useRef({ items, onOpenChange });
  const mounted = phase !== "closed";
  const ahead = phase === "ahead";
  useImperativeHandle(ref, () => areaRef.current!, []);

  useEffect(() => {
    latest.current = { items, onOpenChange };
  });

  const openAt = (x: number, y: number, keys = false) => {
    point.current = { x, y, keys };
    const had = !keys && pressed.current?.isConnected ? pressed.current : document.activeElement;
    if (phaseNow.current !== "open") before.current = had;
    pressed.current = null;
    setRun((now) => now + 1);
    setPhase("open");
  };

  const open = phase === "open";
  const told = useRef(open);
  useEffect(() => {
    if (told.current === open) return;
    told.current = open;
    latest.current.onOpenChange?.(open);
  }, [open]);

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
          if (quiet() || phaseNow.current !== "closed" || unseen(areaRef.current!)) return done();
          drawn.current = done;
          setPhase("ahead");
        },
        () => setPhase((now) => (now === "ahead" ? "closed" : now)),
        () => `context-menu|${latest.current.items.length}|${kindOf(areaRef.current!)}`,
        areaRef.current,
      ),
    [],
  );

  useEffect(() => {
    const area = areaRef.current!;
    if (disabled) return;
    return bindContextHold(area, () => cardRef.current, held, pressed, openAt);
  }, [disabled]);

  const asked = (event: ReactMouseEvent<HTMLDivElement>) => {
    onContextMenu?.(event);
    if (disabled || event.defaultPrevented) return;
    requestContextMenu(event.nativeEvent, areaRef.current!, cardRef.current, held.current, openAt);
  };

  useEffect(() => {
    if (!mounted) return;
    return attachContextMenu({
      anchor: areaRef.current!,
      card: cardRef.current!,
      surface: surfaceRef.current!,
      content: contentRef.current!,
      plate: plateRef.current!,
      point: point.current,
      before: before.current,
      ahead,
      springRef,
      setPhase,
      itemAt: (index) => latest.current.items[index],
    });
  }, [mounted, ahead, run]);

  useEffect(() => {
    if (phase === "leaving") springRef.current?.set(0);
  }, [phase]);

  return (
    <div {...props} ref={areaRef} className={cx("lg-context-menu", className)} onContextMenu={asked}>
      {children}
      {mounted &&
        createPortal(
          <div
            key={run}
            ref={cardRef}
            role="menu"
            tabIndex={-1}
            aria-label={label}
            aria-hidden={ahead || undefined}
            className="lg-menu-card lg-context-menu-card"
            data-phase={phase}
            data-lg-extent=""
            style={ahead ? undefined : { left: point.current.x, top: point.current.y }}
            data-theme={areaRef.current?.closest("[data-theme]")?.getAttribute("data-theme") ?? undefined}
          >
            <Surface at={surfaceRef} />
            <div ref={contentRef} role="none" className="lg-menu-content">
              <Rows items={items} plate={plateRef} />
            </div>
          </div>,
          areaRef.current?.closest("dialog") ?? document.body,
        )}
    </div>
  );
});
