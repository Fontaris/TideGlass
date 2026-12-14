import {
  defineComponent,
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
import { useControllable } from "../internal/controllable";
import { cx } from "@tideglass/core/cx";
import { AHEAD, hide, lock } from "@tideglass/core/modal";
import { useAhead } from "../internal/modal";
import { slotOrProp } from "../internal/nodes";
import { useRefraction } from "../internal/refraction";
import { createSpring } from "@tideglass/motion/spring";
import { dialogOpen } from "@tideglass/motion/tide";

const node = { type: [String, Number, Object, Array] as PropType<VNodeChild> };

export interface DialogProps {
  open?: boolean;
  defaultOpen?: boolean;
  title?: VNodeChild;
  description?: VNodeChild;
  actions?: VNodeChild;
  dismissible?: boolean;
}

export interface Latest {
  open: boolean;
  dismissible: boolean;
  ask(open: boolean): void;
  left(): void;
  drawn(): void;
}

export const Card = defineComponent({
  name: "Card",
  inheritAttrs: false,
  props: {
    dialog: { type: Object as PropType<Ref<HTMLDialogElement | null>>, required: true },
    latest: { type: Object as PropType<{ current: Latest }>, required: true },
    ahead: Boolean,
    open: Boolean,
  },
  setup(props, { attrs, slots }) {
    const cardRef = ref<HTMLDivElement | null>(null);
    const scrimRef = ref<HTMLDivElement | null>(null);
    const shown = { current: null as ((open: boolean) => void) | null };

    onMounted(() => {
      const root = cardRef.value?.closest("dialog");
      if (!root || props.ahead || root.open) return;
      root.toggleAttribute("data-over", root.ownerDocument.querySelector("dialog.lg-dialog[open]") != null);
    });
    useRefraction(cardRef);

    let stop: (() => void) | undefined;
    onMounted(() => {
      const root = (props.dialog.value ?? cardRef.value?.closest("dialog")) as HTMLDialogElement | null;
      const card = cardRef.value;
      const scrim = scrimRef.value;
      const latest = props.latest;
      if (!root || !card || !scrim) return;
      if (!props.ahead && !root.open) root.showModal();
      let leaving = false;
      let gone = false;

      const spring = createSpring(0, ...dialogOpen, (value) => {
        const t = Math.min(1, Math.max(0, value));
        card.style.opacity = String(Math.min(1, t / 0.6));
        card.style.transform = value === 1 ? "" : `scale(${0.88 + 0.12 * value})`;
        scrim.style.opacity = String(t);
        if (leaving && value < 0.02 && !gone) {
          gone = true;
          if (root.open) root.close();
          latest.current.left();
        }
      });

      if (props.ahead) {
        const show = hide(root);
        let step = 0;
        let frame = 0;
        const next = () => {
          if (step === AHEAD) return latest.current.drawn();
          spring.set(++step / AHEAD, true);
          frame = requestAnimationFrame(next);
        };
        frame = requestAnimationFrame(next);
        stop = () => {
          cancelAnimationFrame(frame);
          spring.stop();
          show();
        };
        return;
      }

      const release = lock();
      shown.current = (now) => {
        leaving = !now;
        if (leaving) spring.tune(900, 60);
        else spring.tune(...dialogOpen);
        spring.set(now ? 1 : 0);
      };
      spring.paint();
      shown.current(latest.current.open);

      const cancel = (event: Event) => {
        event.preventDefault();
        if (latest.current.dismissible && latest.current.open) latest.current.ask(false);
      };
      const shut = () => {
        if (gone || root.open) return;
        gone = true;
        if (latest.current.open) latest.current.ask(false);
        latest.current.left();
      };
      const outside = () => latest.current.dismissible && latest.current.open && latest.current.ask(false);
      root.addEventListener("cancel", cancel);
      root.addEventListener("close", shut);
      scrim.addEventListener("click", outside);

      stop = () => {
        shown.current = null;
        gone = true;
        spring.stop();
        root.removeEventListener("cancel", cancel);
        root.removeEventListener("close", shut);
        scrim.removeEventListener("click", outside);
        release();
        if (root.open) root.close();
      };
    });
    onScopeDispose(() => stop?.());

    watch(
      () => props.open,
      (next) => shown.current?.(next),
      { flush: "post" },
    );

    return () => (
      <>
        <div ref={scrimRef} class="lg-dialog-scrim" />
        <div ref={cardRef} class={cx("lg-glass lg-dialog-card", mergeClass(attrs))}>
          {slots.default?.()}
        </div>
      </>
    );
  },
});

export const Dialog = defineComponent({
  name: "Dialog",
  inheritAttrs: false,
  props: {
    open: { type: Boolean as PropType<boolean | undefined>, default: undefined },
    defaultOpen: { type: Boolean, default: false },
    title: node,
    description: node,
    actions: node,
    dismissible: { type: Boolean, default: true },
  },
  emits: ["update:open", "openChange"],
  setup(props, { attrs, slots, emit }) {
    const dialogRef = ref<HTMLDialogElement | null>(null);
    const id = useId();
    const titleId = `${id}-title`;
    const descriptionId = `${id}-description`;
    const [open, setOpen] = useControllable(
      () => props.open,
      props.defaultOpen,
      () => (next: boolean) => {
        emit("update:open", next);
        emit("openChange", next);
      },
    );
    const shown = ref(open.value);
    const [ahead, drawn] = useAhead(dialogRef, () => shown.value, "dialog");
    const latest: { current: Latest } = {
      current: {
        open: open.value,
        dismissible: props.dismissible,
        ask: setOpen,
        left: () => {
          shown.value = false;
        },
        drawn,
      },
    };

    return () => {
      if (open.value && !shown.value) shown.value = true;
      latest.current = {
        open: open.value,
        dismissible: props.dismissible,
        ask: setOpen,
        left: () => {
          shown.value = false;
        },
        drawn,
      };
      const title = slotOrProp(slots.title, props.title);
      const description = slotOrProp(slots.description, props.description);
      const actions = slotOrProp(slots.actions, props.actions);
      return (
        <dialog
          ref={dialogRef}
          role={props.dismissible ? undefined : "alertdialog"}
          aria-labelledby={title == null ? undefined : titleId}
          aria-describedby={description == null ? undefined : descriptionId}
          {...restAttrs(attrs)}
          class={cx("lg-dialog", mergeClass(attrs))}
          style={mergeStyle(attrs)}
        >
          {ahead.value && <Card key="ahead" dialog={dialogRef} latest={latest} ahead open={false} />}
          {shown.value && (
            <Card key="shown" dialog={dialogRef} latest={latest} ahead={false} open={open.value}>
              {title != null && (
                <h2 id={titleId} class="lg-dialog-title">
                  {title}
                </h2>
              )}
              {description != null && (
                <p id={descriptionId} class="lg-dialog-description">
                  {description}
                </p>
              )}
              {slots.default?.()}
              {actions != null && <div class="lg-dialog-actions">{actions}</div>}
            </Card>
          )}
        </dialog>
      );
    };
  },
});
