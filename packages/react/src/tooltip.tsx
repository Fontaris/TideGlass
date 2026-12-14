import { useId, useRef, type ReactElement, type ReactNode } from "react";
import { attachTooltip } from "@tideglass/core/tooltip";
import { useLayout } from "./internal/layout";
import { Glass } from "./glass";

export interface TooltipProps {
  text: string;
  delay?: number;
  children: ReactNode;
}
export function Tooltip({ text, delay = 420, children }: TooltipProps): ReactElement {
  const host = useRef<HTMLDivElement>(null),
    panel = useRef<HTMLDivElement>(null),
    id = useId();
  useLayout(() => attachTooltip(host.current!, panel.current!, delay), [delay]);
  return (
    <div ref={host} className="tg-tip-host">
      {children}
      <div ref={panel} id={id} role="tooltip" className="tg-floating tg-tip" hidden>
        <Glass className="tg-plaque tg-tip-text">{text}</Glass>
      </div>
    </div>
  );
}
