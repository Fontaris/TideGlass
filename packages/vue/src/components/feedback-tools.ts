import type { ModelProps } from "./models";
import type { DefineComponent } from "vue";
import type {
  VoiceRecorderOptions,
  MessageBubbleOptions,
  MagneticDropOptions,
  LiquidStepsOptions,
  CollectButtonOptions,
  MorphButtonOptions,
  RippleTransitionOptions,
  DissolveOptions,
} from "../contracts";
import { component } from "../internal/component";
import { voiceRecorder } from "@tideglass/core/voice-recorder";
import { messageBubble, collectButton, morphButton } from "@tideglass/core/messages";
import { magneticDrop } from "@tideglass/core/magnetic-drop";
import { liquidSteps } from "@tideglass/core/steps";
import { rippleTransition, dissolve } from "@tideglass/core/transitions";

export const VoiceRecorder: DefineComponent<ModelProps<VoiceRecorderOptions>> = component(
  voiceRecorder,
  ["label", "disabled", "levels", "maxSeconds"],
  ["onStart", "onFinish", "onCancel"],
);

export const MessageBubble: DefineComponent<ModelProps<MessageBubbleOptions>> = component(
  messageBubble,
  ["text", "side", "status", "replayKey"],
  ["onRetry"],
);

export const MagneticDrop: DefineComponent<ModelProps<MagneticDropOptions>> = component(
  magneticDrop,
  ["label", "targetLabel", "disabled"],
  ["onDrop"],
);

export const LiquidSteps: DefineComponent<ModelProps<LiquidStepsOptions>> = component(
  liquidSteps,
  ["items", "value", "label"],
  ["onValueChange"],
);

export const CollectButton: DefineComponent<ModelProps<CollectButtonOptions>> = component(
  collectButton,
  ["checked", "defaultChecked", "disabled", "label"],
  ["onCheckedChange"],
);

export const MorphButton: DefineComponent<ModelProps<MorphButtonOptions>> = component(
  morphButton,
  ["value", "label", "disabled"],
  ["onValueChange"],
);

export const RippleTransition: DefineComponent<ModelProps<RippleTransitionOptions>> = component(
  rippleTransition,
  ["trigger", "x", "y", "duration"],
  ["onFinish"],
);

export const Dissolve: DefineComponent<ModelProps<DissolveOptions>> = component(
  dissolve,
  ["hidden", "duration"],
  ["onFinish"],
);
