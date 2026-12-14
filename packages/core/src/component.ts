type Attrs = Record<string, unknown>;
type NodeChild<T> = T | string | number | undefined | null | false;
export type ElementBuilder<T> = (tag: string, attrs: Attrs, ...children: NodeChild<T>[]) => T;
type SurfaceBuilder<T> = (attrs: Attrs, ...children: NodeChild<T>[]) => T;
interface Snapshot<P, S> {
  p: P;
  state: S;
}
export interface View<P, S, T> extends Snapshot<P, S> {
  h: ElementBuilder<T>;
  glass: SurfaceBuilder<T>;
  press: SurfaceBuilder<T>;
  id: string;
  slot: T;
  set: (patch: Partial<S>) => void;
}
export interface Bindings {
  sync?: () => void;
  dispose: () => void;
}
export interface Component<P, S> {
  name: string;
  initial: (props: P) => S;
  render<T>(view: View<P, S, T>): T;
  mount?: (root: HTMLElement, read: () => Snapshot<P, S>, set: (patch: Partial<S>) => void) => Bindings;
}
export const bounded = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
export const percent = (value: number) => bounded(value, 0, 100);
export function listen() {
  const events = new AbortController();
  return { signal: events.signal, dispose: () => events.abort() };
}
