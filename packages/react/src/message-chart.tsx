import { Component, createRef, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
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
import { cx } from "@tideglass/core/cx";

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
  renderMessage?: (message: ScrollerMessage) => ReactNode;
  className?: string;
}
interface ScrollerState {
  atBottom: boolean;
  unread: number;
}

export class MessageScroller extends Component<MessageScrollerProps, ScrollerState, ScrollSnapshot | null> {
  override state: ScrollerState = { atBottom: true, unread: 0 };
  private readonly viewport = createRef<HTMLDivElement>();
  private readonly content = createRef<HTMLDivElement>();
  private observer: ResizeObserver | undefined;
  private threshold(): number {
    return this.props.bottomThreshold ?? 20;
  }
  private syncBottom = (): void => {
    const view = this.viewport.current;
    if (!view) return;
    const pinned = atScrollBottom(view, this.threshold());
    if (pinned !== this.state.atBottom || (pinned && this.state.unread)) {
      this.setState((s) => ({ atBottom: pinned, unread: pinned ? 0 : s.unread }));
    }
  };
  override componentDidMount(): void {
    const view = this.viewport.current!;
    if (this.props.initialAtBottom !== false) scrollMessagesToEnd(view);
    this.syncBottom();
    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => {
        if (this.state.atBottom) scrollMessagesToEnd(view);
        this.syncBottom();
      });
      this.observer.observe(this.content.current!);
      this.observer.observe(view);
    }
  }
  override componentWillUnmount(): void {
    this.observer?.disconnect();
  }
  override getSnapshotBeforeUpdate(previous: Readonly<MessageScrollerProps>): ScrollSnapshot | null {
    if (previous.messages === this.props.messages || !this.viewport.current) return null;
    return captureMessageScroll(this.viewport.current, this.threshold());
  }
  override componentDidUpdate(
    previous: Readonly<MessageScrollerProps>,
    _state: ScrollerState,
    snapshot: ScrollSnapshot | null,
  ): void {
    const view = this.viewport.current;
    if (!view || !snapshot) return;
    const change = messageScrollChange(
      previous.messages.map((m) => m.id),
      this.props.messages.map((m) => m.id),
    );
    restoreMessageScroll(view, snapshot, change);
    const pinned = atScrollBottom(view, this.threshold());
    this.setState((s) => ({
      atBottom: pinned,
      unread: pinned || !change.retained ? 0 : s.unread + change.appended,
    }));
  }
  private latest = (): void => {
    const view = this.viewport.current!;
    scrollMessagesToEnd(view);
    view.focus({ preventScroll: true });
    this.syncBottom();
  };
  override render(): ReactElement {
    const p = this.props;
    const { atBottom, unread } = this.state;
    const height = typeof p.height === "number" ? p.height + "px" : (p.height ?? "360px");
    return (
      <Glass className={cx("tg-message-scroller", p.className)}>
        <div
          ref={this.viewport}
          className="tg-message-viewport"
          tabIndex={0}
          role="log"
          aria-live="off"
          aria-label={p.label ?? "聊天记录"}
          onScroll={this.syncBottom}
          style={{ height }}
        >
          <div className="tg-message-content" ref={this.content}>
            {p.hasMore && (
              <button type="button" className="tg-message-history" disabled={p.loading} onClick={p.onLoadPrevious}>
                {p.loading ? "加载中…" : (p.loadPreviousLabel ?? "加载更早消息")}
              </button>
            )}
            {p.messages.length === 0 && <p className="tg-message-empty">{p.emptyLabel ?? "暂无消息"}</p>}
            {p.messages.map((message) => (
              <div
                className="tg-message-row"
                data-own={message.own || undefined}
                key={message.id}
                data-tg-message-id={message.id}
              >
                {p.renderMessage ? (
                  p.renderMessage(message)
                ) : (
                  <>
                    {message.sender && <small className="tg-message-sender">{message.sender}</small>}
                    <div className="tg-message-copy">{message.text}</div>
                    {message.time && <small className="tg-message-time">{message.time}</small>}
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
        {!atBottom && (
          <button type="button" className="tg-message-latest" onClick={this.latest}>
            {(unread ? unread + " 条新消息 · " : "") + (p.latestLabel ?? "返回最新")} <span aria-hidden="true">↓</span>
          </button>
        )}
        <span className="tg-message-chart-sr" role="status">
          {unread ? unread + " 条新消息" : ""}
        </span>
      </Glass>
    );
  }
}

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
  className?: string;
}
export function Chart({
  data,
  type = "line",
  label = "数据图表",
  color,
  emptyLabel = "暂无可显示的数据",
  formatValue = chartFormat,
  onPointSelect,
  className,
}: ChartProps): ReactElement {
  const model = chartModel(data);
  const [active, setActive] = useState(0);
  const pointIndex = Math.min(active, model.points.length - 1);
  const current = model.points[pointIndex];
  const graph = useRef<SVGSVGElement>(null);
  const { width, height, x, right, y, bottom } = chartBounds;
  function move(index: number, focus = false): void {
    const point = model.points[index];
    if (!point) return;
    setActive(index);
    onPointSelect?.({ label: point.label, value: point.value }, point.index);
    if (focus) graph.current?.querySelector<SVGElement>('[data-chart-point="' + index + '"]')?.focus();
  }
  return (
    <Glass
      role="group"
      aria-label={label}
      className={cx("tg-metric-chart", className)}
      style={color ? ({ "--tg-chart-color": color } as CSSProperties) : undefined}
    >
      <header className="tg-chart-header">
        <strong>{label}</strong>
        {current && (
          <div className="tg-chart-value">
            <span>{current.label}</span>
            <b>{formatValue(current.value)}</b>
          </div>
        )}
      </header>
      {!current ? (
        <p className="tg-chart-empty" role="status">
          {emptyLabel}
        </p>
      ) : (
        <>
          <svg
            className="tg-chart-svg"
            ref={graph}
            viewBox={"0 0 " + width + " " + height}
            role="group"
            aria-label={label + "，使用方向键查看各数据点"}
          >
            {model.ticks.map((tick) => (
              <g key={tick.y} aria-hidden="true">
                <line className="tg-chart-gridline" x1={x} x2={right} y1={tick.y} y2={tick.y} />
                <text className="tg-chart-axis" x={x - 9} y={tick.y + 4} textAnchor="end">
                  {formatValue(tick.value)}
                </text>
              </g>
            ))}
            <line className="tg-chart-baseline" x1={x} x2={right} y1={model.zero} y2={model.zero} aria-hidden="true" />
            {type === "line" && (
              <g aria-hidden="true">
                <path className="tg-chart-area" d={model.area} />
                <path className="tg-chart-line" d={model.line} />
              </g>
            )}
            {model.points.map((point, i) => (
              <g
                key={point.index}
                data-chart-point={i}
                className="tg-chart-point"
                data-active={i === pointIndex || undefined}
                tabIndex={i === pointIndex ? 0 : -1}
                role="button"
                aria-pressed={i === pointIndex}
                aria-label={point.label + "，" + formatValue(point.value)}
                onClick={() => move(i)}
                onKeyDown={(event) => {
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
                  className="tg-chart-hit"
                  x={point.x - model.step / 2}
                  y={y}
                  width={model.step}
                  height={bottom - y}
                />
                {type === "bar" ? (
                  <rect
                    className="tg-chart-bar"
                    x={point.x - model.barWidth / 2}
                    y={Math.min(point.y, model.zero)}
                    height={Math.max(1, Math.abs(point.y - model.zero))}
                    width={model.barWidth}
                    rx={4}
                  />
                ) : (
                  <circle className="tg-chart-dot" cx={point.x} cy={point.y} r={i === pointIndex ? 6 : 3.8} />
                )}
                {point.showLabel && (
                  <text className="tg-chart-axis" x={point.x} y={bottom + 23} textAnchor="middle">
                    {point.label}
                  </text>
                )}
              </g>
            ))}
          </svg>
          <span className="tg-message-chart-sr" role="status">
            {current.label + "：" + formatValue(current.value)}
          </span>
        </>
      )}
    </Glass>
  );
}
