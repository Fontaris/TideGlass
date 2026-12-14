import { useEffect, useRef, type ReactNode, type ReactElement } from "react";
import { attachSurface, attachDock } from "@tideglass/core/surfaces";
import { Glass } from "./glass";
export interface DockItem {
  label: string;
  value: string;
  icon?: ReactNode;
}
export interface DockProps {
  items: DockItem[];
  label?: string;
  value?: string;
  onSelect?: (value: string) => void;
}
export function Dock(p: DockProps): ReactElement {
  const bar = useRef<HTMLDivElement>(null);
  const identity = JSON.stringify(p.items.map((i) => i.value));
  useEffect(() => attachDock(bar.current!), [identity]);
  return (
    <div ref={bar} className="tg-dock-host">
      <Glass className="tg-plaque tg-dock" role="group" aria-label={p.label ?? "程序坞"}>
        {p.items.map((item) => (
          <button
            type="button"
            key={item.value}
            aria-label={item.label}
            aria-pressed={item.value === p.value}
            onClick={() => p.onSelect?.(item.value)}
          >
            <span aria-hidden="true">{item.icon ?? item.label.slice(0, 1)}</span>
            <small>{item.label}</small>
          </button>
        ))}
      </Glass>
    </div>
  );
}
export interface PopoverProps {
  label: string;
  title?: string;
  artwork?: string;
  onOpenChange?: (v: boolean) => void;
  children?: ReactNode;
}
export type SharedSurfaceProps = PopoverProps;
function Surface({ modal, ...p }: PopoverProps & { modal: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null),
    box = useRef<HTMLDivElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const latest = useRef(p.onOpenChange);
  useEffect(() => {
    latest.current = p.onOpenChange;
  });
  useEffect(
    () => attachSurface(trigger.current!, modal ? dialog.current! : box.current!, (open) => latest.current?.(open)),
    [modal],
  );
  const body = (
    <Glass className="tg-plaque tg-surface-body">
      {modal && p.artwork && <img className="tg-cover" src={p.artwork} alt="" />}
      <div className="tg-surface-heading">
        <strong>{p.title ?? p.label}</strong>
        <button type="button" data-dismiss="" className="tg-action" aria-label="关闭">
          ×
        </button>
      </div>
      <div className="tg-surface-content">{p.children}</div>
    </Glass>
  );
  return (
    <div className="tg-surface-host">
      <button ref={trigger} className="tg-launch" type="button" aria-haspopup="dialog" aria-expanded="false">
        <Glass className="tg-plaque tg-summary">
          {p.artwork && <img src={p.artwork} alt="" />}
          <strong>{p.label}</strong>
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path d={modal ? "M7 17 17 7M7 7h10v10" : "M5 9l7 7 7-7"} />
          </svg>
        </Glass>
      </button>
      {modal ? (
        <dialog ref={dialog} className="tg-surface-dialog" aria-label={p.title ?? p.label} hidden>
          {body}
        </dialog>
      ) : (
        <div className="tg-bubble" ref={box} role="dialog" aria-label={p.title ?? p.label} hidden>
          {body}
        </div>
      )}
    </div>
  );
}
export function Popover(p: PopoverProps): ReactElement {
  return <Surface {...p} modal={false} />;
}
export function SharedSurface(p: SharedSurfaceProps): ReactElement {
  return <Surface {...p} modal />;
}
