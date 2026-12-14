import { defineComponent, ref, onMounted, onScopeDispose } from "vue";
import { Glass } from "./glass";
import { useControllable } from "../internal/controllable";
import { attachPageScrub, pageDirection } from "@tideglass/core/carousel";
import { pageWindow, badgeText } from "@tideglass/motion/widgets";
import { SymbolIcon } from "../internal/symbol-icon";

export const PageControl = defineComponent({
  name: "PageControl",
  props: {
    value: { type: Number },
    defaultValue: { type: Number, default: 1 },
    count: { type: Number, required: true },
    label: { type: String, default: "分页" },
  },
  emits: { valueChange: (_value: number) => true, "update:value": (_value: number) => true },
  setup(p, { emit }) {
    const [current, set] = useControllable(
      () => p.value,
      p.defaultValue,
      (n: number) => {
        emit("valueChange", n);
        emit("update:value", n);
      },
    );
    const node = ref<InstanceType<typeof Glass>>();
    let off: (() => void) | undefined;
    onMounted(() => {
      off = attachPageScrub(node.value!.$el, () => ({ ...pageWindow(p.count, current.value), set }));
    });
    onScopeDispose(() => off?.());
    return () => {
      const { count, page, dots } = pageWindow(p.count, current.value);
      const move = (event: { key: string; preventDefault(): void; currentTarget: EventTarget | null }) => {
        const next = pageDirection(node.value!.$el, event.key, page, count);
        if (next === undefined) return;
        event.preventDefault();
        const group = (event.currentTarget as HTMLElement).parentElement!;
        set(next);
        queueMicrotask(() => group.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus());
      };
      return (
        <Glass ref={node} class="tg-plaque tg-pages" role="group" aria-label={p.label}>
          {dots.map((i) => (
            <button
              type="button"
              key={i}
              data-page={i}
              aria-current={i === page ? "page" : undefined}
              aria-label={"第 " + i + " 页，共 " + count + " 页"}
              onKeydown={move}
              tabindex={i === page ? 0 : -1}
              onClick={() => {
                if (i !== page) set(i);
              }}
            >
              <span />
            </button>
          ))}
        </Glass>
      );
    };
  },
});

export const Card = defineComponent({
  name: "Card",
  props: {
    title: { type: String, required: true },
    subtitle: { type: String },
    cover: { type: String },
    coverAlt: { type: String, default: "" },
  },
  setup(p, { slots }) {
    return () => {
      return (
        <Glass class="tg-plaque tg-card" role="group" aria-label={p.title}>
          {p.cover && <img src={p.cover} alt={p.coverAlt} />}
          <div class="tg-card-body">
            <strong>{p.title}</strong>
            {p.subtitle && <span>{p.subtitle}</span>}
            {slots.default?.()}
          </div>
        </Glass>
      );
    };
  },
});

export const Accordion = defineComponent({
  name: "Accordion",
  props: {
    title: { type: String, required: true },
    defaultOpen: { type: Boolean },
    open: { type: Boolean, default: undefined },
  },
  emits: { openChange: (_value: boolean) => true, "update:open": (_value: boolean) => true },
  setup(p, { emit, slots }) {
    const [visible, toggle] = useControllable(
      () => p.open,
      p.defaultOpen,
      (next: boolean) => {
        emit("openChange", next);
        emit("update:open", next);
      },
    );
    return () => {
      return (
        <Glass class="tg-plaque tg-fold">
          <button type="button" aria-expanded={visible.value} onClick={() => toggle(!visible.value)}>
            {p.title}
            <SymbolIcon name="arrow" />
          </button>
          <div class="tg-fold-track" aria-hidden={!visible.value} inert={!visible.value}>
            <div class="tg-fold-clip">
              <div class="tg-fold-body">{slots.default?.()}</div>
            </div>
          </div>
        </Glass>
      );
    };
  },
});

export const Badge = defineComponent({
  name: "Badge",
  props: {
    value: { type: Number },
    max: { type: Number, default: 99 },
    showZero: { type: Boolean },
    label: { type: String },
  },
  setup(p) {
    return () => {
      const text = badgeText(p.value, p.max, p.showZero);
      if (text === "") return null;
      return (
        <span
          class="tg-badge"
          data-dot={text === null ? "true" : undefined}
          aria-hidden={text === null && !p.label ? true : undefined}
          role={p.label ? "img" : undefined}
          aria-label={p.label}
        >
          {text}
        </span>
      );
    };
  },
});

export const Banner = defineComponent({
  name: "Banner",
  props: { message: { type: String, required: true }, dismissible: { type: Boolean } },
  emits: { dismiss: () => true },
  setup(p, { emit }) {
    return () => {
      return (
        <Glass class="tg-plaque tg-banner">
          <SymbolIcon name="info" />
          <span role="status">{p.message}</span>
          {p.dismissible && (
            <button type="button" aria-label="关闭提示" class="tg-action" onClick={() => emit("dismiss")}>
              <SymbolIcon name="close" />
            </button>
          )}
        </Glass>
      );
    };
  },
});
