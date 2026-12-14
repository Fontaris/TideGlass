import type { ControlAction, ControlPage, ControlSettings } from "./contracts";

export const initialControls: ControlSettings = { brightness: 68, volume: 46, wifi: true, focus: false };

const pages = {
  favorites: "常用控制",
  media: "正在播放",
  home: "家庭",
  connections: "连接",
} as const;
export const pageOrder = Object.keys(pages) as ControlPage[];

export const connections = ["airplane", "wifi", "airdrop", "cellular", "bluetooth", "hotspot", "vpn"] as const;
export const rooms = ["living", "desk", "bedroom", "fan"] as const;
export const focusModes = ["勿扰模式", "个人", "工作", "睡眠"] as const;
export const tracks = [
  { title: "山间的清晨", artist: "Fontaris", seconds: 238 },
  { title: "水面微光", artist: "TideGlass", seconds: 195 },
  { title: "远方的回声", artist: "Fontaris", seconds: 247 },
] as const;
export const names = {
  ...pages,
  airplane: "飞行模式",
  wifi: "无线网络",
  airdrop: "隔空投送",
  cellular: "蜂窝数据",
  bluetooth: "蓝牙",
  hotspot: "个人热点",
  vpn: "VPN",
  focus: "专注模式",
  rotationLock: "竖排方向锁定",
  mirror: "屏幕镜像",
  brightness: "亮度",
  volume: "音量",
  flashlight: "手电筒",
  timer: "计时器",
  calculator: "计算器",
  camera: "相机",
  recording: "屏幕录制",
  lowPower: "低电量模式",
  hearing: "听觉",
  scanner: "扫码器",
  remote: "遥控器",
  silent: "静音模式",
  darkMode: "深色模式",
  living: "客厅灯",
  desk: "书桌灯",
  bedroom: "卧室灯",
  fan: "风扇",
  speaker: "扬声器",
  power: "电源",
  nightShift: "夜览",
  trueTone: "原彩显示",
  selfie: "自拍",
  video: "录制视频",
  portrait: "人像",
  add: "添加控制",
  output: "隔空播放",
  off: "电源已关闭",
} as const;

const utilities = [
  "flashlight",
  "timer",
  "calculator",
  "camera",
  "recording",
  "lowPower",
  "scanner",
  "hearing",
  "home",
  "remote",
  "darkMode",
  "silent",
] as const;
export type Utility = (typeof utilities)[number];
const modules = ["connections", "media", "rotationLock", "mirror", "brightness", "volume", "focus"] as const;
export const controls = [...modules, ...utilities] as const;
export type CenterItem = (typeof controls)[number];
const large: readonly CenterItem[] = ["connections", "media", "brightness", "volume", "focus"];
export type Detail = "brightness" | "volume" | "focus" | "camera" | "power" | "off" | "add" | "output" | "mirror";
export type Toggle = {
  [K in keyof ControlSettings]-?: NonNullable<ControlSettings[K]> extends boolean ? K : never;
}[keyof ControlSettings];
export type Edition = "ios18" | "ios26";
const enabled: Partial<Record<Toggle, boolean>> = {
  wifi: true,
  airdrop: true,
  cellular: true,
  bluetooth: true,
  living: true,
  speaker: false,
};
export function checked(settings: ControlSettings, key: Toggle): boolean {
  return settings[key] ?? enabled[key] ?? false;
}
export function toggle(settings: ControlSettings, key: Toggle): Partial<ControlSettings> {
  const next = !checked(settings, key);
  if (key === "airplane" && next) return { airplane: true, cellular: false, hotspot: false };
  if (key === "airplane") return { airplane: false, cellular: true };
  if (key === "cellular") return next ? { cellular: true, airplane: false } : { cellular: false, hotspot: false };
  if (key === "hotspot" && next) return { airplane: false, cellular: true, hotspot: true };
  return { [key]: next };
}
export function isAppAction(key: Utility): key is Extract<Utility, ControlAction> {
  return key === "camera" || key === "timer" || key === "calculator" || key === "scanner" || key === "remote";
}
export function percent(v: number) {
  return Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : 0;
}
export function trackIndex(n = 0) {
  return Number.isFinite(n) ? ((Math.trunc(n) % tracks.length) + tracks.length) % tracks.length : 0;
}
export function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
}

interface Favorites {
  items: readonly CenterItem[];
  enlarged: readonly CenterItem[];
}
function defaults(edition: Edition): Favorites {
  return edition === "ios18"
    ? { items: [...modules, ...utilities.slice(0, 8)], enlarged: large }
    : {
        items: [...modules, "flashlight", "camera", "timer", "calculator", "home", "recording", "lowPower"],
        enlarged: [...large, "home"],
      };
}

export function footprint(item: CenterItem, enlarged: boolean) {
  const fader = item === "volume" || item === "brightness";
  const group = item === "media" || item === "connections";
  return { wide: enlarged && !fader, tall: enlarged && (group || fader) };
}

export function overflows(layout: Favorites): boolean {
  const rows = new Uint8Array(6);
  for (const item of layout.items) {
    const { wide, tall } = footprint(item, layout.enlarged.includes(item));
    let placed = false;
    for (let row = 0; row < (tall ? 5 : 6) && !placed; row++) {
      for (let col = 0; col < (wide ? 3 : 4); col++) {
        const mask = (wide ? 3 : 1) << col;
        if (rows[row]! & mask || (tall && rows[row + 1]! & mask)) continue;
        rows[row] = rows[row]! | mask;
        if (tall) rows[row + 1] = rows[row + 1]! | mask;
        placed = true;
        break;
      }
    }
    if (!placed) return true;
  }
  return false;
}

export interface CenterState {
  page: ControlPage;
  detail?: Detail;
  departing?: Detail;
  editing: boolean;
  selected?: CenterItem;
  favorites: Record<Edition, Favorites>;
  lastVolume: number;
  announcement?: string;
}
export function initialCenter(): CenterState {
  return {
    page: "favorites",
    editing: false,
    favorites: { ios18: defaults("ios18"), ios26: defaults("ios26") },
    lastVolume: 46,
  };
}
export type CenterCommand =
  | { type: "page"; page: ControlPage }
  | { type: "advance"; delta: number }
  | { type: "open"; detail: Detail }
  | { type: "departed"; detail: Detail }
  | { type: "close" | "edit" }
  | { type: "message"; text?: string }
  | { type: "remember"; volume: number }
  | { type: "reset"; edition: Edition }
  | { type: "add" | "resize" | "remove" | "select"; edition: Edition; item: CenterItem }
  | { type: "swap"; edition: Edition; item: CenterItem; other: CenterItem };

export function reduceCenter(s: CenterState, cmd: CenterCommand): CenterState {
  if (cmd.type === "departed") return s.departing === cmd.detail ? { ...s, departing: undefined } : s;
  const next = updateCenter(s, cmd);
  if (next.detail === s.detail) return next;
  return { ...next, departing: next.detail ? undefined : s.detail };
}

function updateCenter(s: CenterState, cmd: Exclude<CenterCommand, { type: "departed" }>): CenterState {
  switch (cmd.type) {
    case "page":
      return {
        ...s,
        page: cmd.page,
        editing: false,
        detail: undefined,
        selected: undefined,
        announcement: undefined,
      };
    case "advance": {
      const next = pageOrder[pageOrder.indexOf(s.page) + cmd.delta];
      return !next || s.editing || s.detail ? s : updateCenter(s, { type: "page", page: next });
    }
    case "open":
      return { ...s, detail: cmd.detail, selected: undefined, announcement: undefined };
    case "close":
      return s.detail ? { ...s, detail: undefined } : { ...s, editing: false, selected: undefined };
    case "edit":
      return { ...s, editing: !s.editing, page: "favorites", detail: undefined, selected: undefined };
    case "message":
      return { ...s, announcement: cmd.text };
    case "remember":
      return { ...s, lastVolume: cmd.volume };
  }
  const current = s.favorites[cmd.edition];
  const replace = (value: Favorites, announcement?: string): CenterState => ({
    ...s,
    favorites: { ...s.favorites, [cmd.edition]: value },
    selected: undefined,
    detail: undefined,
    announcement,
  });
  if (cmd.type === "reset") return replace(defaults(cmd.edition), "已恢复初始排列");
  const { item } = cmd;
  const { items, enlarged } = current;
  if (cmd.type === "add") {
    if (items.includes(item)) return s;
    const expand = large.includes(item) || (item === "home" && cmd.edition === "ios26");
    return replace(
      { items: [...items, item], enlarged: expand ? [...enlarged, item] : enlarged },
      "已添加" + names[item],
    );
  }
  if (!items.includes(item)) return s;
  if (cmd.type === "remove")
    return replace(
      { items: items.filter((i) => i !== item), enlarged: enlarged.filter((i) => i !== item) },
      "已移除" + names[item],
    );
  if (cmd.type === "resize")
    return replace({
      ...current,
      enlarged: enlarged.includes(item) ? enlarged.filter((i) => i !== item) : [...enlarged, item],
    });
  const other = cmd.type === "swap" ? cmd.other : s.selected;
  if (!other || other === item || !items.includes(other))
    return { ...s, selected: s.selected === item ? undefined : item };
  return replace({ ...current, items: items.map((i) => (i === item ? other : i === other ? item : i)) }, "已交换位置");
}
