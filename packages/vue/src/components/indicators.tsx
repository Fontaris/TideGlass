import { defineComponent, type PropType } from "vue";
import { Glass } from "./glass";
import { percent } from "@tideglass/motion/feedback";
import { skeletonRows, emptyLabels } from "@tideglass/motion/widgets";
import { SymbolIcon } from "../internal/symbol-icon";

export const ProgressRing = defineComponent({
  name: "ProgressRing",
  props: { value: { type: Number }, label: { type: String, default: "进度" } },
  setup(p) {
    return () => {
      const n = p.value == null ? undefined : percent(p.value);
      return (
        <Glass
          class="tg-plaque tg-ring"
          role="progressbar"
          aria-label={p.label}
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
              stroke-dasharray="100"
              stroke-dashoffset={100 - (n ?? 27)}
              opacity={n === 0 ? 0 : 1}
            />
          </svg>
          <strong aria-hidden="true">{n === undefined ? "…" : Math.round(n) + "%"}</strong>
        </Glass>
      );
    };
  },
});

export const Skeleton = defineComponent({
  name: "Skeleton",
  props: {
    lines: { type: Number, default: 3 },
    avatar: { type: Boolean },
    label: { type: String, default: "正在加载" },
  },
  setup(p) {
    return () => {
      return (
        <Glass class="tg-plaque tg-placeholder" role="status">
          <span class="tg-sr">{p.label}</span>
          {p.avatar && <i />}
          <div>
            {skeletonRows(p.lines).map((row) => (
              <i key={row} />
            ))}
          </div>
        </Glass>
      );
    };
  },
});

export const EmptyState = defineComponent({
  name: "EmptyState",
  props: {
    kind: { type: String as PropType<"empty" | "search" | "error">, default: "empty" },
    title: { type: String },
    description: { type: String },
    actionLabel: { type: String },
  },
  emits: { action: () => true },
  setup(p, { emit }) {
    return () => {
      return (
        <Glass class="tg-plaque tg-empty">
          <SymbolIcon name={p.kind} />
          <strong role="status">{p.title ?? emptyLabels[p.kind]}</strong>
          {p.description && <span>{p.description}</span>}
          {p.actionLabel && (
            <button type="button" class="tg-inline-action" onClick={() => emit("action")}>
              {p.actionLabel}
            </button>
          )}
        </Glass>
      );
    };
  },
});
