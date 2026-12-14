import { useRef, useEffect, useState, type ReactElement, type ReactNode } from "react";
import { attachOrder, reordered, attachLoad } from "@tideglass/core/lists";
import { attachRipple } from "@tideglass/core/ripple";
import { Glass } from "./glass";
import { Spinner } from "./spinner";
export interface ReorderItem {
  id: string;
  label: string;
}
export interface ReorderListProps {
  value: ReorderItem[];
  label?: string;
  onValueChange: (items: ReorderItem[]) => void;
}
export function ReorderList(p: ReorderListProps): ReactElement {
  const list = useRef<HTMLOListElement>(null);
  const move = (from: number, to: number) => p.onValueChange(reordered(p.value, from, to));
  const latest = useRef(move);
  useEffect(() => {
    latest.current = move;
  });
  useEffect(() => attachOrder(list.current!, (a, b) => latest.current(a, b)), []);
  return (
    <Glass className="tg-plaque tg-order">
      <ol ref={list} aria-label={p.label ?? "调整顺序"}>
        {p.value.map((item, i) => (
          <li key={item.id}>
            <span
              data-reorder=""
              role="slider"
              aria-label={item.label + " 排序"}
              aria-orientation="vertical"
              aria-valuemin={1}
              aria-valuemax={p.value.length}
              aria-valuenow={i + 1}
              tabIndex={0}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M4 7H20M4 12H20M4 17H20" />
              </svg>
            </span>
            <span>{item.label}</span>
            <button type="button" disabled={!i} aria-label={"上移 " + item.label} onClick={() => move(i, i - 1)}>
              ↑
            </button>
            <button
              type="button"
              disabled={i === p.value.length - 1}
              aria-label={"下移 " + item.label}
              onClick={() => move(i, i + 1)}
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
    </Glass>
  );
}
export interface LoadMoreProps {
  load: () => Promise<void> | void;
  pull?: boolean;
  done?: boolean;
  label?: string;
  children?: ReactNode;
}
export function LoadMore(p: LoadMoreProps): ReactElement {
  const view = useRef<HTMLDivElement>(null),
    api = useRef<ReturnType<typeof attachLoad> | null>(null),
    latest = useRef(p);
  const [phase, set] = useState<"idle" | "loading" | "error">("idle");
  useEffect(() => {
    latest.current = p;
  });
  useEffect(() => {
    api.current = attachLoad(view.current!, () => latest.current, set);
    return api.current.dispose;
  }, []);
  return (
    <Glass className="tg-plaque tg-more" data-pull={p.pull || undefined}>
      <div
        className="tg-pull-view"
        ref={view}
        tabIndex={0}
        role="region"
        aria-label={p.label ?? "更多内容"}
        aria-busy={phase === "loading"}
      >
        <div className="tg-more-items">{p.children}</div>
      </div>
      <button
        type="button"
        className="tg-more-action"
        disabled={p.done || phase === "loading"}
        onClick={() => api.current?.request()}
      >
        {phase === "loading" && <Spinner aria-hidden="true" />}
        <span aria-live="polite">
          {p.done
            ? "已全部加载"
            : phase === "error"
              ? "加载失败，点击重试"
              : phase === "loading"
                ? "正在加载"
                : p.pull
                  ? "下拉或点击加载更多"
                  : "加载更多"}
        </span>
      </button>
    </Glass>
  );
}
export interface RippleProps {
  label: string;
  children?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
}
export function Ripple(p: RippleProps): ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => attachRipple(canvas.current!), []);
  return (
    <button type="button" className="tg-ripple" aria-label={p.label} onClick={p.onClick} disabled={p.disabled}>
      <canvas ref={canvas} aria-hidden="true" />
      <span>{p.children ?? p.label}</span>
    </button>
  );
}
