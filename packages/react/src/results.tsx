import type { ReactElement } from "react";
import { results } from "@tideglass/motion/results";
import { Button } from "./button";
import { Glass } from "./glass";

export interface ResultFeedbackProps {
  state: "success" | "error" | "cancelled";
  message?: string;
}

export function ResultMark({ state }: ResultFeedbackProps): ReactElement {
  return (
    <Glass className="tg-result-mark" data-tg-lens="" variant="clear" aria-hidden="true">
      <svg viewBox="0 0 96 96" key={state}>
        <path pathLength={1} d={results[state].path} />
      </svg>
    </Glass>
  );
}

export function ResultFeedback({ state, message }: ResultFeedbackProps): ReactElement {
  return (
    <Glass className="tg-result" data-state={state} role="status" aria-atomic="true">
      <ResultMark state={state} />
      <span>{message ?? results[state].label}</span>
    </Glass>
  );
}

export interface RetryStateProps {
  message: string;
  pending?: boolean;
  retryLabel?: string;
  onRetry: () => void;
}

export function RetryState({ message, pending, retryLabel = "重试", onRetry }: RetryStateProps): ReactElement {
  return (
    <Glass className="tg-result" data-state="error">
      <ResultMark state="error" />
      <span role="status" aria-atomic="true">
        {message}
      </span>
      <Button loading={pending} onClick={onRetry}>
        {retryLabel}
      </Button>
    </Glass>
  );
}
