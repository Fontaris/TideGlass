import { useRef, useEffect, type ReactElement } from "react";
import { Glass } from "./glass";
import { Slider } from "./slider";
import { Spinner } from "./spinner";
import { useControllable } from "./internal/controllable";
import { level, batteryStatus, connectionLabels } from "@tideglass/motion/widgets";
import { SymbolIcon } from "./internal/symbol-icon";

export interface VolumeProps {
  value?: number;
  defaultValue?: number;
  disabled?: boolean;
  label?: string;
  onValueChange?: (value: number) => void;
}

export function Volume(p: VolumeProps): ReactElement {
  const [current, set] = useControllable(p.value, p.defaultValue ?? 60, p.onValueChange);
  const last = useRef(level(p.defaultValue ?? 60) || 60);
  const volume = level(current);
  useEffect(() => {
    if (volume) last.current = volume;
  }, [volume]);
  const toggle = () => set(volume ? 0 : last.current);
  return (
    <Glass className="tg-plaque tg-volume" role="group" aria-label={p.label ?? "音量"}>
      <button
        className="tg-action"
        type="button"
        disabled={p.disabled}
        aria-label={volume ? "静音" : "恢复音量"}
        onClick={toggle}
      >
        <SymbolIcon name={volume ? "sound" : "mute"} />
      </button>
      <Slider value={volume} aria-label={p.label ?? "音量"} disabled={p.disabled} onValueChange={set} />
      <span aria-hidden="true">{volume}%</span>
    </Glass>
  );
}

export interface BatteryProps {
  value?: number;
  charging?: boolean;
}

export function Battery(p: BatteryProps): ReactElement {
  const { n, status, text } = batteryStatus(p.value, p.charging);
  return (
    <Glass className="tg-plaque tg-battery" role="status" aria-atomic="true">
      <div className="tg-cell" data-low={n !== null && n <= 20 && !p.charging ? "true" : undefined} aria-hidden="true">
        <i style={{ width: (n ?? 0) + "%" }} />
        {p.charging && n !== null && <SymbolIcon name="bolt" />}
      </div>
      <div>
        <strong>{text}</strong>
        <span>{status}</span>
      </div>
    </Glass>
  );
}

export interface ConnectivityProps {
  state: "online" | "offline" | "connecting";
  name?: string;
  retryable?: boolean;
  onRetry?: () => void;
}

export function Connectivity(p: ConnectivityProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-connection">
      {p.state === "connecting" ? <Spinner aria-hidden="true" /> : <SymbolIcon name={p.state} />}
      <div role="status" aria-atomic="true">
        <strong>{p.name ?? "无线网络"}</strong>
        <span>{connectionLabels[p.state]}</span>
      </div>
      {p.retryable && p.state === "offline" && (
        <button type="button" className="tg-inline-action" onClick={() => p.onRetry?.()}>
          重试
        </button>
      )}
    </Glass>
  );
}

export interface NowPlayingProps {
  children?: import("react").ReactNode;
  title: string;
  artist?: string;
  artwork?: string;
  playing?: boolean;
  buffering?: boolean;
  disablePrevious?: boolean;
  disableNext?: boolean;
  onPrevious?: () => void;
  onToggle?: () => void;
  onNext?: () => void;
}

export function NowPlaying(p: NowPlayingProps): ReactElement {
  return (
    <Glass className="tg-plaque tg-player" role="group" aria-label="媒体控制">
      <div className="tg-track" aria-live="polite">
        <div className="tg-art">{p.artwork ? <img alt="" src={p.artwork} /> : <SymbolIcon name="music" />}</div>
        <div className="tg-track-info" key={p.title}>
          <strong>{p.title}</strong>
          <span>{p.buffering ? "缓冲中" : p.artist}</span>
        </div>
      </div>
      {p.children}
      <div className="tg-transport">
        <button
          type="button"
          className="tg-action"
          aria-label="上一首"
          disabled={p.disablePrevious || p.buffering}
          onClick={() => p.onPrevious?.()}
        >
          <SymbolIcon name="previous" />
        </button>
        <button
          type="button"
          className="tg-action tg-play"
          aria-label={p.buffering ? "缓冲中" : p.playing ? "暂停" : "播放"}
          disabled={p.buffering}
          onClick={() => p.onToggle?.()}
        >
          {p.buffering ? (
            <Spinner aria-hidden="true" />
          ) : (
            <span className="tg-transport-icon" data-symbol={p.playing ? "pause" : "play"} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="tg-action"
          aria-label="下一首"
          disabled={p.disableNext || p.buffering}
          onClick={() => p.onNext?.()}
        >
          <SymbolIcon name="next" />
        </button>
      </div>
    </Glass>
  );
}
