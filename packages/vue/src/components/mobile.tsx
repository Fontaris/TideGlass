import { defineComponent, ref, watch, type PropType } from "vue";
import { attachSwipe } from "@tideglass/core/mobile";
import { attachHold } from "@tideglass/core/interactions";
import { Glass } from "./glass";
import { Sheet } from "./sheet";
export interface SheetAction {
  label: string;
  disabled?: boolean;
  destructive?: boolean;
  onSelect: () => void;
}
export const DynamicIsland = defineComponent({
  name: "DynamicIsland",
  props: { label: { type: String, required: true }, status: String, artwork: String },
  emits: { openChange: (_open: boolean) => true },
  setup(p, { slots, emit }) {
    const expanded = ref(false),
      trigger = ref<HTMLButtonElement>();
    function show(next: boolean) {
      if (next === expanded.value) return;
      expanded.value = next;
      emit("openChange", next);
      if (!next) trigger.value?.focus();
    }
    watch(
      trigger,
      (el, _, clean) => {
        if (el)
          clean(
            attachHold(
              el,
              450,
              () => show(true),
              () => show(!expanded.value),
            ),
          );
      },
      { flush: "sync" },
    );
    return () => {
      const open = expanded.value;
      return (
        <div
          class="tg-island-wrap"
          onKeydown={(e) => {
            if (open && e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              show(false);
            }
          }}
        >
          <Glass class="tg-plaque tg-island" data-open={String(open)}>
            <button type="button" ref={trigger} aria-expanded={open}>
              {p.artwork ? (
                <img src={p.artwork} alt="" />
              ) : (
                <span class="tg-pulse" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
              )}
              <strong>{p.label}</strong>
              <span>{p.status}</span>
            </button>
            <div class="tg-island-body" aria-hidden={!open}>
              <div>{slots.default?.()}</div>
            </div>
          </Glass>
        </div>
      );
    };
  },
});
export const SwipeActions = defineComponent({
  name: "SwipeActions",
  props: { deleteLabel: String },
  emits: ["delete"],
  setup(p, { emit, slots }) {
    const expanded = ref(false),
      row = ref<HTMLDivElement>(),
      trigger = ref<HTMLButtonElement>();
    const setOpen = (v: boolean) => (expanded.value = v);
    watch(
      row,
      (el, _, clean) => {
        if (el) clean(attachSwipe(el, setOpen));
      },
      { flush: "sync" },
    );
    return () => {
      const open = expanded.value;
      return (
        <div
          ref={row}
          class="tg-swipe"
          data-open={String(open)}
          onKeydown={(e) => {
            if (open && e.key === "Escape") {
              e.stopPropagation();
              setOpen(false);
              trigger.value?.focus();
            }
          }}
        >
          <Glass class="tg-plaque tg-swipe-front">
            <div>{slots.default?.()}</div>
            <button
              ref={trigger}
              class="tg-action"
              type="button"
              aria-expanded={open}
              aria-label={open ? "收起操作" : "更多操作"}
              onClick={() => setOpen(!open)}
            >
              {open ? "×" : "•••"}
            </button>
          </Glass>
          <button
            class="tg-remove"
            type="button"
            aria-hidden={!open}
            disabled={!open}
            onClick={() => {
              setOpen(false);
              emit("delete");
            }}
          >
            {p.deleteLabel ?? "删除"}
          </button>
        </div>
      );
    };
  },
});
export const ActionSheet = defineComponent({
  name: "ActionSheet",
  props: {
    title: { type: String, required: true },
    message: String,
    cancelLabel: String,
    actions: { type: Array as PropType<SheetAction[]>, required: true },
    open: Boolean,
  },
  emits: { openChange: (_open: boolean) => true, "update:open": (_open: boolean) => true },
  setup(p, { emit }) {
    function setOpen(next: boolean) {
      emit("openChange", next);
      emit("update:open", next);
    }
    return () => (
      <Sheet title={p.title} handle open={p.open} onOpenChange={setOpen}>
        <div class="tg-action-list">
          {p.message && <p>{p.message}</p>}
          {p.actions.map((action, i) => (
            <button
              type="button"
              key={i}
              data-destructive={action.destructive || undefined}
              disabled={action.disabled}
              onClick={() => {
                setOpen(false);
                action.onSelect();
              }}
            >
              {action.label}
            </button>
          ))}
          <button autofocus type="button" onClick={() => setOpen(false)}>
            {p.cancelLabel ?? "取消"}
          </button>
        </div>
      </Sheet>
    );
  },
});
