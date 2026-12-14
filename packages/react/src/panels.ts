import type { ReactElement, ReactNode } from "react";
import type {
  NotificationCenterOptions,
  SharePanelOptions,
  FloatingWindowOptions,
  CollapsingHeaderOptions,
  LockScreenOptions,
  CommandPaletteOptions,
} from "@tideglass/core/contracts";
import { component } from "./internal/component";
import { notificationCenter } from "@tideglass/core/notices";
import { sharePanel } from "@tideglass/core/share-panel";
import { floatingWindow } from "@tideglass/core/floating-window";
import { collapsingHeader } from "@tideglass/core/collapsing-header";
import { lockScreen } from "@tideglass/core/lock-screen";
import { commandPalette } from "@tideglass/core/command-palette";

export type NotificationCenterProps = NotificationCenterOptions;
export const NotificationCenter: (props: NotificationCenterProps) => ReactElement = component(notificationCenter);

export type SharePanelProps = SharePanelOptions;
export const SharePanel: (props: SharePanelProps) => ReactElement = component(sharePanel);

export type FloatingWindowProps = FloatingWindowOptions & { children?: ReactNode };
export const FloatingWindow: (props: FloatingWindowProps) => ReactElement = component(floatingWindow);

export type CollapsingHeaderProps = CollapsingHeaderOptions & { children?: ReactNode };
export const CollapsingHeader: (props: CollapsingHeaderProps) => ReactElement = component(collapsingHeader);

export type LockScreenProps = LockScreenOptions;
export const LockScreen: (props: LockScreenProps) => ReactElement = component(lockScreen);

export type CommandPaletteProps = CommandPaletteOptions;
export const CommandPalette: (props: CommandPaletteProps) => ReactElement = component(commandPalette);
