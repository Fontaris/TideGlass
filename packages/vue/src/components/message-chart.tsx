import {
  defineComponent,
  onMounted,
  onScopeDispose,
  onBeforeUpdate,
  onUpdated,
  ref,
  type PropType,
  type VNodeChild,
} from "vue";
import {
  atScrollBottom,
  captureMessageScroll,
  restoreMessageScroll,
  scrollMessagesToEnd,
  messageScrollChange,
  chartBounds,
  chartModel,
  chartKey,
  chartFormat,
  type ScrollSnapshot,
} from "@tideglass/core/message-chart";
import { Glass } from "./glass";

export interface ScrollerMessage {
  id: string;
  text: string;
  sender?: string;
  time?: string;
  own?: boolean;
}
export interface MessageScrollerProps {
  messages: readonly ScrollerMessage[];
  label?: string;
  emptyLabel?: string;
  loadPreviousLabel?: string;
  latestLabel?: string;
  hasMore?: boolean;
  loading?: boolean;
  initialAtBottom?: boolean;
  bottomThreshold?: number;
  height?: number | string;
  onLoadPrevious?: () => void;
  renderMessage?: (message: ScrollerMessage) => VNodeChild;
}
export const MessageScroller = defineComponent({
  name: "MessageScroller",
  props: {
    messages: { type: Array as PropType<readonly ScrollerMessage[]>, required: true },
    label: { type: String, default: "聊天记录" },
    emptyLabel: { type: String, default: "暂无消息" },
    loadPreviousLabel: { type: String, default: "加载更早消息" },
    latestLabel: { type: String, default: "返回最新" },
    hasMore: Boolean,
    loading: Boolean,
    initialAtBottom: { type: Boolean, default: true },
    bottomThreshold: { type: Number, default: 20 },
    height: { type: [Number, String], default: 360 },
    renderMessage: Function as PropType<(message: ScrollerMessage) => VNodeChild>,
  },
  emits: { loadPrevious: () => true },
  setup(p, { emit, slots }) {
    const viewport = ref<HTMLDivElement>();
    const content = ref<HTMLDivElement>();
    const bottom = ref(true);
    const unread = ref(0);
    let observer: ResizeObserver | undefined;
    let snapshot: ScrollSnapshot | undefined;
    let lastMessages = p.messages;
    let ids = lastMessages.map((m) => m.id);
    function syncBottom(): void {
      const view = viewport.value;
      if (!view) return;
      bottom.value = atScrollBottom(view, p.bottomThreshold);
      if (bottom.value) unread.value = 0;
    }
    function latest(): void {
      const view = viewport.value!;
      scrollMessagesToEnd(view);
      view.focus({ preventScroll: true });
      syncBottom();
    }
    onMounted(() => {
      const view = viewport.value!;
      if (p.initialAtBottom) scrollMessagesToEnd(view);
      syncBottom();
      if (typeof ResizeObserver !== "undefined") {
        observer = new ResizeObserver(() => {
          if (bottom.value) scrollMessagesToEnd(view);
          syncBottom();
        });
        observer.observe(content.value!);
        observer.observe(view);
      }
    });
    onScopeDispose(() => observer?.disconnect());
    onBeforeUpdate(() => {
      if (lastMessages !== p.messages && viewport.value)
        snapshot = captureMessageScroll(viewport.value, p.bottomThreshold);
    });
    onUpdated(() => {
      if (!snapshot || !viewport.value) return;
      const nextIds = p.messages.map((m) => m.id);
      const change = messageScrollChange(ids, nextIds);
      restoreMessageScroll(viewport.value, snapshot, change);
      bottom.value = atScrollBottom(viewport.value, p.bottomThreshold);
      unread.value = bottom.value || !change.retained ? 0 : unread.value + change.appended;
      lastMessages = p.messages;
      ids = nextIds;
      snapshot = undefined;
    });
    return () => (
      <Glass class="tg-message-scroller">
        <div
          ref={viewport}
          class="tg-message-viewport"
          tabindex={0}
          role="log"
          aria-live="off"
          aria-label={p.label}
          onScroll={syncBottom}
          style={{ height: typeof p.height === "number" ? p.height + "px" : p.height }}
        >
          <div class="tg-message-content" ref={content}>
            {p.hasMore && (
              <button
                type="button"
                class="tg-message-history"
                disabled={p.loading}
                onClick={() => emit("loadPrevious")}
              >
                {p.loading ? "加载中…" : p.loadPreviousLabel}
              </button>
            )}
            {p.messages.length === 0 && <p class="tg-message-empty">{p.emptyLabel}</p>}
            {p.messages.map((message) => (
              <div
                class="tg-message-row"
                data-own={message.own || undefined}
                key={message.id}
                data-tg-message-id={message.id}
              >
                {p.renderMessage ? (
                  p.renderMessage(message)
                ) : slots.message ? (
                  slots.message({ message })
                ) : (
                  <>
                    {message.sender && <small class="tg-message-sender">{message.sender}</small>}
                    <div class="tg-message-copy">{message.text}</div>
                    {message.time && <small class="tg-message-time">{message.time}</small>}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
        {!bottom.value && (
          <button type="button" class="tg-message-latest" onClick={latest}>
            {(unread.value ? unread.value + " 条新消息 · " : "") + p.latestLabel} <span aria-hidden="true">↓</span>
          </button>
        )}
        <span class="tg-message-chart-sr" role="status">
          {unread.value ? unread.value + " 条新消息" : ""}
        </span>
      </Glass>
    );
  },
});

export interface ChartPoint {
  label: string;
  value: number;
}
export interface ChartProps {
  data: readonly ChartPoint[];
  type?: "line" | "bar";
  label?: string;
  color?: string;
  emptyLabel?: string;
  formatValue?: (value: number) => string;
  onPointSelect?: (point: ChartPoint, index: number) => void;
}
export const Chart = defineComponent({
  name: "Chart",
  props: {
    data: { type: Array as PropType<readonly ChartPoint[]>, required: true },
    type: { type: String as PropType<"line" | "bar">, default: "line" },
    label: { type: String, default: "数据图表" },
    color: String,
    emptyLabel: { type: String, default: "暂无可显示的数据" },
    formatValue: {
      type: Function as PropType<(value: number) => string>,
      default: (value: number) => chartFormat(value),
    },
  },
  emits: { pointSelect: (_point: ChartPoint, _index: number) => true },
  setup(p, { emit }) {
    const graph = ref<SVGSVGElement>();
    const active = ref(0);
    const { width, height, x, right, y, bottom } = chartBounds;
    return () => {
      const model = chartModel(p.data);
      const pointIndex = Math.min(active.value, model.points.length - 1);
      const current = model.points[pointIndex];
      function move(index: number, focus = false): void {
        const point = model.points[index];
        if (!point) return;
        active.value = index;
        emit("pointSelect", { label: point.label, value: point.value }, point.index);
        if (focus) graph.value?.querySelector<SVGElement>('[data-chart-point="' + index + '"]')?.focus();
      }
      return (
        <Glass
          role="group"
          aria-label={p.label}
          class="tg-metric-chart"
          style={p.color ? { "--tg-chart-color": p.color } : undefined}
        >
          <header class="tg-chart-header">
            <strong>{p.label}</strong>
            {current && (
              <div class="tg-chart-value">
                <span>{current.label}</span>
                <b>{p.formatValue(current.value)}</b>
              </div>
            )}
          </header>
          {!current ? (
            <p class="tg-chart-empty" role="status">
              {p.emptyLabel}
            </p>
          ) : (
            <>
              <svg
                class="tg-chart-svg"
                ref={graph}
                viewBox={"0 0 " + width + " " + height}
                role="group"
                aria-label={p.label + "，使用方向键查看各数据点"}
              >
                {model.ticks.map((tick) => (
                  <g key={tick.y} aria-hidden="true">
                    <line class="tg-chart-gridline" x1={x} x2={right} y1={tick.y} y2={tick.y} />
                    <text class="tg-chart-axis" x={x - 9} y={tick.y + 4} text-anchor="end">
                      {p.formatValue(tick.value)}
                    </text>
                  </g>
                ))}
                <line class="tg-chart-baseline" x1={x} x2={right} y1={model.zero} y2={model.zero} aria-hidden="true" />
                {p.type === "line" && (
                  <g aria-hidden="true">
                    <path class="tg-chart-area" d={model.area} />
                    <path class="tg-chart-line" d={model.line} />
                  </g>
                )}
                {model.points.map((point, i) => (
                  <g
                    key={point.index}
                    data-chart-point={i}
                    class="tg-chart-point"
                    data-active={i === pointIndex || undefined}
                    tabindex={i === pointIndex ? 0 : -1}
                    role="button"
                    aria-pressed={i === pointIndex}
                    aria-label={point.label + "，" + p.formatValue(point.value)}
                    onClick={() => move(i)}
                    onKeydown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        move(i);
                        return;
                      }
                      const next = chartKey(event.key, i, model.points.length);
                      if (next !== undefined) {
                        event.preventDefault();
                        move(next, true);
                      }
                    }}
                  >
                    <rect
                      class="tg-chart-hit"
                      x={point.x - model.step / 2}
                      y={y}
                      width={model.step}
                      height={bottom - y}
                    />
                    {p.type === "bar" ? (
                      <rect
                        class="tg-chart-bar"
                        x={point.x - model.barWidth / 2}
                        y={Math.min(point.y, model.zero)}
                        height={Math.max(1, Math.abs(point.y - model.zero))}
                        width={model.barWidth}
                        rx={4}
                      />
                    ) : (
                      <circle class="tg-chart-dot" cx={point.x} cy={point.y} r={i === pointIndex ? 6 : 3.8} />
                    )}
                    {point.showLabel && (
                      <text class="tg-chart-axis" x={point.x} y={bottom + 23} text-anchor="middle">
                        {point.label}
                      </text>
                    )}
                  </g>
                ))}
              </svg>
              <span class="tg-message-chart-sr" role="status">
                {current.label + "：" + p.formatValue(current.value)}
              </span>
            </>
          )}
        </Glass>
      );
    };
  },
});
