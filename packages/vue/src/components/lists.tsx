import { defineComponent, ref, onMounted, onScopeDispose, type PropType } from "vue";
import { attachOrder, reordered, attachLoad } from "@tideglass/core/lists";
import { attachRipple } from "@tideglass/core/ripple";
import { Glass } from "./glass";
import { Spinner } from "./spinner";
export interface ReorderItem {
  id: string;
  label: string;
}
export const ReorderList = defineComponent({
  name: "ReorderList",
  props: { label: String, value: { type: Array as PropType<ReorderItem[]>, required: true } },
  emits: { "update:value": (_v: ReorderItem[]) => true, valueChange: (_v: ReorderItem[]) => true },
  setup(p, { emit }) {
    const list = ref<HTMLOListElement>();
    let off: (() => void) | undefined;
    function move(a: number, b: number) {
      const items = reordered(p.value, a, b);
      emit("update:value", items);
      emit("valueChange", items);
    }
    onMounted(() => {
      off = attachOrder(list.value!, move);
    });
    onScopeDispose(() => off?.());
    return () => (
      <Glass class="tg-plaque tg-order">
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
                tabindex={0}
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
  },
});
export const LoadMore = defineComponent({
  name: "LoadMore",
  props: {
    label: String,
    pull: Boolean,
    done: Boolean,
    load: { type: Function as PropType<() => void | Promise<void>>, required: true },
  },
  setup(p, { slots }) {
    const view = ref<HTMLDivElement>(),
      status = ref<"idle" | "loading" | "error">("idle");
    let api: ReturnType<typeof attachLoad> | undefined;
    onMounted(() => {
      api = attachLoad(
        view.value!,
        () => p,
        (s) => (status.value = s),
      );
    });
    onScopeDispose(() => api?.dispose());
    return () => {
      const phase = status.value;
      return (
        <Glass class="tg-plaque tg-more" data-pull={p.pull || undefined}>
          <div
            class="tg-pull-view"
            ref={view}
            tabindex={0}
            role="region"
            aria-label={p.label ?? "更多内容"}
            aria-busy={phase === "loading"}
          >
            <div class="tg-more-items">{slots.default?.()}</div>
          </div>
          <button
            type="button"
            class="tg-more-action"
            disabled={p.done || phase === "loading"}
            onClick={() => api?.request()}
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
    };
  },
});
export const Ripple = defineComponent({
  name: "Ripple",
  props: { label: { type: String, required: true }, disabled: Boolean },
  emits: ["click"],
  setup(p, { slots, emit }) {
    const canvas = ref<HTMLCanvasElement>();
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachRipple(canvas.value!);
    });
    onScopeDispose(() => off?.());
    return () => (
      <button type="button" class="tg-ripple" aria-label={p.label} onClick={() => emit("click")} disabled={p.disabled}>
        <canvas ref={canvas} aria-hidden="true" />
        <span>{slots.default?.() ?? p.label}</span>
      </button>
    );
  },
});
