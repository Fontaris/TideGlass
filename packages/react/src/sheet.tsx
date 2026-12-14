import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
  type RefObject,
} from "react";

import { Button } from "./button";
import { cx } from "@tideglass/core/cx";
import { useAhead } from "./internal/modal";
import { useRefraction } from "./internal/refraction";
import { ScrollEdges } from "./internal/scroll";
import { attachSheet, type SheetController, type SheetState } from "@tideglass/core/sheet";

export type SheetSnapPoint = number | string;

export interface SheetProps extends Omit<HTMLAttributes<HTMLDialogElement>, "title"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  snapPoints?: SheetSnapPoint[];
  activeSnapPoint?: SheetSnapPoint | null;
  setActiveSnapPoint?: (snapPoint: SheetSnapPoint | null) => void;
  dismissible?: boolean;
  fadeFromIndex?: number;
  handle?: boolean;
  title?: ReactNode;
  closeButton?: boolean;
  action?: ReactNode;
  fullWidth?: boolean;
  children?: ReactNode;
}

function Panel({
  dialog,
  latest,
  ahead,
  open,
  active,
  points,
  handle,
  fullWidth,
  title,
  titleId,
  closeButton,
  action,
  children,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  latest: RefObject<SheetState>;
  ahead: boolean;
  open: boolean;
  active: SheetSnapPoint | null | undefined;
  points: string;
  handle: boolean;
  fullWidth: boolean;
  title: ReactNode;
  titleId: string;
  closeButton: boolean;
  action: ReactNode;
  children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const sheet = useRef<SheetController | null>(null);
  useRefraction(panelRef, false, false);

  useEffect(
    () => attachSheet(dialog.current!, panelRef.current!, scrimRef.current!, latest, sheet, ahead),
    [dialog, latest, ahead],
  );
  useEffect(() => sheet.current?.settle(), [open, active, points]);
  const resizes = !ahead && points.includes(",");

  return (
    <>
      <div ref={scrimRef} className="lg-sheet-scrim" />
      <div ref={panelRef} className="lg-glass lg-sheet-panel" data-full-width={fullWidth ? "" : undefined}>
        {handle && !resizes && <div className="lg-sheet-handle" aria-hidden="true" />}
        <div className="lg-scroll lg-sheet-scroll">
          <div ref={bodyRef} className="lg-sheet-body">
            {children}
          </div>
          {!ahead && <ScrollEdges view={bodyRef} bar={title != null || closeButton || action != null} />}
        </div>
        {}
        {handle && resizes && (
          <button type="button" className="lg-sheet-handle" aria-label="Resize" onClick={() => sheet.current?.next()} />
        )}
        {!ahead && (title != null || closeButton || action != null) && (
          <div className="lg-sheet-bar">
            {title != null && (
              <h2 id={titleId} className="lg-sheet-title">
                {title}
              </h2>
            )}
            {closeButton && (
              <Button
                className="lg-sheet-close"
                data-side={action != null ? "near" : "far"}
                aria-label="Close"
                icon={
                  <svg
                    viewBox="0 0 16 16"
                    width="16"
                    height="16"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
                  </svg>
                }
                onClick={() => latest.current.open && latest.current.ask(false)}
              />
            )}
            {action != null && <div className="lg-sheet-action">{action}</div>}
          </div>
        )}
      </div>
    </>
  );
}

export const Sheet: ForwardRefExoticComponent<SheetProps & RefAttributes<HTMLDialogElement>> = forwardRef<
  HTMLDialogElement,
  SheetProps
>(function Sheet(
  {
    open: controlled,
    defaultOpen = false,
    onOpenChange,
    snapPoints,
    activeSnapPoint,
    setActiveSnapPoint,
    dismissible = true,
    fadeFromIndex,
    handle = true,
    fullWidth = false,
    title,
    closeButton = false,
    action,
    children,
    className,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLDialogElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  const [ahead, drawn] = useAhead(ref, shown, "sheet");
  const titleId = useId();

  const latest = useRef<SheetState>(null!);
  latest.current = {
    open,
    snapPoints,
    activeSnapPoint,
    fadeFromIndex,
    setActiveSnapPoint,
    dismissible,
    ask(next) {
      if (controlled === undefined) setOwn(next);
      onOpenChange?.(next);
    },
    left: () => setShown(false),
    drawn,
  };

  return (
    <dialog
      ref={ref}
      className={cx("lg-sheet", className)}
      aria-labelledby={title != null && shown && props["aria-label"] === undefined ? titleId : undefined}
      {...props}
    >
      {(shown || ahead) && (
        <Panel
          key={shown ? "shown" : "ahead"}
          dialog={ref}
          latest={latest}
          ahead={!shown}
          open={open}
          active={activeSnapPoint}
          points={snapPoints?.join() ?? ""}
          handle={handle}
          fullWidth={fullWidth}
          title={shown ? title : null}
          titleId={titleId}
          closeButton={closeButton}
          action={shown ? action : null}
        >
          {shown && children}
        </Panel>
      )}
    </dialog>
  );
});
