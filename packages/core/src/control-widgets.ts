import { type Controls, type Panel } from "./control-parts";
import {
  clock,
  connections,
  isAppAction,
  names,
  percent,
  trackIndex,
  tracks,
  type CenterItem,
  type Toggle,
  type Utility,
} from "./control-model";

export function controlWidgets<N>({ parts, edition, settings: s, send, state }: Panel<N>, ui: Controls<N>) {
  const { element: h, surface, pool, input } = parts;
  const { node, div, text, icon, button, patch, active, flip, go, open, close, run, on, drawing } = ui;
  const volume = percent(s.volume);
  const mute = () => {
    if (volume) send({ type: "remember", volume });
    patch({ volume: volume ? 0 : state.lastVolume });
  };
  const current = trackIndex(s.track);
  const track = tracks[current]!;
  const offset = percent(s.position ?? 34);

  function network(expanded: boolean): N {
    const link = (key: (typeof connections)[number]) =>
      button(
        names[key],
        () => flip(key),
        expanded
          ? div("tg-cc-row", icon(key), text(names[key]), node("small", "", active(key) ? "已开启" : "已关闭"))
          : icon(key),
        { key, ...on(key), class: "tg-cc-network", ...(!expanded ? { "data-hold": "connections" } : {}) },
      );
    if (expanded) return drawing("tg-cc-list", ...connections.map(link));
    const primary =
      edition === "ios18" ? (["airplane", "airdrop", "wifi"] as const) : (["airplane", "wifi", "airdrop"] as const);
    return drawing(
      "tg-cc-block tg-cc-connect",
      ...primary.map(link),
      button(
        "展开连接",
        () => go("connections"),
        div(
          "tg-cc-mini",
          ...connections
            .slice(3)
            .map((k) =>
              h("span", { ...on(k), "aria-pressed": undefined, "data-on": String(active(k)), key: k }, icon(k)),
            ),
        ),
        { class: "tg-cc-more", "data-hold": "connections" },
      ),
    );
  }

  function player(expanded: boolean): N {
    const step = (delta: number) => patch({ track: trackIndex(current + delta), position: 0 });
    const togglePlay = () => flip("playing");
    const playButton = button(
      s.playing ? "暂停" : "播放",
      togglePlay,
      h("span", {
        class: "tg-transport-icon",
        "data-symbol": s.playing ? "pause" : "play",
        "aria-hidden": true,
      }),
    );
    const transport = div(
      "tg-cc-transport",
      button("上一首", () => step(-1), icon("next"), { class: "tg-cc-prev" }),
      playButton,
      button("下一首", () => step(1), icon("next")),
    );
    const output = button("播放设备", () => open("output"), icon("output"), {
      class: "tg-cc-output",
      ...on("speaker"),
    });
    const cover = h("span", { class: "tg-cc-cover", "data-cover": current, "aria-hidden": "true" }, icon("signal"));
    if (!expanded)
      return drawing(
        "tg-cc-block tg-cc-player",
        div(
          "tg-cc-player-top",
          button("展开正在播放", () => go("media"), cover, { "data-hold": "media" }),
          output,
        ),
        button("前往音乐控制", () => go("media"), text(track.title), {
          class: "tg-cc-track",
          "data-hold": "media",
        }),
        transport,
      );
    const time = (track.seconds * offset) / 100;
    return drawing(
      "tg-cc-playback",
      cover,
      div("tg-cc-now", div("tg-cc-info", text(track.title), node("small", "", track.artist)), output),
      range("播放进度", offset, (position) => patch({ position })),
      div("tg-cc-time", text(clock(time)), text("−" + clock(track.seconds - time))),
      transport,
      div(
        "tg-cc-loudness",
        button(volume ? "静音" : "取消静音", mute, icon(volume ? "volume" : "mute")),
        range("音量", volume, (volume) => patch({ volume })),
        text(volume + "%"),
      ),
    );
  }
  function range(label: string, value: number, update: (next: number) => void, vertical = false): N {
    if (!vertical) return parts.slider(label, value, update);
    return input(
      {
        type: "range",
        min: 0,
        max: 100,
        step: 1,
        value,
        "aria-label": label,
        "aria-orientation": "vertical",
        "aria-valuetext": value + "%",
        style: { "--tg-level": value + "%" },
      },
      update,
    );
  }
  function fader(key: "brightness" | "volume", large = false): N {
    const value = percent(s[key]);
    const sound = key === "volume";
    return surface(
      {
        class: "tg-cc-glass tg-bright tg-cc-fader",
        "data-control": key,
        "data-hold": large ? undefined : key,
      },
      h("span", { class: "tg-pool", "aria-hidden": "true", style: { height: value + "%" } }),
      pool(value),
      range(names[key], value, (n) => patch({ [key]: n }), true),
      button(
        sound ? (volume ? "静音" : "取消静音") : large ? "关闭亮度调节" : "展开亮度",
        sound ? mute : large ? close : () => open("brightness"),
        icon(sound && !volume ? "mute" : key),
        { class: "tg-cc-fader-icon" },
      ),
      large ? null : node("output", "tg-cc-level", value + "%"),
    );
  }

  function tile(key: "rotationLock" | "mirror" | "focus" | Utility, wide = false): N {
    const app = key !== "focus" && key !== "rotationLock" && key !== "mirror" && isAppAction(key);
    const title = key === "focus" && s.focus ? (s.focusMode ?? "勿扰模式") : names[key];
    const execute = () => {
      if (key === "home") go("home");
      else if (key === "mirror" || key === "focus") open(key);
      else if (key !== "rotationLock" && isAppAction(key)) run(key);
      else flip(key);
    };
    const badge = icon(key);
    const extra = key === "home" || app ? {} : on(key as Toggle);
    const content = wide ? div("tg-cc-pair", badge, text(title), key === "focus" ? icon("more") : null) : badge;
    return drawing(
      "tg-cc-tile",
      button(title, execute, content, {
        ...extra,
        "data-control": key,
        "data-hold": key === "camera" || key === "focus" || key === "mirror" ? key : undefined,
      }),
    );
  }
  function widget(item: CenterItem, enlarged: boolean): N {
    if (item === "connections" || item === "media") {
      if (enlarged) return item === "connections" ? network(false) : player(false);
      return drawing(
        "tg-cc-tile",
        button("展开" + names[item], () => go(item), icon(item), { "data-hold": item }),
      );
    }
    if (item === "brightness" || item === "volume") {
      if (enlarged) return fader(item);
      return drawing(
        "tg-cc-tile",
        button("展开" + names[item], () => open(item), icon(item), { "data-hold": item }),
      );
    }
    return tile(item, enlarged);
  }

  return { network, player, fader, widget };
}
