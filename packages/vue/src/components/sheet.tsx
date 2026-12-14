import {
  computed,
  defineComponent,
  h,
  onMounted,
  onScopeDispose,
  ref,
  useId,
  watch,
  type PropType,
  type Ref,
  type VNodeChild,
} from "vue";

import { mergeClass, mergeStyle, restAttrs } from "../internal/attrs";
import { useAhead } from "../internal/modal";
import { slotOrProp } from "../internal/nodes";
import { useControllable } from "../internal/controllable";
import { useRefraction } from "../internal/refraction";
import { ScrollEdges } from "../internal/scroll";
import { attachSheet, type SheetController, type SheetState } from "@tideglass/core/sheet";
import { Button } from "./button";

export type SheetSnapPoint = number | string;

export interface SheetProps {
  open?: boolean;
  defaultOpen?: boolean;
  snapPoints?: SheetSnapPoint[];
  activeSnapPoint?: SheetSnapPoint | null;
  dismissible?: boolean;
  fadeFromIndex?: number;
  handle?: boolean;
  title?: VNodeChild;
  closeButton?: boolean;
  action?: VNodeChild;
  fullWidth?: boolean;
}

interface SheetBridge {
  dialog: Ref<HTMLDialogElement | null>;
  latest: { current: SheetState };
}

const closeIcon = () => (
  <svg
    viewBox="0 0 16 16"
    width="16"
    height="16"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    aria-hidden="true"
  >
    <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
  </svg>
);

const SheetPanel = defineComponent({
  name: "SheetPanel",
  inheritAttrs: false,
  props: {
    bridge: { type: Object as PropType<SheetBridge>, required: true },
    ahead: Boolean,
    open: Boolean,
    active: { type: [Number, String] as PropType<SheetSnapPoint | null>, default: undefined },
    points: { type: String, default: "" },
    handle: Boolean,
    fullWidth: Boolean,
    title: { type: [String, Number, Object, Array, Boolean] as PropType<VNodeChild | null>, default: null },
    titleId: { type: String, required: true },
    closeButton: Boolean,
    action: { type: [String, Number, Object, Array, Boolean] as PropType<VNodeChild | null>, default: null },
  },
  setup(props, { slots }) {
    const panelRef = ref<HTMLDivElement | null>(null);
    const scrimRef = ref<HTMLDivElement | null>(null);
    const bodyRef = ref<HTMLDivElement | null>(null);
    const sheet = { current: null as SheetController | null };
    useRefraction(panelRef, false, false);

    let stop: (() => void) | undefined;
    onMounted(() => {
      const root = props.bridge.dialog.value;
      const panel = panelRef.value;
      const scrim = scrimRef.value;
      if (!root || !panel || !scrim) return;
      stop = attachSheet(root, panel, scrim, props.bridge.latest, sheet, props.ahead);
      sheet.current?.settle();
    });
    onScopeDispose(() => stop?.());

    watch(
      () => [props.open, props.active, props.points] as const,
      () => sheet.current?.settle(),
      { flush: "post" },
    );

    return () => {
      const resizes = !props.ahead && props.points.includes(",");
      const title = props.title;
      const action = props.action;
      return (
        <>
          <div ref={scrimRef} class="lg-sheet-scrim" />
          <div ref={panelRef} class="lg-glass lg-sheet-panel" data-full-width={props.fullWidth ? "" : undefined}>
            {props.handle && !resizes && <div class="lg-sheet-handle" aria-hidden="true" />}
            <div class="lg-scroll lg-sheet-scroll">
              <div ref={bodyRef} class="lg-sheet-body">
                {slots.default?.()}
              </div>
              {!props.ahead && (
                <ScrollEdges
                  view={bodyRef as Ref<HTMLElement | null>}
                  bar={title != null || props.closeButton || action != null}
                />
              )}
            </div>
            {}
            {props.handle && resizes && (
              <button type="button" class="lg-sheet-handle" aria-label="Resize" onClick={() => sheet.current?.next()} />
            )}
            {!props.ahead && (title != null || props.closeButton || action != null) && (
              <div class="lg-sheet-bar">
                {title != null && (
                  <h2 id={props.titleId} class="lg-sheet-title">
                    {title}
                  </h2>
                )}
                {props.closeButton &&
                  h(Button, {
                    class: "lg-sheet-close",
                    "data-side": action != null ? "near" : "far",
                    "aria-label": "Close",
                    icon: closeIcon(),
                    onClick: () => props.bridge.latest.current.open && props.bridge.latest.current.ask(false),
                  })}
                {action != null && <div class="lg-sheet-action">{action}</div>}
              </div>
            )}
          </div>
        </>
      );
    };
  },
});

export const Sheet = defineComponent({
  name: "Sheet",
  inheritAttrs: false,
  props: {
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    snapPoints: Array as PropType<SheetSnapPoint[]>,
    activeSnapPoint: { type: [Number, String] as PropType<SheetSnapPoint | null>, default: undefined },
    dismissible: { type: Boolean, default: true },
    fadeFromIndex: Number,
    handle: { type: Boolean, default: true },
    title: { type: [String, Number, Object, Array, Boolean] as PropType<VNodeChild> },
    closeButton: { type: Boolean, default: false },
    action: { type: [String, Number, Object, Array, Boolean] as PropType<VNodeChild> },
    fullWidth: { type: Boolean, default: false },
  },
  emits: ["update:open", "openChange", "update:activeSnapPoint", "activeSnapPointChange"],
  setup(props, { attrs, slots, emit }) {
    const dialogRef = ref<HTMLDialogElement | null>(null);
    const [open, setOpen] = useControllable(
      () => props.open,
      props.defaultOpen ?? false,
      () => (next: boolean) => {
        emit("update:open", next);
        emit("openChange", next);
      },
    );
    const alive = ref(open.value);
    watch(
      open,
      (isOpen) => {
        if (isOpen) alive.value = true;
      },
      { flush: "sync" },
    );
    const shown = computed(() => open.value || alive.value);
    const [ahead, drawn] = useAhead(dialogRef, () => shown.value, "sheet");
    const titleId = useId();
    const latest: { current: SheetState } = {
      current: null as unknown as SheetState,
    };
    const bridge: SheetBridge = { dialog: dialogRef, latest };

    return () => {
      const title = slotOrProp(slots.title, props.title);
      const action = slotOrProp(slots.action, props.action);
      const labelledBy = title != null && shown.value && attrs["aria-label"] === undefined ? titleId : undefined;
      latest.current = {
        open: open.value,
        snapPoints: props.snapPoints,
        activeSnapPoint: props.activeSnapPoint,
        fadeFromIndex: props.fadeFromIndex,
        setActiveSnapPoint(next) {
          emit("update:activeSnapPoint", next);
          emit("activeSnapPointChange", next);
        },
        dismissible: props.dismissible,
        ask: setOpen,
        left: () => {
          alive.value = false;
        },
        drawn,
      };

      return (
        <dialog
          ref={dialogRef}
          aria-labelledby={labelledBy}
          {...restAttrs(attrs)}
          class={mergeClass(attrs, "lg-sheet")}
          style={mergeStyle(attrs)}
        >
          {(shown.value || ahead.value) && (
            <SheetPanel
              key={shown.value ? "shown" : "ahead"}
              bridge={bridge}
              ahead={!shown.value}
              open={open.value}
              active={props.activeSnapPoint}
              points={props.snapPoints?.join() ?? ""}
              handle={props.handle}
              fullWidth={props.fullWidth}
              title={shown.value ? title : null}
              titleId={titleId}
              closeButton={props.closeButton}
              action={shown.value ? action : null}
            >
              {shown.value ? slots.default?.() : null}
            </SheetPanel>
          )}
        </dialog>
      );
    };
  },
});
