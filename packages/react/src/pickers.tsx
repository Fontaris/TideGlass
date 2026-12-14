import { useEffect, useRef, type ReactElement } from "react";
import { attachWheel, calendar, clockColumns, localDate, optionsFor, type Column } from "@tideglass/core/picker";
import { useControllable } from "./internal/controllable";
import { Glass } from "./glass";

function Wheel({ column, change }: { column: Column; change: (s: string) => void }) {
  const node = useRef<HTMLDivElement>(null);
  const latest = useRef({ column, change });
  useEffect(() => {
    latest.current = { column, change };
  });
  useEffect(
    () =>
      attachWheel(
        node.current!,
        () => latest.current.column,
        (s) => latest.current.change(s),
      ),
    [],
  );
  return (
    <div
      ref={node}
      className="tg-wheel"
      role="spinbutton"
      tabIndex={0}
      aria-label={column.name}
      aria-valuemin={column.min}
      aria-valuemax={column.max * (column.unit ?? 1)}
      aria-valuenow={column.selected * (column.unit ?? 1)}
      aria-valuetext={column.text(column.selected)}
    >
      {optionsFor(column).map(({ offset, text }) => (
        <span aria-hidden="true" data-offset={Math.abs(offset)} key={offset}>
          {text}
        </span>
      ))}
    </div>
  );
}
function Picker({ columns, label, change }: { columns: Column[]; label: string; change: (s: string) => void }) {
  return (
    <Glass role="group" className="tg-plaque tg-picker" aria-label={label}>
      {columns.map((column) => (
        <Wheel key={column.name} column={column} change={change} />
      ))}
    </Glass>
  );
}
interface PickerProps {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  label?: string;
}
export interface DatePickerProps extends PickerProps {
  min?: string;
  max?: string;
}
export function DatePicker({
  value,
  defaultValue,
  min,
  max,
  label = "日期",
  onValueChange,
}: DatePickerProps): ReactElement {
  const [date, set] = useControllable(value, defaultValue ?? localDate(), onValueChange);
  return <Picker columns={calendar(date, min, max)} label={label} change={set} />;
}
export interface TimePickerProps extends PickerProps {
  minuteStep?: number;
}
export function TimePicker({
  value,
  defaultValue = "12:00",
  minuteStep,
  label = "时间",
  onValueChange,
}: TimePickerProps): ReactElement {
  const [time, set] = useControllable(value, defaultValue, onValueChange);
  return <Picker columns={clockColumns(time, minuteStep)} label={label} change={set} />;
}
