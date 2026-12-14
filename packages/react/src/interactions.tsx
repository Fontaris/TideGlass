import { useRef, useEffect, useState, type ReactNode, type ReactElement } from "react";
import { attachHold, attachRefresh, noticeQueue, noticeTimer } from "@tideglass/core/interactions";
import { Glass } from "./glass";
import { Spinner } from "./spinner";
import { SymbolIcon } from "./internal/symbol-icon";

export interface LongPressProps {
  label: string;
  delay?: number;
  children?: ReactNode;
  onOpenChange?: (open: boolean) => void;
}
export function LongPress({ label, delay = 450, children, onOpenChange }: LongPressProps): ReactElement {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  function show(next: boolean) {
    if (next === open) return;
    setOpen(next);
    onOpenChange?.(next);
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
        delay,
        () => latest.current.show(true),
        () => latest.current.show(!latest.current.open),
      ),
    [delay],
  );
  return (
    <Glass
      className="tg-plaque tg-disclosure"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          show(false);
        }
      }}
    >
      <button ref={trigger} type="button" aria-expanded={open}>
        {label}
        <SymbolIcon name="arrow" />
      </button>
      <div className="tg-fold-track" aria-hidden={!open} inert={!open}>
        <div className="tg-fold-clip">
          <div className="tg-disclosed">{children}</div>
        </div>
      </div>
    </Glass>
  );
}

export interface PullToRefreshProps {
  refreshing?: boolean;
  onRefresh: () => void;
  children?: ReactNode;
  label?: string;
}
export function PullToRefresh({
  refreshing = false,
  onRefresh,
  children,
  label = "刷新列表",
}: PullToRefreshProps): ReactElement {
  const view = useRef<HTMLDivElement>(null);
  const state = useRef({ refreshing, onRefresh });
  useEffect(() => {
    state.current = { refreshing, onRefresh };
  });
  useEffect(
    () =>
      attachRefresh(
        view.current!,
        () => state.current.refreshing,
        () => state.current.onRefresh(),
      ),
    [],
  );
  return (
    <Glass className="tg-plaque tg-refresh" data-tg-waves="" aria-busy={refreshing}>
      <button type="button" onClick={onRefresh} disabled={refreshing}>
        {refreshing ? (
          <>
            <Glass className="tg-pull-drop tg-pull-busy">
              <Spinner aria-hidden="true" size="sm" />
            </Glass>
            正在刷新
          </>
        ) : (
          label
        )}
      </button>
      <div ref={view} className="tg-pull-view" tabIndex={0} role="region" aria-label={label}>
        <div className="tg-pull-content">
          <div className="tg-pull-cue" aria-hidden="true">
            <Glass className="tg-pull-drop">
              <SymbolIcon name="arrow" />
            </Glass>
            <span>松开刷新</span>
          </div>
          {children}
        </div>
      </div>
    </Glass>
  );
}

export interface ToastProps {
  messages: readonly string[];
  duration?: number;
  onDismiss: (message: string) => void;
}
export function Toast({ messages, duration = 3200, onDismiss }: ToastProps): ReactElement | null {
  const queue = noticeQueue(messages),
    current = queue[0];
  const node = useRef<HTMLDivElement>(null),
    dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });
  useEffect(() => {
    if (current) return noticeTimer(node.current!, duration, () => dismiss.current(current));
  }, [current, duration]);
  if (!current) return null;
  return (
    <Glass ref={node} className="tg-plaque tg-notice" key={current}>
      <span role="status" aria-atomic="true">
        {current}
      </span>
      {queue.length > 1 && <small>+{queue.length - 1}</small>}
      <button type="button" className="tg-action" aria-label="关闭通知" data-tg-dismiss="">
        <SymbolIcon name="close" />
      </button>
    </Glass>
  );
}
