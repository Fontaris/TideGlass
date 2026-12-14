import { defineComponent, onMounted, onScopeDispose, ref, useId, type PropType } from "vue";
import { attachTokens, filters } from "@tideglass/core/filters";
import type { FilterItem, SelectionOptions } from "../contracts";
import { useControllable } from "../internal/controllable";
import { SymbolIcon } from "../internal/symbol-icon";
import { PressSurface } from "./gestures";
import { Glass } from "./glass";

const selectionProps = {
  value: Array as PropType<readonly string[]>,
  defaultValue: Array as PropType<readonly string[]>,
  limit: Number,
  label: String,
  disabled: Boolean,
};
const changes = { valueChange: (_v: string[]) => true, "update:value": (_v: string[]) => true };
function useSelection(
  p: SelectionOptions,
  emit: { (event: "valueChange", v: string[]): void; (event: "update:value", v: string[]): void },
) {
  return useControllable<readonly string[], string[]>(
    () => p.value,
    p.defaultValue ?? [],
    (values: string[]) => {
      emit("update:value", values);
      emit("valueChange", values);
    },
  );
}

export const FilterChips = defineComponent({
  name: "FilterChips",
  props: { ...selectionProps, items: { type: Array as PropType<readonly FilterItem[]>, required: true } },
  emits: changes,
  setup(p, { emit }) {
    const [values, update] = useSelection(p, emit);
    return () => (
      <div class="tg-filters" role="group" aria-label={p.label ?? "筛选条件"}>
        {filters(p.items, values.value, p.limit).map(({ item, active, disabled, next }) => (
          <PressSurface
            key={item.value}
            class="tg-filter"
            disabled={p.disabled || disabled}
            aria-pressed={active}
            onClick={() => update(next())}
          >
            <span>{item.label}</span>
            {item.count != null && <small>{item.count}</small>}
            <span aria-hidden="true">{active ? "✓" : "+"}</span>
          </PressSurface>
        ))}
      </div>
    );
  },
});
export const TokenField = defineComponent({
  name: "TokenField",
  props: { ...selectionProps, placeholder: String, name: String },
  emits: changes,
  setup(p, { emit }) {
    const host = ref<HTMLDivElement>(),
      id = useId(),
      message = ref("");
    const [values, update] = useSelection(p, emit);
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachTokens(host.value!, () => ({
        values: values.value,
        update,
        limit: p.limit,
        disabled: p.disabled,
        announce: (text) => {
          message.value = text;
        },
      }));
    });
    onScopeDispose(() => off?.());
    return () => (
      <div class="tg-tokens" ref={host}>
        <Glass class="tg-plaque tg-token-box">
          {values.value.map((token, index) => (
            <button
              key={token + ":" + index}
              type="button"
              data-token=""
              disabled={p.disabled}
              aria-label={"移除 " + token}
            >
              <span>{token}</span>
              <SymbolIcon name="close" />
            </button>
          ))}
          <input
            type="text"
            aria-label={p.label ?? "添加标签"}
            aria-describedby={id}
            disabled={p.disabled}
            placeholder={p.placeholder ?? "输入标签"}
            autocomplete="off"
            enterkeyhint="done"
          />
          {p.name &&
            values.value.map((value, i) => (
              <input type="hidden" disabled={p.disabled} name={p.name} key={i} value={value} />
            ))}
        </Glass>
        <span class="tg-sr" id={id}>
          回车或逗号添加，空输入框按两次退格删除最后一项
        </span>
        <span class="tg-token-message" role="status" aria-atomic="true">
          {message.value}
        </span>
      </div>
    );
  },
});
