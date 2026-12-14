import { useRef, type ReactElement, type ReactNode } from "react";
import { Glass } from "./glass";
import { useControllable } from "./internal/controllable";
import { attachPageScrub, pageDirection } from "@tideglass/core/carousel";
import { useLayout } from "./internal/layout";
import { pageWindow, badgeText } from "@tideglass/motion/widgets";
import { SymbolIcon } from "./internal/symbol-icon";

export interface PageControlProps {
  value?: number;
  defaultValue?: number;
  count: number;
  label?: string;
  onValueChange?: (value: number) => void;
}

export function PageControl(p: PageControlProps): ReactElement {
  const [current, set] = useControllable(p.value, p.defaultValue ?? 1, p.onValueChange);
  const { count, page, dots } = pageWindow(p.count, current);
  const node = useRef<HTMLDivElement>(null);
  const latest = useRef({ page, count, set });
  useLayout(() => {
    latest.current = { page, count, set };
  });
  useLayout(() => attachPageScrub(node.current!, () => latest.current), []);
  const move = (event: { key: string; preventDefault(): void; currentTarget: EventTarget | null }) => {
    const next = pageDirection(node.current!, event.key, page, count);
    if (next === undefined) return;
    event.preventDefault();
    const group = event.currentTarget as HTMLElement;
    set(next);
    queueMicrotask(() => group.querySelector<HTMLButtonElement>('[aria-current="page"]')?.focus());
  };
  return (
    <Glass ref={node} className="tg-plaque tg-pages" role="group" aria-label={p.label ?? "分页"} onKeyDown={move}>
      {dots.map((i) => (
        <button
          type="button"
          key={i}
          data-page={i}
          aria-current={i === page ? "page" : undefined}
          aria-label={"第 " + i + " 页，共 " + count + " 页"}
          tabIndex={i === page ? 0 : -1}
          onClick={() => {
            if (i !== page) set(i);
          }}
        >
          <span />
        </button>
      ))}
    </Glass>
  );
}

export interface CardProps {
  title: string;
  subtitle?: string;
  cover?: string;
  coverAlt?: string;
  children?: ReactNode;
}

export function Card(p: CardProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-card" role="group" aria-label={p.title}>
      {p.cover && <img src={p.cover} alt={p.coverAlt ?? ""} />}
      <div className="tg-card-body">
        <strong>{p.title}</strong>
        {p.subtitle && <span>{p.subtitle}</span>}
        {p.children}
      </div>
    </Glass>
  );
}

export interface AccordionProps {
  title: string;
  defaultOpen?: boolean;
  open?: boolean;
  onOpenChange?: (value: boolean) => void;
  children?: ReactNode;
}

export function Accordion(p: AccordionProps): ReactElement {
  const [expanded, toggle] = useControllable(p.open, p.defaultOpen ?? false, p.onOpenChange);
  return (
    <Glass className="tg-plaque tg-fold">
      <button type="button" aria-expanded={expanded} onClick={() => toggle(!expanded)}>
        {p.title}
        <SymbolIcon name="arrow" />
      </button>
      <div className="tg-fold-track" aria-hidden={!expanded} inert={!expanded}>
        <div className="tg-fold-clip">
          <div className="tg-fold-body">{p.children}</div>
        </div>
      </div>
    </Glass>
  );
}

export interface BadgeProps {
  value?: number;
  max?: number;
  showZero?: boolean;
  label?: string;
}

export function Badge(p: BadgeProps): ReactElement | null {
  const text = badgeText(p.value, p.max ?? 99, !!p.showZero);
  if (text === "") return null;
  return (
    <span
      className="tg-badge"
      data-dot={text === null ? "true" : undefined}
      aria-hidden={text === null && !p.label ? true : undefined}
      role={p.label ? "img" : undefined}
      aria-label={p.label}
    >
      {text}
    </span>
  );
}

export interface BannerProps {
  message: string;
  dismissible?: boolean;
  onDismiss?: () => void;
}

export function Banner(p: BannerProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-banner">
      <SymbolIcon name="info" />
      <span role="status">{p.message}</span>
      {p.dismissible && (
        <button type="button" aria-label="关闭提示" className="tg-action" onClick={() => p.onDismiss?.()}>
          <SymbolIcon name="close" />
        </button>
      )}
    </Glass>
  );
}
