import { useRef, useState, type ReactElement } from "react";
import { useLayout } from "./internal/layout";
import { useControllable } from "./internal/controllable";
import { monthGrid, weekdays, focusDay, pages } from "@tideglass/core/fields";
import { localDate } from "@tideglass/core/picker";
import { Glass } from "./glass";
export interface CalendarProps {
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  onValueChange?: (date: string) => void;
}
export function Calendar(p: CalendarProps): ReactElement {
  const [raw, set] = useControllable(p.value, p.defaultValue ?? localDate(), p.onValueChange);
  const [view, update] = useState({ source: raw, date: raw });
  const g = monthGrid(raw, view.source === raw ? view.date : raw, p.min, p.max);
  const grid = useRef<HTMLDivElement>(null),
    pending = useRef(false);
  function browse(date: string, focus = false) {
    pending.current = focus;
    update({ source: raw, date });
  }
  function choose(date: string) {
    browse(date);
    if (date !== g.selected) set(date);
  }
  useLayout(() => {
    if (pending.current) {
      pending.current = false;
      focusDay(grid.current!, g.focus);
    }
  }, [view, g.focus]);
  return (
    <Glass className="tg-plaque tg-calendar">
      <div className="tg-month">
        <button type="button" aria-label="上个月" disabled={g.prev === g.focus} onClick={() => browse(g.prev)}>
          ‹
        </button>
        <strong aria-live="polite">{g.title}</strong>
        <button type="button" aria-label="下个月" disabled={g.next === g.focus} onClick={() => browse(g.next)}>
          ›
        </button>
      </div>
      <div className="tg-month-days" ref={grid} role="group" aria-label={g.title}>
        {weekdays.map((w) => (
          <small key={w}>{w}</small>
        ))}
        {g.cells.map((d, i) =>
          d ? (
            <button
              type="button"
              key={d.iso}
              data-day={d.iso}
              disabled={d.disabled}
              aria-label={d.iso}
              aria-pressed={d.iso === g.selected}
              aria-current={d.iso === g.today ? "date" : undefined}
              tabIndex={d.iso === g.focus ? 0 : -1}
              onKeyDown={(e) => {
                const next = g.navigate(e.key);
                if (next) {
                  e.preventDefault();
                  browse(next, true);
                }
              }}
              onClick={() => choose(d.iso)}
            >
              {d.n}
            </button>
          ) : (
            <span key={i} />
          ),
        )}
      </div>
      <button className="tg-today" type="button" disabled={!g.canToday} onClick={() => choose(g.today)}>
        今天
      </button>
    </Glass>
  );
}
export interface PaginationProps {
  total: number;
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  label?: string;
  onValueChange?: (page: number) => void;
}
export function Pagination(p: PaginationProps): ReactElement {
  const [raw, set] = useControllable(p.value, p.defaultValue ?? 1, p.onValueChange);
  const { active, count, numbers } = pages(raw, p.total);
  return (
    <Glass className="tg-plaque tg-pagination" role="navigation" aria-label={p.label ?? "分页"}>
      <button aria-label="上一页" type="button" disabled={p.disabled || active <= 1} onClick={() => set(active - 1)}>
        ‹
      </button>
      {numbers.map((n) => (
        <button
          key={n}
          aria-label={"第 " + n + " 页"}
          aria-current={n === active ? "page" : undefined}
          type="button"
          disabled={p.disabled}
          onClick={() => {
            if (n !== active) set(n);
          }}
        >
          {n}
        </button>
      ))}
      {!count && <span>暂无页面</span>}
      <button
        aria-label="下一页"
        type="button"
        disabled={p.disabled || active >= count}
        onClick={() => set(active + 1)}
      >
        ›
      </button>
    </Glass>
  );
}
