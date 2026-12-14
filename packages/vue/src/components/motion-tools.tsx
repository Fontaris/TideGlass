import { computed, defineComponent, onScopeDispose, ref, watch, type PropType } from "vue";
import type { CueEffect, FeedbackState, ActionOptions } from "../contracts";
import { playCue } from "@tideglass/core/motion-cue";
import { launchDrop } from "@tideglass/core/flight";
import { numberView, rollNumber } from "@tideglass/core/rolling-number";
import { actionTask, actionView, actionGlyph } from "@tideglass/core/action-task";
import { PressSurface } from "./gestures";

function useTrigger(trigger: () => string | number, play: (node: HTMLSpanElement) => (() => void) | undefined) {
  const node = ref<HTMLSpanElement>();
  watch(
    trigger,
    (_, __, cleanup) => {
      const stop = node.value && play(node.value);
      if (stop) cleanup(stop);
    },
    { flush: "post" },
  );
  return node;
}

export const MotionCue = defineComponent({
  name: "MotionCue",
  props: {
    trigger: { type: [String, Number], required: true },
    effect: String as PropType<CueEffect>,
    intensity: Number,
  },
  setup(p, { slots }) {
    const node = useTrigger(
      () => p.trigger,
      (host) => playCue(host, p.effect, p.intensity),
    );
    return () => (
      <span class="tg-motion-anchor" ref={node}>
        {slots.default?.()}
      </span>
    );
  },
});
export const FlyToTarget = defineComponent({
  name: "FlyToTarget",
  props: {
    trigger: { type: [String, Number], required: true },
    targetId: { type: String, required: true },
    size: Number,
    duration: Number,
  },
  setup(p, { slots }) {
    const node = useTrigger(
      () => p.trigger,
      (host) => launchDrop(host, p),
    );
    return () => (
      <span class="tg-motion-anchor" ref={node}>
        {slots.default?.()}
      </span>
    );
  },
});

export const RollingNumber = defineComponent({
  name: "RollingNumber",
  props: {
    value: { type: Number, required: true },
    locale: String,
    decimals: Number,
    duration: Number,
    grouping: { type: Boolean, default: true },
    announce: Boolean,
  },
  setup(p) {
    const node = ref<HTMLSpanElement>();
    const view = computed(() => numberView(p));
    watch(
      view,
      (to, from, cleanup) => {
        const stop = node.value && rollNumber(node.value, from, to);
        if (stop) cleanup(stop);
      },
      { flush: "post" },
    );
    return () => (
      <span class="tg-number" ref={node}>
        <span class="tg-sr" aria-live={p.announce ? "polite" : "off"} aria-atomic="true">
          {view.value.text}
        </span>
        <bdi aria-hidden="true">
          {view.value.chars.map(({ text, key, digit }) =>
            digit ? (
              <span class="tg-digit" key={key}>
                <span class="tg-reel" data-place={key}>
                  {text}
                </span>
              </span>
            ) : (
              <span key={key}>{text}</span>
            ),
          )}
        </bdi>
      </span>
    );
  },
});

export const ActionButton = defineComponent({
  name: "ActionButton",
  props: {
    action: { type: Function as PropType<ActionOptions["action"]>, required: true },
    label: { type: String, required: true },
    pendingLabel: String,
    successLabel: String,
    retryLabel: String,
    cancelledLabel: String,
    cancelLabel: String,
    cancelable: Boolean,
    disabled: Boolean,
    successDuration: Number,
  },
  emits: { stateChange: (_s: FeedbackState) => true, actionError: (_error: unknown) => true },
  setup(p, { emit }) {
    const state = ref<FeedbackState>("idle");
    const task = actionTask(
      () => ({
        ...p,
        onStateChange: (s) => emit("stateChange", s),
        onActionError: (error) => emit("actionError", error),
      }),
      (s) => (state.value = s),
    );
    onScopeDispose(task.dispose);
    return () => {
      const view = actionView(p, state.value);
      const path = actionGlyph[state.value];
      return (
        <PressSurface
          class="tg-action"
          data-state={state.value}
          disabled={p.disabled}
          aria-disabled={view.blocked || undefined}
          onClick={() => void task.activate()}
        >
          {path && (
            <svg key={state.value} viewBox="0 0 24 24" aria-hidden="true">
              <path pathLength="1" d={path} />
            </svg>
          )}
          <span aria-live="polite" aria-atomic="true">
            {view.text}
          </span>
          {view.cancel && <span class="tg-action-cancel">{view.cancel}</span>}
        </PressSurface>
      );
    };
  },
});
