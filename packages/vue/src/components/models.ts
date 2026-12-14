export type ModelProps<P> = P & {
  [K in keyof P as K extends "onValueChange"
    ? "onUpdate:value"
    : K extends "onCheckedChange"
      ? "onUpdate:checked"
      : K extends "onOpenChange"
        ? "onUpdate:open"
        : never]?: P[K];
};
