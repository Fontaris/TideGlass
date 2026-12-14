import { createElement, useEffect, useReducer, useRef, type ReactElement } from "react";
import type { ControlAction, ControlPanelLayout, ControlSettings } from "@tideglass/core/contracts";
import { initialCenter, initialControls, reduceCenter } from "@tideglass/core/control-model";
import { attachCenter } from "@tideglass/core/control-gestures";
import { centerView, type CenterParts } from "@tideglass/core/control-view";
import { useWater } from "./internal/water";
import { useControllable } from "./internal/controllable";
import { Brightness } from "./feedback";
import { Volume } from "./media";
import { Switch } from "./switch";
import { Slider } from "./slider";
import { LongPress } from "./interactions";
import { Glass } from "./glass";
import { SymbolIcon } from "./internal/symbol-icon";

export type { ControlSettings } from "@tideglass/core/contracts";

function Pool({ value }: { value: number }): ReactElement {
  const canvas = useWater("brightness");
  return <canvas ref={canvas} className="tg-water" aria-hidden="true" data-level={value} />;
}

const parts: CenterParts<ReactElement> = {
  element: (tag, { class: className, ...attrs }, ...children) =>
    createElement(tag, { className, ...attrs }, ...children),
  surface: ({ class: className, ...attrs }, ...children) =>
    createElement(Glass, { className: className as string, ...attrs }, ...children),
  pool: (value) => <Pool value={value} />,
  slider: (label, value, change) => (
    <Slider
      aria-label={label}
      aria-valuetext={value + "%"}
      value={value}
      min={0}
      max={100}
      step={1}
      onValueChange={change}
    />
  ),
  input: (attrs, change) => <input {...attrs} onChange={(e) => change(e.currentTarget.valueAsNumber)} />,
};

export interface ControlPanelProps {
  layout?: ControlPanelLayout;
  onAction?: (action: ControlAction) => void;
  value?: ControlSettings;
  defaultValue?: ControlSettings;
  onValueChange?: (value: ControlSettings) => void;
}

export function ControlPanel({
  value,
  defaultValue,
  onValueChange,
  layout = "ios26",
  onAction,
}: ControlPanelProps): ReactElement {
  const [settings, set] = useControllable(value, defaultValue ?? initialControls, onValueChange);
  const [state, send] = useReducer(reduceCenter, undefined, initialCenter);
  const root = useRef<HTMLDivElement>(null);
  const current = useRef(settings);
  useEffect(() => {
    current.current = settings;
  }, [settings]);
  useEffect(() => {
    if (root.current && layout !== "compact")
      return attachCenter(root.current, send, (key, n) => set({ ...current.current, [key]: n }));
  }, [layout, set]);
  useEffect(() => {
    if (!state.announcement) return;
    const id = setTimeout(() => send({ type: "message" }), 1750);
    return () => clearTimeout(id);
  }, [state.announcement]);
  if (layout !== "compact")
    return (
      <div
        ref={root}
        className="tg-controls tg-cc"
        role="group"
        aria-label="控制中心"
        data-layout={layout}
        data-detail={state.detail}
        data-departing={state.departing}
        data-page={state.page}
        data-editing={state.editing ? "" : undefined}
      >
        {centerView({ parts, settings, state, edition: layout, send, change: set, action: onAction })}
      </div>
    );
  const update = (patch: Partial<ControlSettings>) => set({ ...settings, ...patch });
  return (
    <div role="group" aria-label="控制中心" className="tg-controls">
      <div className="tg-tiles">
        <Glass className="tg-plaque tg-network">
          <SymbolIcon name={settings.wifi ? "online" : "offline"} />
          <span>无线网络</span>
          <Switch aria-label="无线网络" checked={settings.wifi} onCheckedChange={(wifi) => update({ wifi })} />
        </Glass>
        <LongPress label={settings.focus ? "专注已开启" : "专注模式"}>
          <div className="tg-focus-toggle">
            静音提醒
            <Switch aria-label="静音提醒" checked={settings.focus} onCheckedChange={(focus) => update({ focus })} />
          </div>
        </LongPress>
      </div>
      <Brightness value={settings.brightness} onValueChange={(brightness) => update({ brightness })} />
      <Volume value={settings.volume} onValueChange={(volume) => update({ volume })} />
    </div>
  );
}
