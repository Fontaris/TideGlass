import { defineComponent, ref, nextTick } from "vue";
import { useControllable } from "../internal/controllable";
import { monthGrid, weekdays, focusDay, pages } from "@tideglass/core/fields";
import { localDate } from "@tideglass/core/picker";
import { Glass } from "./glass";
export const Calendar = defineComponent({
  name: "Calendar",
  props: { value: String, defaultValue: String, min: String, max: String },
  emits: { "update:value": (_v: string) => true, valueChange: (_v: string) => true },
  setup(p, { emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      p.defaultValue ?? localDate(),
      (v: string) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    const view = ref({ source: raw.value, date: raw.value }),
      grid = ref<HTMLDivElement>();
    function browse(date: string, focus = false) {
      view.value = { source: raw.value, date };
      if (focus)
        void nextTick(() => {
          if (grid.value) focusDay(grid.value, date);
        });
    }
    return () => {
      const g = monthGrid(raw.value, view.value.source === raw.value ? view.value.date : raw.value, p.min, p.max);
      function choose(date: string) {
        browse(date);
        if (date !== g.selected) set(date);
      }
      return (
        <Glass class="tg-plaque tg-calendar">
          <div class="tg-month">
            <button type="button" aria-label="上个月" disabled={g.prev === g.focus} onClick={() => browse(g.prev)}>
              ‹
            </button>
            <strong aria-live="polite">{g.title}</strong>
            <button type="button" aria-label="下个月" disabled={g.next === g.focus} onClick={() => browse(g.next)}>
              ›
            </button>
          </div>
          <div class="tg-month-days" ref={grid} role="group" aria-label={g.title}>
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
                  tabindex={d.iso === g.focus ? 0 : -1}
                  onKeydown={(e) => {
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
          <button class="tg-today" type="button" disabled={!g.canToday} onClick={() => choose(g.today)}>
            今天
          </button>
        </Glass>
      );
    };
  },
});
export const Pagination = defineComponent({
  name: "Pagination",
  props: {
    total: { type: Number, required: true },
    value: Number,
    defaultValue: Number,
    label: String,
    disabled: Boolean,
  },
  emits: { "update:value": (_v: number) => true, valueChange: (_v: number) => true },
  setup(p, { emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      p.defaultValue ?? 1,
      (v: number) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    return () => {
      const { active, count, numbers } = pages(raw.value, p.total);
      return (
        <Glass class="tg-plaque tg-pagination" role="navigation" aria-label={p.label ?? "分页"}>
          <button
            aria-label="上一页"
            type="button"
            disabled={p.disabled || active <= 1}
            onClick={() => set(active - 1)}
          >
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
    };
  },
});
