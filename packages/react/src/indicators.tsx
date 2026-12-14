import { type ReactElement } from "react";
import { Glass } from "./glass";
import { percent } from "@tideglass/motion/feedback";
import { skeletonRows, emptyLabels } from "@tideglass/motion/widgets";
import { SymbolIcon } from "./internal/symbol-icon";

export interface ProgressRingProps {
  value?: number;
  label?: string;
}

export function ProgressRing(p: ProgressRingProps): ReactElement {
  const n = p.value == null ? undefined : percent(p.value);
  return (
    <Glass
      className="tg-plaque tg-ring"
      role="progressbar"
      aria-label={p.label ?? "进度"}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={n}
      data-busy={n === undefined ? "true" : undefined}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle cx="50" cy="50" r="43" />
        <circle
          cx="50"
          cy="50"
          r="43"
          pathLength="100"
          strokeDasharray="100"
          strokeDashoffset={100 - (n ?? 27)}
          opacity={n === 0 ? 0 : 1}
        />
      </svg>
      <strong aria-hidden="true">{n === undefined ? "…" : Math.round(n) + "%"}</strong>
    </Glass>
  );
}

export interface SkeletonProps {
  lines?: number;
  avatar?: boolean;
  label?: string;
}

export function Skeleton(p: SkeletonProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-placeholder" role="status">
      <span className="tg-sr">{p.label ?? "正在加载"}</span>
      {p.avatar && <i />}
      <div>
        {skeletonRows(p.lines ?? 3).map((row) => (
          <i key={row} />
        ))}
      </div>
    </Glass>
  );
}

export interface EmptyStateProps {
  kind?: "empty" | "search" | "error";
  title?: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState(p: EmptyStateProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-empty">
      <SymbolIcon name={p.kind ?? "empty"} />
      <strong role="status">{p.title ?? emptyLabels[p.kind ?? "empty"]}</strong>
      {p.description && <span>{p.description}</span>}
      {p.actionLabel && (
        <button type="button" className="tg-inline-action" onClick={() => p.onAction?.()}>
          {p.actionLabel}
        </button>
      )}
    </Glass>
  );
}
