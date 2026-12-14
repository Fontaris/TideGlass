import { defineComponent, ref, useId, onMounted, onScopeDispose, type PropType, type SlotsType } from "vue";
import type { TabItem } from "../contracts";
import { activeTab, tabKey, attachTabMarker } from "@tideglass/core/tabs";
import { useControllable } from "../internal/controllable";
import { Glass } from "./glass";

const Panel = defineComponent({
  name: "TabPanel",
  props: { id: String, active: Boolean, lazy: Boolean },
  setup(p, { slots }) {
    let visited = false;
    return () => {
      if (p.active || !p.lazy) visited = true;
      return (
        <div role="tabpanel" id={p.id} tabindex={0} hidden={!p.active}>
          {visited && slots.default?.()}
        </div>
      );
    };
  },
});
export const Tabs = defineComponent({
  name: "Tabs",
  props: {
    items: { type: Array as PropType<readonly TabItem[]>, required: true },
    value: String,
    defaultValue: String,
    label: String,
    activation: String as PropType<"auto" | "manual">,
    lazy: { type: Boolean, default: true },
  },
  slots: Object as SlotsType<{ default: { value: string } }>,
  emits: { "update:value": (_s: string) => true, valueChange: (_s: string) => true },
  setup(p, { emit, slots }) {
    const base = useId(),
      bar = ref<HTMLDivElement>();
    const [selected, set] = useControllable(
      () => p.value,
      p.defaultValue ?? activeTab(p.items)?.value,
      (v: string) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachTabMarker(bar.value!);
    });
    onScopeDispose(() => off?.());
    return () => {
      const current = activeTab(p.items, selected.value);
      return (
        <div class="tg-tabs">
          <Glass class="tg-plaque tg-tabs-strip">
            <div role="tablist" ref={bar} aria-label={p.label ?? "标签"}>
              <span data-marker="" aria-hidden="true" />
              {p.items.map((item, i) => (
                <button
                  type="button"
                  key={item.value}
                  id={base + "-tab-" + i}
                  role="tab"
                  aria-controls={base + "-panel-" + i}
                  aria-selected={item === current}
                  tabindex={item === current ? 0 : -1}
                  disabled={item.disabled}
                  onClick={() => {
                    if (item !== current) set(item.value);
                  }}
                  onKeydown={(e) => {
                    const next = tabKey(bar.value!, e.key, i);
                    if (!next) return;
                    e.preventDefault();
                    next.focus();
                    if (p.activation !== "manual") next.click();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </Glass>
          {p.items.map((item, i) => (
            <Panel
              key={item.value}
              active={current === item}
              lazy={p.lazy}
              aria-labelledby={base + "-tab-" + i}
              id={base + "-panel-" + i}
            >
              {() => slots.default?.({ value: item.value })}
            </Panel>
          ))}
        </div>
      );
    };
  },
});
