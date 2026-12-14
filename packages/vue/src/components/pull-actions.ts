import type { ModelProps } from "./models";
import type { DefineComponent } from "vue";
import type { FloatingMenuOptions, LiquidBadgeOptions, SwipeConfirmOptions } from "../contracts";
import { component } from "../internal/component";
import { floatingMenu } from "@tideglass/core/floating-menu";
import { liquidBadge, swipeConfirm } from "@tideglass/core/pull-actions";

export const FloatingMenu: DefineComponent<ModelProps<FloatingMenuOptions>> = component(
  floatingMenu,
  ["items", "label", "disabled", "open"],
  ["onSelect", "onOpenChange"],
);

export const LiquidBadge: DefineComponent<ModelProps<LiquidBadgeOptions>> = component(
  liquidBadge,
  ["count", "label", "disabled", "threshold"],
  ["onDismiss"],
);

export const SwipeConfirm: DefineComponent<ModelProps<SwipeConfirmOptions>> = component(
  swipeConfirm,
  ["label", "successLabel", "disabled", "threshold"],
  ["onConfirm"],
);
