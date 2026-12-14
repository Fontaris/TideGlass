import { createElement, useId, useRef, useState, useCallback, type ReactElement, type ReactNode } from "react";
import type { Bindings, Component, View } from "@tideglass/core/component";
import { useLayout } from "./layout";
import { Glass } from "../glass";
import { PressSurface } from "../gestures";

const parts: Pick<View<unknown, unknown, ReactElement>, "h" | "glass" | "press"> = {
  h: (tag, { class: className, ...attrs }, ...children) => createElement(tag, { ...attrs, className }, ...children),
  glass: ({ class: className, ...attrs }, ...children) =>
    createElement(Glass, { ...attrs, className: className as string }, ...children),
  press: ({ class: className, ...attrs }, ...children) =>
    createElement(PressSurface, { ...attrs, className: className as string }, ...children),
};
export function component<P extends object, S extends object>(
  spec: Component<P, S>,
): (props: P & { children?: ReactNode }) => ReactElement {
  function Bound(p: P & { children?: ReactNode }): ReactElement {
    const [state, update] = useState(() => spec.initial(p));
    const set = useCallback((patch: Partial<S>) => update((old) => ({ ...old, ...patch })), []);
    const root = useRef<HTMLDivElement>(null);
    const latest = useRef({ p, state });
    const bindings = useRef<Bindings | undefined>(undefined);
    const id = useId();
    useLayout(() => {
      latest.current = { p, state };
    });
    useLayout(() => {
      if (!root.current || !spec.mount) return;
      const client = spec.mount(root.current, () => latest.current, set);
      bindings.current = client;
      return () => {
        bindings.current = undefined;
        client.dispose();
      };
    }, [set]);
    useLayout(() => bindings.current?.sync?.());
    return (
      <div ref={root} className="tg-feature" data-feature={spec.name}>
        {spec.render({ ...parts, id, p, state, set, slot: <>{p.children}</> })}
      </div>
    );
  }
  Bound.displayName = spec.name;
  return Bound;
}
