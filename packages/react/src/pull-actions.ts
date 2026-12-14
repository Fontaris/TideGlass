import type { ReactElement, ReactNode } from "react";
import type { FloatingMenuOptions, LiquidBadgeOptions, SwipeConfirmOptions } from "@tideglass/core/contracts";
import { component } from "./internal/component";
import { floatingMenu } from "@tideglass/core/floating-menu";
import { liquidBadge, swipeConfirm } from "@tideglass/core/pull-actions";

export type FloatingMenuProps = FloatingMenuOptions;
export const FloatingMenu: (props: FloatingMenuProps) => ReactElement = component(floatingMenu);

export type LiquidBadgeProps = LiquidBadgeOptions & { children?: ReactNode };
export const LiquidBadge: (props: LiquidBadgeProps) => ReactElement = component(liquidBadge);

export type SwipeConfirmProps = SwipeConfirmOptions;
export const SwipeConfirm: (props: SwipeConfirmProps) => ReactElement = component(swipeConfirm);
