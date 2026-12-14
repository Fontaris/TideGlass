import { useRef, useState, type ReactElement } from "react";
import type { DismissReason } from "@tideglass/core/contracts";
import { noticeTimer } from "@tideglass/core/interactions";
import { useLayout } from "./internal/layout";
import { SymbolIcon } from "./internal/symbol-icon";
import { Glass } from "./glass";

export interface UndoNoticeProps {
  message: string;
  undoLabel?: string;
  duration?: number;
  onUndo: () => void;
  onDismiss?: (reason: DismissReason) => void;
}

function Notice({ message, undoLabel, duration = 0, onUndo, onDismiss }: UndoNoticeProps) {
  const host = useRef<HTMLDivElement>(null);
  const [done, hide] = useState(false);
  const closed = useRef(false);
  const handlers = useRef({ onUndo, onDismiss });
  useLayout(() => {
    handlers.current = { onUndo, onDismiss };
  });
  function finish(reason: DismissReason | "undo") {
    if (closed.current) return;
    closed.current = true;
    hide(true);
    if (reason === "undo") handlers.current.onUndo();
    else handlers.current.onDismiss?.(reason);
  }
  useLayout(() => {
    if (!done && Number.isFinite(duration)) return noticeTimer(host.current!, duration, () => finish("timeout"));
  }, [done, duration]);
  if (done) return null;
  return (
    <Glass
      ref={host}
      className="tg-plaque tg-undo"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          finish("close");
        }
      }}
    >
      <span role="status" aria-atomic="true">
        {message}
      </span>
      <button type="button" className="tg-undo-action" onClick={() => finish("undo")}>
        {undoLabel ?? "撤销"}
      </button>
      <button type="button" aria-label="关闭提示" onClick={() => finish("close")}>
        <SymbolIcon name="close" />
      </button>
    </Glass>
  );
}

export function UndoNotice(p: UndoNoticeProps): ReactElement {
  return <Notice {...p} key={p.message} />;
}
