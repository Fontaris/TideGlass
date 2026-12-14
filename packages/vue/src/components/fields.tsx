import { defineComponent, ref, watch, type PropType } from "vue";
import { useControllable } from "../internal/controllable";
import {
  digits,
  codeSize,
  keys,
  keyName,
  keyText,
  editText,
  grow,
  observeWidth,
  boundedInt,
} from "@tideglass/core/fields";
import { Glass } from "./glass";
export const LiquidKeyboard = defineComponent({
  name: "LiquidKeyboard",
  props: { layout: String as PropType<"text" | "numeric">, disabled: Boolean },
  emits: { key: (_k: string) => true },
  setup(p, { emit }) {
    const upper = ref(false);
    function press(key: string) {
      if (key === "Shift") {
        upper.value = !upper.value;
        return;
      }
      emit("key", key);
      upper.value = false;
    }
    return () => {
      const shift = upper.value,
        numeric = p.layout === "numeric";
      return (
        <Glass
          class="tg-plaque tg-keyboard"
          role="group"
          aria-label={numeric ? "数字键盘" : "字母键盘"}
          data-layout={numeric ? "numeric" : "text"}
        >
          {keys(numeric, shift).map((row, i) => (
            <div class="tg-key-row" key={i}>
              {row.map((key) => (
                <button
                  type="button"
                  disabled={p.disabled}
                  key={key}
                  aria-label={keyName(key)}
                  aria-pressed={key === "Shift" ? shift : undefined}
                  data-key={key === " " ? "Space" : key}
                  data-fn={key.length > 1 || undefined}
                  onMousedown={(e) => e.preventDefault()}
                  onClick={() => press(key)}
                >
                  {keyText(key)}
                </button>
              ))}
            </div>
          ))}
        </Glass>
      );
    };
  },
});
export const PasscodeInput = defineComponent({
  name: "PasscodeInput",
  props: { value: String, length: Number, keypad: Boolean, disabled: Boolean, label: String },
  emits: {
    "update:value": (_v: string) => true,
    valueChange: (_v: string) => true,
    complete: (_v: string) => true,
  },
  setup(p, { emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      "",
      (v: string) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    return () => {
      const size = codeSize(p.length),
        value = digits(raw.value, size);
      function change(text: string) {
        const next = digits(text, size);
        if (next === value || p.disabled) return;
        set(next);
        if (next.length === size) emit("complete", next);
      }
      return (
        <div class="tg-pin">
          <Glass class="tg-plaque tg-pin-dots">
            {Array.from({ length: size }, (_, i) => (
              <span key={i} aria-hidden="true" data-filled={i < value.length || undefined} />
            ))}
            <input
              type="password"
              inputmode="numeric"
              autocomplete="off"
              aria-label={p.label ?? "数字密码"}
              disabled={p.disabled}
              value={value}
              onInput={(e) => {
                const el = e.currentTarget as HTMLInputElement;
                el.value = digits(el.value, size);
                change(el.value);
              }}
            />
          </Glass>
          {p.keypad && (
            <LiquidKeyboard layout="numeric" disabled={p.disabled} onKey={(key) => change(editText(value, key))} />
          )}
        </div>
      );
    };
  },
});
export const TextArea = defineComponent({
  name: "TextArea",
  props: {
    value: String,
    defaultValue: String,
    label: String,
    rows: Number,
    maxRows: Number,
    maxLength: Number,
    placeholder: String,
    readOnly: Boolean,
    disabled: Boolean,
  },
  emits: { "update:value": (_v: string) => true, valueChange: (_v: string) => true },
  setup(p, { emit }) {
    const [raw, set] = useControllable(
      () => p.value,
      p.defaultValue ?? "",
      (v: string) => {
        emit("update:value", v);
        emit("valueChange", v);
      },
    );
    const field = ref<HTMLTextAreaElement>();
    const measure = () => {
      if (field.value) grow(field.value, p.rows, p.maxRows);
    };
    watch(
      field,
      (el, _, clean) => {
        if (el) {
          measure();
          clean(observeWidth(el, measure));
        }
      },
      { flush: "post" },
    );
    watch([raw, () => p.rows, () => p.maxRows, () => p.placeholder], measure, { flush: "post" });
    return () => {
      const value = raw.value;
      return (
        <Glass class="tg-plaque tg-memo">
          <textarea
            ref={field}
            aria-label={p.label ?? "多行输入"}
            value={value}
            placeholder={p.placeholder}
            maxlength={p.maxLength}
            rows={boundedInt(p.rows, 1, 100, 3)}
            readonly={p.readOnly}
            disabled={p.disabled}
            onInput={(e) => set((e.currentTarget as HTMLTextAreaElement).value)}
          />
          {p.maxLength != null && (
            <small>
              {value.length} / {p.maxLength}
            </small>
          )}
        </Glass>
      );
    };
  },
});
