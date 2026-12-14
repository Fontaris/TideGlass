import { useRef, useState, type ReactElement, type ReactNode } from "react";
import type {
  MotionCueOptions,
  FlightOptions,
  RollingNumberOptions,
  ActionOptions,
  FeedbackState,
} from "@tideglass/core/contracts";
import { playCue } from "@tideglass/core/motion-cue";
import { launchDrop } from "@tideglass/core/flight";
import { numberView, rollNumber } from "@tideglass/core/rolling-number";
import { actionTask, actionView, actionGlyph } from "@tideglass/core/action-task";
import { useLayout } from "./internal/layout";
import { PressSurface } from "./gestures";

function useTrigger(trigger: string | number, play: (node: HTMLSpanElement) => (() => void) | undefined) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(trigger);
  useLayout(() => {
    if (Object.is(trigger, previous.current)) return;
    previous.current = trigger;
    if (ref.current) return play(ref.current);
  }, [trigger]);
  return ref;
}

export interface MotionCueProps extends MotionCueOptions {
  children: ReactNode;
}
export function MotionCue({ children, trigger, effect, intensity }: MotionCueProps): ReactElement {
  const node = useTrigger(trigger, (host) => playCue(host, effect, intensity));
  return (
    <span className="tg-motion-anchor" ref={node}>
      {children}
    </span>
  );
}
export interface FlyToTargetProps extends FlightOptions {
  children: ReactNode;
}
export function FlyToTarget({ children, ...props }: FlyToTargetProps): ReactElement {
  const node = useTrigger(props.trigger, (host) => launchDrop(host, props));
  return (
    <span className="tg-motion-anchor" ref={node}>
      {children}
    </span>
  );
}

export type RollingNumberProps = RollingNumberOptions;
export function RollingNumber(props: RollingNumberProps): ReactElement {
  const view = numberView(props);
  const prev = useRef(view),
    node = useRef<HTMLSpanElement>(null);
  useLayout(() => {
    const before = prev.current;
    prev.current = view;
    if (node.current) return rollNumber(node.current, before, view);
  }, [view.text, view.value, view.duration]);
  return (
    <span className="tg-number" ref={node}>
      <span className="tg-sr" aria-live={props.announce ? "polite" : "off"} aria-atomic="true">
        {view.text}
      </span>
      <bdi aria-hidden="true">
        {view.chars.map(({ text, key, digit }) =>
          digit ? (
            <span className="tg-digit" key={key}>
              <span className="tg-reel" data-place={key}>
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
}

export interface ActionButtonProps extends ActionOptions {
  onStateChange?: (state: FeedbackState) => void;
  onActionError?: (error: unknown) => void;
}
export function ActionButton(p: ActionButtonProps): ReactElement {
  const latest = useRef(p),
    task = useRef<ReturnType<typeof actionTask> | null>(null);
  const [state, render] = useState<FeedbackState>("idle");
  useLayout(() => {
    latest.current = p;
  });
  useLayout(() => {
    const runner = actionTask(() => latest.current, render);
    task.current = runner;
    return () => {
      runner.dispose();
      task.current = null;
    };
  }, []);
  const view = actionView(p, state);
  return (
    <PressSurface
      className="tg-action"
      data-state={state}
      disabled={p.disabled}
      aria-disabled={view.blocked || undefined}
      onClick={() => void task.current?.activate()}
    >
      {actionGlyph[state] && (
        <svg key={state} viewBox="0 0 24 24" aria-hidden="true">
          <path pathLength="1" d={actionGlyph[state]} />
        </svg>
      )}
      <span aria-live="polite" aria-atomic="true">
        {view.text}
      </span>
      {view.cancel && <span className="tg-action-cancel">{view.cancel}</span>}
    </PressSurface>
  );
}
