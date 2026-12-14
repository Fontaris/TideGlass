import type { Slot, VNodeChild } from "vue";

export function slotOrProp(slot: Slot | undefined, prop: VNodeChild | undefined): VNodeChild {
  if (slot) {
    const nodes = slot();
    if (nodes.length) return nodes;
  }
  return prop;
}
