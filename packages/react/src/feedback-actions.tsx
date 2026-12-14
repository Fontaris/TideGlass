import { useRef, useState, useId, type ReactElement } from "react";
import type { DownloadAction, DownloadState, ReactionSymbol } from "@tideglass/core/contracts";
import { attachConfirmation, type HoldState } from "@tideglass/core/confirm";
import { reactionArt, holdText, downloadStep } from "@tideglass/core/feedback-actions";
import { PressSurface } from "./gestures";
import { DropletBurst } from "./communication";
import { useLayout } from "./internal/layout";
import { useControllable } from "./internal/controllable";

export interface ReactionButtonProps {
  value?: boolean;
  defaultValue?: boolean;
  symbol?: ReactionSymbol;
  label?: string;
  count?: number;
  disabled?: boolean;
  onValueChange?: (selected: boolean) => void;
}
export function ReactionButton(p: ReactionButtonProps): ReactElement {
  const [selected, set] = useControllable(p.value, p.defaultValue ?? false, p.onValueChange);
  const [attempt, fire] = useState(0);
  const art = reactionArt[p.symbol ?? "heart"];
  return (
    <span className="tg-reaction">
      <PressSurface
        aria-label={p.label ?? art.name}
        aria-pressed={selected}
        disabled={p.disabled}
        onClick={() => {
          if (!selected) fire((n) => n + 1);
          set(!selected);
        }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d={art.path} />
        </svg>
        {p.count != null && <span>{p.count}</span>}
      </PressSurface>
      {selected && attempt > 0 && <DropletBurst trigger={attempt} />}
    </span>
  );
}

export interface HoldToConfirmProps {
  label?: string;
  confirmedLabel?: string;
  duration?: number;
  disabled?: boolean;
  onConfirm: () => void;
}
export function HoldToConfirm({
  label,
  confirmedLabel,
  duration = 900,
  disabled,
  onConfirm,
}: HoldToConfirmProps): ReactElement {
  const button = useRef<HTMLButtonElement>(null),
    latest = useRef(onConfirm),
    help = useId();
  const [phase, report] = useState<HoldState>("idle");
  useLayout(() => {
    latest.current = onConfirm;
  });
  useLayout(() => {
    report("idle");
    if (!disabled) return attachConfirmation(button.current!, duration, report, () => latest.current());
  }, [duration, disabled]);
  return (
    <PressSurface
      className="tg-confirm"
      ref={button}
      disabled={disabled}
      data-phase={phase}
      aria-labelledby={help + "-title"}
      aria-describedby={help}
    >
      <span className="tg-charge" aria-hidden="true" />
      <svg aria-hidden="true" viewBox="0 0 32 32">
        <circle cx="16" cy="16" r="13" pathLength={1} />
        <circle cx="16" cy="16" r="13" pathLength={1} />
        <path d="m10 16 4 4 8-9" pathLength={1} />
      </svg>
      <span id={help + "-title"} aria-live="polite">
        {holdText(phase, label, confirmedLabel)}
      </span>
      <span className="tg-sr" id={help}>
        按住按钮或空格键，提前松开可取消。使用辅助操作时连续激活两次。
      </span>
    </PressSurface>
  );
}

export interface DownloadButtonProps {
  state: DownloadState;
  value?: number;
  label?: string;
  disabled?: boolean;
  onAction: (action: DownloadAction) => void;
}
export function DownloadButton({ state, value, label, disabled, onAction }: DownloadButtonProps): ReactElement {
  const step = downloadStep(state, value);
  const n = step.progress;
  return (
    <PressSurface
      className="tg-download"
      data-state={state}
      disabled={disabled || !step.action}
      aria-label={[step.label, label, n == null ? null : Math.floor(n) + "%"].filter(Boolean).join(" ")}
      onClick={() => {
        if (step.action) onAction(step.action);
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 32 32">
        {step.meter && (
          <>
            <circle cx="16" cy="16" r="14" />
            <circle cx="16" cy="16" r="14" pathLength={1} strokeDasharray={n == null ? ".28 .72" : n / 100 + " 1"} />
          </>
        )}
        <path key={state} pathLength={1} transform="translate(4 4)" d={step.path} />
      </svg>
    </PressSurface>
  );
}
