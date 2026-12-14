import {
  forwardRef,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type ReactNode,
  type RefAttributes,
  type RefObject,
} from "react";

import { cx } from "@tideglass/core/cx";
import { AHEAD, hide, lock } from "@tideglass/core/modal";
import { useAhead } from "./internal/modal";
import { useRefraction } from "./internal/refraction";
import { createSpring } from "@tideglass/motion/spring";
import { dialogOpen } from "@tideglass/motion/tide";

export interface DialogProps extends Omit<HTMLAttributes<HTMLDialogElement>, "title"> {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  dismissible?: boolean;
  children?: ReactNode;
}

export interface Latest {
  open: boolean;
  dismissible: boolean;
  ask(open: boolean): void;
  left(): void;
  drawn(): void;
}

export function Card({
  dialog,
  latest,
  ahead,
  open,
  className,
  children,
}: {
  dialog: RefObject<HTMLDialogElement | null>;
  latest: RefObject<Latest>;
  ahead: boolean;
  open: boolean;
  className?: string;
  children: ReactNode;
}): ReactNode {
  const cardRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const shown = useRef<((open: boolean) => void) | null>(null);
  useLayoutEffect(() => {
    const root = cardRef.current!.closest("dialog")!;
    if (!ahead && !root.open)
      root.toggleAttribute("data-over", root.ownerDocument.querySelector("dialog.lg-dialog[open]") != null);
  }, []);
  useRefraction(cardRef);

  useEffect(() => {
    const root = dialog.current!;
    const card = cardRef.current!;
    const scrim = scrimRef.current!;
    if (!ahead && !root.open) root.showModal();
    let leaving = false;
    let gone = false;

    const spring = createSpring(0, ...dialogOpen, (value) => {
      const t = Math.min(1, Math.max(0, value));
      card.style.opacity = String(Math.min(1, t / 0.6));
      card.style.transform = value === 1 ? "" : `scale(${0.88 + 0.12 * value})`;
      scrim.style.opacity = String(t);
      if (leaving && value < 0.02 && !gone) {
        gone = true;
        if (root.open) root.close();
        latest.current.left();
      }
    });

    if (ahead) {
      const show = hide(root);
      let step = 0;
      let frame = requestAnimationFrame(function next() {
        if (step === AHEAD) return latest.current.drawn();
        spring.set(++step / AHEAD, true);
        frame = requestAnimationFrame(next);
      });
      return () => {
        cancelAnimationFrame(frame);
        spring.stop();
        show();
      };
    }

    const release = lock();
    shown.current = (now) => {
      leaving = !now;
      if (leaving) spring.tune(900, 60);
      else spring.tune(...dialogOpen);
      spring.set(now ? 1 : 0);
    };
    spring.paint();
    shown.current(latest.current.open);

    const cancel = (event: Event) => {
      event.preventDefault();
      if (latest.current.dismissible && latest.current.open) latest.current.ask(false);
    };
    const shut = () => {
      if (gone || root.open) return;
      gone = true;
      if (latest.current.open) latest.current.ask(false);
      latest.current.left();
    };
    const outside = () => latest.current.dismissible && latest.current.open && latest.current.ask(false);
    root.addEventListener("cancel", cancel);
    root.addEventListener("close", shut);
    scrim.addEventListener("click", outside);

    return () => {
      shown.current = null;
      gone = true;
      spring.stop();
      root.removeEventListener("cancel", cancel);
      root.removeEventListener("close", shut);
      scrim.removeEventListener("click", outside);
      release();
      if (root.open) root.close();
    };
  }, [dialog, latest, ahead]);

  useEffect(() => shown.current?.(open), [open]);

  return (
    <>
      <div ref={scrimRef} className="lg-dialog-scrim" />
      <div ref={cardRef} className={cx("lg-glass lg-dialog-card", className)}>
        {children}
      </div>
    </>
  );
}

export const Dialog: ForwardRefExoticComponent<DialogProps & RefAttributes<HTMLDialogElement>> = forwardRef<
  HTMLDialogElement,
  DialogProps
>(function Dialog(
  {
    open: controlled,
    defaultOpen = false,
    onOpenChange,
    title,
    description,
    actions,
    dismissible = true,
    children,
    className,
    ...props
  },
  forwardedRef,
) {
  const ref = useRef<HTMLDialogElement>(null);
  useImperativeHandle(forwardedRef, () => ref.current!);
  const id = useId();
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  const [shown, setShown] = useState(open);
  if (open && !shown) setShown(true);
  const [ahead, drawn] = useAhead(ref, shown, "dialog");

  const latest = useRef<Latest>(null!);
  latest.current = {
    open,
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
      role={dismissible ? undefined : "alertdialog"}
      aria-labelledby={title == null ? undefined : `${id}-title`}
      aria-describedby={description == null ? undefined : `${id}-description`}
      className={cx("lg-dialog", className)}
      {...props}
    >
      {ahead && <Card key="ahead" dialog={ref} latest={latest} ahead open={false} children={null} />}
      {shown && (
        <Card key="shown" dialog={ref} latest={latest} ahead={false} open={open}>
          {title != null && (
            <h2 id={`${id}-title`} className="lg-dialog-title">
              {title}
            </h2>
          )}
          {description != null && (
            <p id={`${id}-description`} className="lg-dialog-description">
              {description}
            </p>
          )}
          {children}
          {actions != null && <div className="lg-dialog-actions">{actions}</div>}
        </Card>
      )}
    </dialog>
  );
});
