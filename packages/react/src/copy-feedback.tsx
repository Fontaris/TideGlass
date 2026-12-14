import { useRef, useState, type ReactElement } from "react";
import { copyController, copyLabels, type CopyState } from "@tideglass/core/copy";
import { useLayout } from "./internal/layout";
import { Button } from "./button";
export interface CopyFeedbackProps {
  text: string;
  label?: string;
  disabled?: boolean;
  write?: (text: string) => Promise<void>;
  onResult?: (copied: boolean) => void;
}
export function CopyFeedback(p: CopyFeedbackProps): ReactElement {
  const latest = useRef(p);
  const [phase, set] = useState<CopyState>("idle");
  const [controller] = useState(() =>
    copyController(
      () => latest.current,
      (state) => {
        set(state);
        if (state === "success" || state === "manual") latest.current.onResult?.(state === "success");
      },
    ),
  );
  useLayout(() => {
    latest.current = p;
  });
  useLayout(() => {
    set("idle");
    return controller.cancel;
  }, [controller, p.text, p.disabled]);
  return (
    <div className="tg-copy" data-state={phase}>
      <Button size="lg" disabled={p.disabled || !p.text} loading={phase === "pending"} onClick={controller.copy}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          {phase === "success" ? <path d="M4 12l5 5L20 6" /> : <path d="M8 8h12v13H8zM4 16V3h12" />}
        </svg>
        {phase === "idle" ? (p.label ?? copyLabels.idle) : copyLabels[phase]}
      </Button>
      <span role="status" className={phase === "manual" ? "tg-copy-help" : "tg-sr"}>
        {phase === "manual" ? "未能自动复制，请选中下方文字手动复制" : phase === "success" ? copyLabels.success : ""}
      </span>
      {phase === "manual" && (
        <textarea
          aria-label="手动复制内容"
          readOnly
          value={p.text}
          rows={2}
          onFocus={(e) => e.currentTarget.select()}
        />
      )}
    </div>
  );
}
