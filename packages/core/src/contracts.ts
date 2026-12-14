export interface TabItem {
  value: string;
  label: string;
  disabled?: boolean;
}
export type TransferState =
  | "ready"
  | "queued"
  | "uploading"
  | "pausing"
  | "paused"
  | "verifying"
  | "success"
  | "error"
  | "cancelled";
export type TransferAction = "start" | "pause" | "resume" | "cancel" | "retry" | "remove";
export interface TransferInfo {
  name: string;
  state: TransferState;
  value?: number;
  bytes?: number;
  message?: string;
}
export interface TransferRecord extends TransferInfo {
  id: string;
  file: File;
}
export interface FileRejection {
  file: File;
  reason: "type" | "size" | "limit" | "duplicate";
}
export interface UploadControls {
  signal: AbortSignal;
  progress: (percent: number) => void;
  verifying: () => void;
  checkpoint: () => Promise<void>;
}
export type UploadHandler = (file: File, controls: UploadControls) => Promise<void>;
export interface UploadOptions {
  upload: UploadHandler;
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  concurrency?: number;
  autoStart?: boolean;
  pausable?: boolean;
  disabled?: boolean;
  defaultFiles?: readonly File[];
  label?: string;
}

export interface FilterItem {
  value: string;
  label: string;
  disabled?: boolean;
  count?: number;
}
export interface SelectionOptions {
  value?: readonly string[];
  defaultValue?: readonly string[];
  label?: string;
  disabled?: boolean;
  limit?: number;
}
export type DismissReason = "close" | "timeout";

export type FeedbackState = "idle" | "pending" | "success" | "error" | "cancelled";
export type FeedbackLayout = "badge" | "inline" | "icon";
export interface FeedbackOptions {
  state: FeedbackState;
  label?: string;
  layout?: FeedbackLayout;
  replayKey?: number | string;
  paused?: boolean;
}

export type ReactionSymbol = "heart" | "star" | "bookmark";
export type DownloadState = "idle" | "downloading" | "paused" | "verifying" | "success" | "error" | "cancelled";
export type DownloadAction = "start" | "pause" | "resume" | "retry" | "open";

export type CueEffect = "bounce" | "shake" | "pulse" | "lift" | "wiggle" | "squish";
export interface MotionCueOptions {
  trigger: string | number;
  effect?: CueEffect;
  intensity?: number;
}
export interface RollingNumberOptions {
  value: number;
  locale?: string;
  decimals?: number;
  grouping?: boolean;
  duration?: number;
  announce?: boolean;
}
export interface FlightOptions {
  trigger: string | number;
  targetId: string;
  duration?: number;
  size?: number;
}
export interface ActionOptions {
  label: string;
  action: (signal: AbortSignal) => Promise<unknown>;
  pendingLabel?: string;
  successLabel?: string;
  retryLabel?: string;
  cancelledLabel?: string;
  cancelLabel?: string;
  cancelable?: boolean;
  disabled?: boolean;
  successDuration?: number;
}

export type ControlPanelLayout = "ios18" | "ios26" | "compact";
export type ControlPage = "favorites" | "media" | "home" | "connections";
export type ControlAction =
  | "camera"
  | "selfie"
  | "video"
  | "portrait"
  | "scanner"
  | "timer"
  | "calculator"
  | "power"
  | "remote";

export interface ControlSettings {
  brightness: number;
  volume: number;
  wifi: boolean;
  focus: boolean;
  focusMode?: "勿扰模式" | "个人" | "工作" | "睡眠";
  airplane?: boolean;
  cellular?: boolean;
  bluetooth?: boolean;
  airdrop?: boolean;
  hotspot?: boolean;
  vpn?: boolean;
  rotationLock?: boolean;
  mirror?: boolean;
  flashlight?: boolean;
  recording?: boolean;
  lowPower?: boolean;
  hearing?: boolean;
  silent?: boolean;
  darkMode?: boolean;
  nightShift?: boolean;
  trueTone?: boolean;
  playing?: boolean;
  track?: number;
  position?: number;
  speaker?: boolean;
  living?: boolean;
  desk?: boolean;
  fan?: boolean;
  bedroom?: boolean;
}

export type QuickIcon =
  | "camera"
  | "photo"
  | "pencil"
  | "send"
  | "plus"
  | "link"
  | "copy"
  | "share"
  | "save"
  | "music"
  | "search"
  | "star"
  | "bell"
  | "folder"
  | "mail"
  | "heart"
  | "trash"
  | "person"
  | "settings";
export interface QuickAction {
  id: string;
  label: string;
  icon?: QuickIcon;
  disabled?: boolean;
}
export interface FloatingMenuOptions {
  open?: boolean;
  items: readonly QuickAction[];
  label?: string;
  disabled?: boolean;
  onSelect?: (id: string) => void;
  onOpenChange?: (open: boolean) => void;
}
export interface LiquidBadgeOptions {
  count: number;
  label?: string;
  disabled?: boolean;
  threshold?: number;
  onDismiss?: () => void;
}
export interface SwipeConfirmOptions {
  label?: string;
  successLabel?: string;
  disabled?: boolean;
  threshold?: number;
  onConfirm?: () => void;
}
export interface MagnifierOptions {
  src?: string;
  alt?: string;
  text?: string;
  zoom?: number;
  diameter?: number;
}
export interface ColorPickerOptions {
  src: string;
  alt: string;
  onPick?: (hex: string) => void;
  onError?: (reason: "load" | "sample") => void;
}
export interface ImageCompareOptions {
  before: string;
  after: string;
  beforeLabel?: string;
  afterLabel?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
}
export interface ScrollIndicatorOptions {
  label?: string;
  height?: number;
  alwaysVisible?: boolean;
  onProgress?: (percent: number) => void;
}
export interface IndexBarOptions {
  items: readonly string[];
  value?: string;
  defaultValue?: string;
  label?: string;
  onValueChange?: (value: string) => void;
}
export type VoiceCancelReason = "slide" | "escape" | "interrupted" | "disabled";
export interface VoiceRecorderOptions {
  label?: string;
  disabled?: boolean;
  levels?: readonly number[];
  maxSeconds?: number;
  onStart?: () => void;
  onFinish?: (milliseconds: number) => void;
  onCancel?: (reason: VoiceCancelReason) => void;
}
export interface MessageBubbleOptions {
  text: string;
  side?: "incoming" | "outgoing";
  status?: "sending" | "sent" | "read" | "failed";
  replayKey?: number | string;
  onRetry?: () => void;
}
export interface MagneticDropOptions {
  label?: string;
  targetLabel?: string;
  disabled?: boolean;
  onDrop?: () => void;
}
export interface LiquidStepsOptions {
  items: readonly string[];
  value: number;
  label?: string;
  onValueChange?: (step: number) => void;
}
export interface CollectButtonOptions {
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  label?: string;
  onCheckedChange?: (checked: boolean) => void;
}
export type PlaybackSymbol = "play" | "pause" | "stop";
export interface MorphButtonOptions {
  value: PlaybackSymbol;
  label?: string;
  disabled?: boolean;
  onValueChange?: (next: PlaybackSymbol) => void;
}
export interface RippleTransitionOptions {
  trigger: string | number;
  x?: number;
  y?: number;
  duration?: number;
  onFinish?: () => void;
}
export interface DissolveOptions {
  hidden: boolean;
  duration?: number;
  onFinish?: (hidden: boolean) => void;
}
export interface NoticeItem {
  id: string;
  title: string;
  detail?: string;
  time?: string;
  icon?: QuickIcon;
}
export interface NotificationCenterOptions {
  items: readonly NoticeItem[];
  label?: string;
  defaultExpanded?: boolean;
  onDismiss?: (id: string) => void;
  onClear?: () => void;
  onSelect?: (id: string) => void;
}
export interface SharePanelOptions {
  title: string;
  detail?: string;
  contacts?: readonly QuickAction[];
  actions: readonly QuickAction[];
  label?: string;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (id: string) => void;
}
export interface FloatingWindowOptions {
  title: string;
  defaultMinimized?: boolean;
  onMinimizeChange?: (minimized: boolean) => void;
  onClose?: () => void;
}
export interface CollapsingHeaderOptions {
  title: string;
  subtitle?: string;
  height?: number;
  actionLabel?: string;
  onAction?: () => void;
}
export interface LockScreenOptions {
  time: string;
  date: string;
  track?: string;
  artist?: string;
  playing?: boolean;
  notifications?: readonly NoticeItem[];
  onAction?: (key: "light" | "camera" | "play" | "pause" | "unlock") => void;
  onSelect?: (id: string) => void;
}
export interface PaletteCommand extends QuickAction {
  keywords?: readonly string[];
  shortcut?: string;
}
export interface CommandPaletteOptions {
  items: readonly PaletteCommand[];
  label?: string;
  placeholder?: string;
  open?: boolean;
  shortcut?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSelect?: (id: string) => void;
}
