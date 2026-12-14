import type { ModelProps } from "./models";
import type { DefineComponent } from "vue";
import type {
  NotificationCenterOptions,
  SharePanelOptions,
  FloatingWindowOptions,
  CollapsingHeaderOptions,
  LockScreenOptions,
  CommandPaletteOptions,
} from "../contracts";
import { component } from "../internal/component";
import { notificationCenter } from "@tideglass/core/notices";
import { sharePanel } from "@tideglass/core/share-panel";
import { floatingWindow } from "@tideglass/core/floating-window";
import { collapsingHeader } from "@tideglass/core/collapsing-header";
import { lockScreen } from "@tideglass/core/lock-screen";
import { commandPalette } from "@tideglass/core/command-palette";

export const NotificationCenter: DefineComponent<ModelProps<NotificationCenterOptions>> = component(
  notificationCenter,
  ["items", "label", "defaultExpanded"],
  ["onDismiss", "onClear", "onSelect"],
);

export const SharePanel: DefineComponent<ModelProps<SharePanelOptions>> = component(
  sharePanel,
  ["title", "detail", "contacts", "actions", "label", "open"],
  ["onOpenChange", "onSelect"],
);

export const FloatingWindow: DefineComponent<ModelProps<FloatingWindowOptions>> = component(
  floatingWindow,
  ["title", "defaultMinimized"],
  ["onMinimizeChange", "onClose"],
);

export const CollapsingHeader: DefineComponent<ModelProps<CollapsingHeaderOptions>> = component(
  collapsingHeader,
  ["title", "subtitle", "height", "actionLabel"],
  ["onAction"],
);

export const LockScreen: DefineComponent<ModelProps<LockScreenOptions>> = component(
  lockScreen,
  ["time", "date", "track", "artist", "playing", "notifications"],
  ["onAction", "onSelect"],
);

export const CommandPalette: DefineComponent<ModelProps<CommandPaletteOptions>> = component(
  commandPalette,
  ["items", "label", "placeholder", "open", "shortcut"],
  ["onOpenChange", "onSelect"],
);
