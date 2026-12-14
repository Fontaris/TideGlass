import type { ReactElement, ReactNode } from "react";
import type {
  VoiceRecorderOptions,
  MessageBubbleOptions,
  MagneticDropOptions,
  LiquidStepsOptions,
  CollectButtonOptions,
  MorphButtonOptions,
  RippleTransitionOptions,
  DissolveOptions,
} from "@tideglass/core/contracts";
import { component } from "./internal/component";
import { voiceRecorder } from "@tideglass/core/voice-recorder";
import { messageBubble, collectButton, morphButton } from "@tideglass/core/messages";
import { magneticDrop } from "@tideglass/core/magnetic-drop";
import { liquidSteps } from "@tideglass/core/steps";
import { rippleTransition, dissolve } from "@tideglass/core/transitions";

export type VoiceRecorderProps = VoiceRecorderOptions;
export const VoiceRecorder: (props: VoiceRecorderProps) => ReactElement = component(voiceRecorder);

export type MessageBubbleProps = MessageBubbleOptions;
export const MessageBubble: (props: MessageBubbleProps) => ReactElement = component(messageBubble);

export type MagneticDropProps = MagneticDropOptions;
export const MagneticDrop: (props: MagneticDropProps) => ReactElement = component(magneticDrop);

export type LiquidStepsProps = LiquidStepsOptions;
export const LiquidSteps: (props: LiquidStepsProps) => ReactElement = component(liquidSteps);

export type CollectButtonProps = CollectButtonOptions;
export const CollectButton: (props: CollectButtonProps) => ReactElement = component(collectButton);

export type MorphButtonProps = MorphButtonOptions;
export const MorphButton: (props: MorphButtonProps) => ReactElement = component(morphButton);

export type RippleTransitionProps = RippleTransitionOptions & { children?: ReactNode };
export const RippleTransition: (props: RippleTransitionProps) => ReactElement = component(rippleTransition);

export type DissolveProps = DissolveOptions & { children?: ReactNode };
export const Dissolve: (props: DissolveProps) => ReactElement = component(dissolve);
