import { ref, defineComponent, watch, onMounted, onScopeDispose, type PropType, type VNodeChild } from "vue";
import { attachSurface, attachDock } from "@tideglass/core/surfaces";
import { Glass } from "./glass";
export interface DockItem {
  label: string;
  value: string;
  icon?: VNodeChild;
}
export const Dock = defineComponent({
  name: "Dock",
  props: { label: String, items: { type: Array as PropType<DockItem[]>, required: true }, value: String },
  emits: { select: (_v: string) => true },
  setup(p, { emit }) {
    const bar = ref<HTMLDivElement>();
    watch(
      [bar, () => JSON.stringify(p.items.map((i) => i.value))],
      ([el], _, clean) => {
        if (el) clean(attachDock(el));
      },
      { flush: "post" },
    );
    return () => (
      <div ref={bar} class="tg-dock-host">
        <Glass class="tg-plaque tg-dock" role="group" aria-label={p.label ?? "程序坞"}>
          {p.items.map((item) => (
            <button
              type="button"
              key={item.value}
              aria-label={item.label}
              aria-pressed={item.value === p.value}
              onClick={() => emit("select", item.value)}
            >
              <span aria-hidden="true">{item.icon ?? item.label.slice(0, 1)}</span>
              <small>{item.label}</small>
            </button>
          ))}
        </Glass>
      </div>
    );
  },
});
function surface(modal: boolean) {
  return defineComponent({
    name: modal ? "SharedSurface" : "Popover",
    props: { label: { type: String, required: true }, title: String, artwork: String },
    emits: { openChange: (_open: boolean) => true },
    setup(p, { emit, slots }) {
      const trigger = ref<HTMLButtonElement>(),
        panel = ref<HTMLElement>();
      let off: (() => void) | undefined;
      onMounted(() => {
        off = attachSurface(trigger.value!, panel.value!, (open) => emit("openChange", open));
      });
      onScopeDispose(() => off?.());
      return () => {
        const body = (
          <Glass class="tg-plaque tg-surface-body">
            {modal && p.artwork && <img class="tg-cover" src={p.artwork} alt="" />}
            <div class="tg-surface-heading">
              <strong>{p.title ?? p.label}</strong>
              <button type="button" data-dismiss="" class="tg-action" aria-label="关闭">
                ×
              </button>
            </div>
            <div class="tg-surface-content">{slots.default?.()}</div>
          </Glass>
        );
        return (
          <div class="tg-surface-host">
            <button ref={trigger} class="tg-launch" type="button" aria-haspopup="dialog" aria-expanded="false">
              <Glass class="tg-plaque tg-summary">
                {p.artwork && <img src={p.artwork} alt="" />}
                <strong>{p.label}</strong>
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d={modal ? "M7 17 17 7M7 7h10v10" : "M5 9l7 7 7-7"} />
                </svg>
              </Glass>
            </button>
            {modal ? (
              <dialog ref={panel} class="tg-surface-dialog" aria-label={p.title ?? p.label} hidden>
                {body}
              </dialog>
            ) : (
              <div class="tg-bubble" ref={panel} role="dialog" aria-label={p.title ?? p.label} hidden>
                {body}
              </div>
            )}
          </div>
        );
      };
    },
  });
}
export const Popover = surface(false);
export const SharedSurface = surface(true);
