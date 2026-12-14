import { defineComponent, ref, onMounted, onBeforeUnmount, type PropType } from "vue";
import { attachWheel, calendar, clockColumns, localDate, optionsFor, type Column } from "@tideglass/core/picker";
import { useControllable } from "../internal/controllable";
import { Glass } from "./glass";

const Wheel = defineComponent({
  props: {
    column: { type: Object as PropType<Column>, required: true },
    change: { type: Function as PropType<(s: string) => void>, required: true },
  },
  setup(p) {
    const node = ref<HTMLDivElement>();
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachWheel(
        node.value!,
        () => p.column,
        (s) => p.change(s),
      );
    });
    onBeforeUnmount(() => off?.());
    return () => (
      <div
        ref={node}
        class="tg-wheel"
        role="spinbutton"
        tabindex={0}
        aria-label={p.column.name}
        aria-valuemin={p.column.min}
        aria-valuemax={p.column.max * (p.column.unit ?? 1)}
        aria-valuenow={p.column.selected * (p.column.unit ?? 1)}
        aria-valuetext={p.column.text(p.column.selected)}
      >
        {optionsFor(p.column).map(({ offset, text }) => (
          <span aria-hidden="true" data-offset={Math.abs(offset)} key={offset}>
            {text}
          </span>
        ))}
      </div>
    );
  },
});
function picker(columns: Column[], label: string, change: (s: string) => void) {
  return (
    <Glass role="group" class="tg-plaque tg-picker" aria-label={label}>
      {columns.map((column) => (
        <Wheel key={column.name} column={column} change={change} />
      ))}
    </Glass>
  );
}
const props = { value: String, defaultValue: String, label: String };
const emits = { "update:value": (_value: string) => true, valueChange: (_value: string) => true };
export const DatePicker = defineComponent({
  name: "DatePicker",
  props: { ...props, min: String, max: String },
  emits,
  setup(p, { emit }) {
    const [date, set] = useControllable(
      () => p.value,
      p.defaultValue ?? localDate(),
      (s: string) => {
        emit("update:value", s);
        emit("valueChange", s);
      },
    );
    return () => picker(calendar(date.value, p.min, p.max), p.label ?? "日期", set);
  },
});
export const TimePicker = defineComponent({
  name: "TimePicker",
  props: { ...props, minuteStep: Number },
  emits,
  setup(p, { emit }) {
    const [time, set] = useControllable(
      () => p.value,
      p.defaultValue ?? "12:00",
      (s: string) => {
        emit("update:value", s);
        emit("valueChange", s);
      },
    );
    return () => picker(clockColumns(time.value, p.minuteStep), p.label ?? "时间", set);
  },
});
