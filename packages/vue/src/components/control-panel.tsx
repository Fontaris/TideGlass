import { defineComponent, h, ref, shallowRef, watch, type PropType, type VNode } from "vue";
import type { ControlAction, ControlPanelLayout, ControlSettings } from "../contracts";
import { initialCenter, initialControls, reduceCenter, type CenterCommand } from "@tideglass/core/control-model";
import { attachCenter } from "@tideglass/core/control-gestures";
import { centerView, type CenterParts } from "@tideglass/core/control-view";
import { useWater } from "../internal/water";
import { useControllable } from "../internal/controllable";
import { Brightness } from "./feedback";
import { Volume } from "./media";
import { Switch } from "./switch";
import { Slider } from "./slider";
import { LongPress } from "./interactions";
import { Glass } from "./glass";
import { SymbolIcon } from "../internal/symbol-icon";

export type { ControlSettings } from "../contracts";
const Pool = defineComponent({
  props: { level: Number },
  setup(props) {
    const canvas = useWater("brightness");
    return () => <canvas ref={canvas} class="tg-water" aria-hidden="true" data-level={props.level} />;
  },
});
const parts: CenterParts<VNode> = {
  element: (tag, attrs, ...children) => h(tag, attrs, children),
  surface: (attrs, ...children) => h(Glass, attrs, { default: () => children }),
  pool: (value) => h(Pool, { level: value }),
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
  input: (attrs, change) =>
    h("input", {
      ...attrs,
      onInput: (e: Event) => change((e.currentTarget as HTMLInputElement).valueAsNumber),
    }),
};

export const ControlPanel = defineComponent({
  name: "ControlPanel",
  props: {
    layout: { type: String as PropType<ControlPanelLayout>, default: "ios26" },
    value: Object as PropType<ControlSettings>,
    defaultValue: Object as PropType<ControlSettings>,
  },
  emits: {
    action: (_action: ControlAction) => true,
    valueChange: (_next: ControlSettings) => true,
    "update:value": (_next: ControlSettings) => true,
  },
  setup(p, { emit }) {
    const [current, set] = useControllable(
      () => p.value,
      p.defaultValue ?? initialControls,
      (next: ControlSettings) => {
        emit("valueChange", next);
        emit("update:value", next);
      },
    );
    const root = ref<HTMLElement | null>(null);
    const view = shallowRef(initialCenter());
    const send = (cmd: CenterCommand) => {
      view.value = reduceCenter(view.value, cmd);
    };
    watch(
      root,
      (el, _, cleanup) => {
        if (el) cleanup(attachCenter(el, send, (key, n) => set({ ...current.value, [key]: n })));
      },
      { flush: "sync" },
    );
    watch(
      () => view.value.announcement,
      (message, _, cleanup) => {
        if (!message) return;
        const id = setTimeout(() => send({ type: "message" }), 1750);
        cleanup(() => clearTimeout(id));
      },
    );
    const update = (patch: Partial<ControlSettings>) => set({ ...current.value, ...patch });
    return () => {
      const settings = current.value;
      const state = view.value;
      if (p.layout !== "compact")
        return (
          <div
            ref={root}
            class="tg-controls tg-cc"
            role="group"
            aria-label="控制中心"
            data-layout={p.layout}
            data-detail={state.detail}
            data-departing={state.departing}
            data-page={state.page}
            data-editing={state.editing ? "" : undefined}
          >
            {centerView({
              parts,
              settings,
              state,
              edition: p.layout,
              send,
              change: set,
              action: (key) => emit("action", key),
            })}
          </div>
        );
      return (
        <div role="group" aria-label="控制中心" class="tg-controls">
          <div class="tg-tiles">
            <Glass class="tg-plaque tg-network">
              <SymbolIcon name={settings.wifi ? "online" : "offline"} />
              <span>无线网络</span>
              <Switch
                aria-label="无线网络"
                checked={settings.wifi}
                onCheckedChange={(wifi: boolean) => update({ wifi })}
              />
            </Glass>
            <LongPress label={settings.focus ? "专注已开启" : "专注模式"}>
              <div class="tg-focus-toggle">
                静音提醒
                <Switch
                  aria-label="静音提醒"
                  checked={settings.focus}
                  onCheckedChange={(focus: boolean) => update({ focus })}
                />
              </div>
            </LongPress>
          </div>
          <Brightness value={settings.brightness} onValueChange={(brightness) => update({ brightness })} />
          <Volume value={settings.volume} onValueChange={(volume) => update({ volume })} />
        </div>
      );
    };
  },
});
