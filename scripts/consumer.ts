import { Switch as RSwitch, TideLens as RLens } from "@tideglass/react";
import { Switch as VSwitch, TideLens as VLens } from "@tideglass/vue";
import type { ComponentProps } from "react";

const reactLens: ComponentProps<typeof RLens> = { label: "Lens" };
const vueLens: InstanceType<typeof VLens>["$props"] = { label: "Lens" };
const reactSwitch: ComponentProps<typeof RSwitch> = { checked: true };
const vueSwitch: InstanceType<typeof VSwitch>["$props"] = { checked: false };
void [reactLens, vueLens, reactSwitch, vueSwitch];

import { Brightness as RBright, FaceFeedback as RFace, LazyReveal as RLazy } from "@tideglass/react/motion";
import { Brightness as VBright, FaceFeedback as VFace, LazyReveal as VLazy } from "@tideglass/vue/motion";
const rb: ComponentProps<typeof RBright> = {
  value: 20,
  onValueChange(n) {
    n.toFixed();
  },
};
const vb: InstanceType<typeof VBright>["$props"] = { value: 70, "onUpdate:value": (n) => n.toFixed() };
const rf: ComponentProps<typeof RFace> = { state: "success" };
const vf: InstanceType<typeof VFace>["$props"] = { state: "success" };
const rl: ComponentProps<typeof RLazy> = { ready: false, onRetry() {} };
const vl: InstanceType<typeof VLazy>["$props"] = { ready: false, onRetry() {} };
void [rb, vb, rf, vf, rl, vl];

import { FileUpload as ReactUpload, Tabs as ReactTabs, type UploadHandler } from "@tideglass/react";
import { FileUpload as VueUpload, Tabs as VueTabs, type UploadHandler as VueUploadHandler } from "@tideglass/vue";
const upload: UploadHandler = async (file, { progress, signal, checkpoint, verifying }) => {
  await checkpoint();
  if (!signal.aborted && file.size > 0) progress(100);
  verifying();
};
const vueHandler: VueUploadHandler = upload;
const reactUpload: ComponentProps<typeof ReactUpload> = {
  upload,
  onChange(rows) {
    rows[0]?.file.name.toLowerCase();
  },
  onReject(rejected) {
    rejected[0]?.reason.toString();
  },
};
const vueUpload: InstanceType<typeof VueUpload>["$props"] = {
  upload: vueHandler,
  onChange: (rows) => rows[0]?.file.name.toLowerCase(),
  onReject: (rejected) => rejected[0]?.reason.toString(),
};
const items = [{ value: "files", label: "Files" }] as const;
const reactTabs: ComponentProps<typeof ReactTabs> = { items, children: (name) => name.toUpperCase() };
const vueTabs: InstanceType<typeof VueTabs>["$props"] = {
  items,
  "onUpdate:value": (value) => value.toUpperCase(),
};
void [reactUpload, vueUpload, reactTabs, vueTabs];

import {
  ActionButton as ReactAction,
  SendFeedback as ReactSend,
  DownloadButton as ReactDownload,
  type ActionOptions,
  type FeedbackState,
  type DownloadAction,
  type MotionCueProps,
} from "@tideglass/react/motion";
import {
  ActionButton as VueAction,
  SendFeedback as VueSend,
  DownloadButton as VueDownload,
  type ActionOptions as VueActionOptions,
  type FeedbackState as VueFeedbackState,
  type DownloadAction as VueDownloadAction,
} from "@tideglass/vue/motion";

const phase: FeedbackState = "pending";
const other: VueFeedbackState = phase;
const send: ComponentProps<typeof ReactSend> = { state: other, layout: "inline", replayKey: 42 };
const vueSend: InstanceType<typeof VueSend>["$props"] = { state: phase, layout: "icon" };
const actionOptions: ActionOptions = {
  label: "Save",
  action: async (signal) => {
    signal.throwIfAborted();
  },
};
const vueActionOptions: VueActionOptions = actionOptions;
const stateChange = (_status: FeedbackState) => {};
const ra: ComponentProps<typeof ReactAction> = { ...actionOptions, onStateChange: stateChange };
const va: InstanceType<typeof VueAction>["$props"] = { ...vueActionOptions, onStateChange: stateChange };
const download = (intent: DownloadAction): VueDownloadAction => intent;
const rd: ComponentProps<typeof ReactDownload> = { state: "downloading", value: 40, onAction: download };
const vd: InstanceType<typeof VueDownload>["$props"] = { state: "paused", value: 40, onAction: download };
const cue: MotionCueProps = { effect: "shake", trigger: 1, children: "Name" };
void [send, vueSend, ra, va, rd, vd, cue];

import {
  GlassText as ReactGlassText,
  ControlPanel as ReactControlPanel,
  type ControlPanelLayout,
  type ControlSettings,
  type ControlAction,
} from "@tideglass/react";
import {
  GlassText as VueGlassText,
  ControlPanel as VueControlPanel,
  type ControlPanelLayout as VueLayout,
  type ControlAction as VueControlAction,
} from "@tideglass/vue";

const layouts: (ControlPanelLayout & VueLayout)[] = ["ios18", "ios26", "compact"];
const center: ControlSettings = { brightness: 68, volume: 46, wifi: true, focus: false };
const openAction = (action: ControlAction & VueControlAction) => action.toLowerCase();
const rc: ComponentProps<typeof ReactControlPanel> = {
  layout: layouts[0],
  value: center,
  onAction: openAction,
};
const vc: InstanceType<typeof VueControlPanel>["$props"] = {
  layout: layouts[1],
  value: center,
  onAction: openAction,
  "onUpdate:value": (s) => s.volume.toFixed(),
};
const text: ComponentProps<typeof ReactGlassText> = { text: "16:00", face: "clock" };
const clockText: InstanceType<typeof VueGlassText>["$props"] = { text: text.text, face: text.face };
void [rc, vc, clockText];

import { CommandPalette as VueCommands, FloatingMenu as VueFan, ImageCompare as VueCompare } from "@tideglass/vue";
import { CollectButton as VueCollect, MorphButton as VueMorph } from "@tideglass/vue/motion";
import { VoiceRecorder as ReactVoice, type PlaybackSymbol } from "@tideglass/react/motion";
import { LockScreen as ReactLock, type QuickAction } from "@tideglass/react";
const quick: QuickAction[] = [{ id: "album", label: "Photos", icon: "photo" }];
const commands: InstanceType<typeof VueCommands>["$props"] = {
  items: quick,
  "onUpdate:open": (open) => Boolean(open),
  onSelect: (id) => id.toUpperCase(),
};
const fan: InstanceType<typeof VueFan>["$props"] = {
  items: quick,
  open: false,
  "onUpdate:open": (open) => open.valueOf(),
};
const compare: InstanceType<typeof VueCompare>["$props"] = {
  before: "a",
  after: "b",
  "onUpdate:value": (n) => n.toFixed(),
};
const bookmark: InstanceType<typeof VueCollect>["$props"] = {
  "onUpdate:checked": (checked) => checked.valueOf(),
};
const playback: InstanceType<typeof VueMorph>["$props"] = {
  value: "pause",
  "onUpdate:value": (key) => {
    const symbol: PlaybackSymbol = key;
    void symbol;
  },
};
const mic: ComponentProps<typeof ReactVoice> = {
  onFinish: (duration) => duration.toFixed(),
  onCancel: (reason) => reason.toUpperCase(),
};
const lock: ComponentProps<typeof ReactLock> = {
  time: "16:00",
  date: "June",
  onAction: (action) => action.toUpperCase(),
};
void [commands, fan, compare, bookmark, playback, mic, lock];
