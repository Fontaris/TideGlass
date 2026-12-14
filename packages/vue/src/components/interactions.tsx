import { defineComponent, ref, onMounted, onBeforeUnmount, watch, type PropType } from "vue";
import { attachHold, attachRefresh, noticeQueue, noticeTimer } from "@tideglass/core/interactions";
import { Glass } from "./glass";
import { Spinner } from "./spinner";
import { SymbolIcon } from "../internal/symbol-icon";

export const LongPress = defineComponent({
  name: "LongPress",
  props: { label: { type: String, required: true }, delay: { type: Number, default: 450 } },
  emits: { openChange: (_open: boolean) => true },
  setup(p, { emit, slots }) {
    const open = ref(false),
      trigger = ref<HTMLButtonElement>();
    function show(next: boolean) {
      if (open.value === next) return;
      open.value = next;
      emit("openChange", next);
      if (!next) trigger.value?.focus();
    }
    watch(
      [trigger, () => p.delay],
      ([el, delay], _, cleanup) => {
        if (el)
          cleanup(
            attachHold(
              el,
              delay,
              () => show(true),
              () => show(!open.value),
            ),
          );
      },
      { flush: "sync" },
    );
    function escape(e: KeyboardEvent) {
      if (open.value && e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        show(false);
      }
    }
    return () => (
      <Glass class="tg-plaque tg-disclosure" {...{ onKeydown: escape }}>
        <button ref={trigger} type="button" aria-expanded={open.value}>
          {p.label}
          <SymbolIcon name="arrow" />
        </button>
        <div class="tg-fold-track" aria-hidden={!open.value} inert={!open.value}>
          <div class="tg-fold-clip">
            <div class="tg-disclosed">{slots.default?.()}</div>
          </div>
        </div>
      </Glass>
    );
  },
});

export const PullToRefresh = defineComponent({
  name: "PullToRefresh",
  props: { refreshing: Boolean, label: { type: String, default: "刷新列表" } },
  emits: ["refresh"],
  setup(p, { slots, emit }) {
    const view = ref<HTMLDivElement>();
    let off: (() => void) | undefined;
    const refresh = () => emit("refresh");
    onMounted(() => {
      off = attachRefresh(view.value!, () => p.refreshing, refresh);
    });
    onBeforeUnmount(() => off?.());
    return () => (
      <Glass class="tg-plaque tg-refresh" data-tg-waves="" aria-busy={p.refreshing}>
        <button type="button" onClick={refresh} disabled={p.refreshing}>
          {p.refreshing ? (
            <>
              <Glass class="tg-pull-drop tg-pull-busy">
                <Spinner aria-hidden="true" size="sm" />
              </Glass>
              正在刷新
            </>
          ) : (
            p.label
          )}
        </button>
        <div ref={view} class="tg-pull-view" tabindex={0} role="region" aria-label={p.label}>
          <div class="tg-pull-content">
            <div class="tg-pull-cue" aria-hidden="true">
              <Glass class="tg-pull-drop">
                <SymbolIcon name="arrow" />
              </Glass>
              <span>松开刷新</span>
            </div>
            {slots.default?.()}
          </div>
        </div>
      </Glass>
    );
  },
});

export const Toast = defineComponent({
  name: "Toast",
  props: {
    messages: { type: Array as PropType<readonly string[]>, required: true },
    duration: { type: Number, default: 3200 },
  },
  emits: { dismiss: (_message: string) => true },
  setup(p, { emit }) {
    const node = ref<HTMLDivElement>();
    onMounted(() => {
      watch(
        [node, () => noticeQueue(p.messages)[0], () => p.duration],
        ([el, message, duration], _, cleanup) => {
          if (el && message) cleanup(noticeTimer(el, duration, () => emit("dismiss", message)));
        },
        { immediate: true, flush: "post" },
      );
    });
    return () => {
      const queue = noticeQueue(p.messages),
        current = queue[0];
      if (!current) return null;
      return (
        <div class="tg-notice-host" ref={node}>
          <Glass class="tg-plaque tg-notice" key={current}>
            <span role="status" aria-atomic="true">
              {current}
            </span>
            {queue.length > 1 && <small>+{queue.length - 1}</small>}
            <button type="button" class="tg-action" aria-label="关闭通知" data-tg-dismiss="">
              <SymbolIcon name="close" />
            </button>
          </Glass>
        </div>
      );
    };
  },
});
