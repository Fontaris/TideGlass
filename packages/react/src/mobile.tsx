import { useRef, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { attachSwipe } from "@tideglass/core/mobile";
import { attachHold } from "@tideglass/core/interactions";
import { Glass } from "./glass";
import { Sheet } from "./sheet";
export interface SheetAction {
  label: string;
  disabled?: boolean;
  destructive?: boolean;
  onSelect: () => void;
}
export interface DynamicIslandProps {
  label: string;
  status?: string;
  artwork?: string;
  children?: ReactNode;
  onOpenChange?: (open: boolean) => void;
}
export function DynamicIsland(p: DynamicIslandProps): ReactElement {
  const [open, setOpen] = useState(false),
    trigger = useRef<HTMLButtonElement>(null);
  function show(next: boolean) {
    if (next === open) return;
    setOpen(next);
    p.onOpenChange?.(next);
    if (!next) trigger.current?.focus();
  }
  const latest = useRef({ show, open });
  useEffect(() => {
    latest.current = { show, open };
  });
  useEffect(
    () =>
      attachHold(
        trigger.current!,
        450,
        () => latest.current.show(true),
        () => latest.current.show(!latest.current.open),
      ),
    [],
  );
  return (
    <div
      className="tg-island-wrap"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          show(false);
        }
      }}
    >
      <Glass className="tg-plaque tg-island" data-open={String(open)}>
        <button type="button" ref={trigger} aria-expanded={open}>
          {p.artwork ? (
            <img src={p.artwork} alt="" />
          ) : (
            <span className="tg-pulse" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
              <i />
            </span>
          )}
          <strong>{p.label}</strong>
          <span>{p.status}</span>
        </button>
        <div className="tg-island-body" aria-hidden={!open}>
          <div>{p.children}</div>
        </div>
      </Glass>
    </div>
  );
}
export interface SwipeActionsProps {
  children?: ReactNode;
  deleteLabel?: string;
  onDelete: () => void;
}
export function SwipeActions(p: SwipeActionsProps): ReactElement {
  const [open, setOpen] = useState(false),
    row = useRef<HTMLDivElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => attachSwipe(row.current!, setOpen), []);
  return (
    <div
      ref={row}
      className="tg-swipe"
      data-open={String(open)}
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.stopPropagation();
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <Glass className="tg-plaque tg-swipe-front">
        <div>{p.children}</div>
        <button
          ref={trigger}
          className="tg-action"
          type="button"
          aria-expanded={open}
          aria-label={open ? "收起操作" : "更多操作"}
          onClick={() => setOpen(!open)}
        >
          {open ? "×" : "•••"}
        </button>
      </Glass>
      <button
        className="tg-remove"
        type="button"
        aria-hidden={!open}
        disabled={!open}
        onClick={() => {
          setOpen(false);
          p.onDelete();
        }}
      >
        {p.deleteLabel ?? "删除"}
      </button>
    </div>
  );
}
export interface ActionSheetProps {
  title: string;
  message?: string;
  cancelLabel?: string;
  actions: SheetAction[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
export function ActionSheet(p: ActionSheetProps): ReactElement {
  const setOpen = p.onOpenChange;
  return (
    <Sheet title={p.title} handle open={p.open} onOpenChange={setOpen}>
      <div className="tg-action-list">
        {p.message && <p>{p.message}</p>}
        {p.actions.map((action, i) => (
          <button
            type="button"
            key={i}
            data-destructive={action.destructive || undefined}
            disabled={action.disabled}
            onClick={() => {
              setOpen(false);
              action.onSelect();
            }}
          >
            {action.label}
          </button>
        ))}
        <button
          ref={(el) => {
            if (el) el.autofocus = true;
          }}
          type="button"
          onClick={() => setOpen(false)}
        >
          {p.cancelLabel ?? "取消"}
        </button>
      </div>
    </Sheet>
  );
}
