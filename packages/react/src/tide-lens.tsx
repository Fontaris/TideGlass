import { useEffect, useRef, type ReactElement, type ReactNode } from "react";
import { tether } from "@tideglass/motion/tide";
import { Glass } from "./glass";

export interface TideLensProps {
  label: string;
  children?: ReactNode;
}
export function TideLens({ label, children }: TideLensProps): ReactElement {
  const node = useRef<HTMLDivElement>(null);
  useEffect(() => tether(node.current!), []);
  return (
    <div className="tg-tether" role="button" aria-label={label} tabIndex={0} ref={node}>
      <Glass className="tg-lens" interactive variant="clear">
        {children}
      </Glass>
    </div>
  );
}
