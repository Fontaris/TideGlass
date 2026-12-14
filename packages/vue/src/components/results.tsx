import { defineComponent, type PropType } from "vue";
import { results } from "@tideglass/motion/results";
import { Button } from "./button";
import { Glass } from "./glass";

type ResultState = "success" | "error" | "cancelled";

export function resultMark(state: ResultState) {
  return (
    <Glass class="tg-result-mark" data-tg-lens="" variant="clear" aria-hidden="true">
      <svg viewBox="0 0 96 96" key={state}>
        <path pathLength={1} d={results[state].path} />
      </svg>
    </Glass>
  );
}

export const ResultFeedback = defineComponent({
  name: "ResultFeedback",
  props: {
    state: { type: String as PropType<ResultState>, required: true },
    message: String,
  },
  setup(props) {
    return () => (
      <Glass class="tg-result" data-state={props.state} role="status" aria-atomic="true">
        {resultMark(props.state)}
        <span>{props.message ?? results[props.state].label}</span>
      </Glass>
    );
  },
});

export const RetryState = defineComponent({
  name: "RetryState",
  props: {
    message: { type: String, required: true },
    pending: Boolean,
    retryLabel: { type: String, default: "重试" },
  },
  emits: ["retry"],
  setup(props, { emit }) {
    return () => (
      <Glass class="tg-result" data-state="error">
        {resultMark("error")}
        <span role="status" aria-atomic="true">
          {props.message}
        </span>
        <Button {...{ loading: props.pending, onClick: () => emit("retry") }}>{props.retryLabel}</Button>
      </Glass>
    );
  },
});
