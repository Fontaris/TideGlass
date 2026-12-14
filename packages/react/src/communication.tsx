import { type ReactElement, type ReactNode } from "react";
import { voiceLevels } from "@tideglass/motion/particles";
import { useWater } from "./internal/water";
import { Glass } from "./glass";

export interface TypingIndicatorProps {
  label?: string;
  paused?: boolean;
}
export function TypingIndicator({ label = "正在输入", paused }: TypingIndicatorProps): ReactElement {
  const ref = useWater("typing");
  return (
    <Glass role="status" aria-atomic="true" className="tg-typing">
      <span className="tg-typing-field" data-paused={paused || undefined}>
        <span className="tg-water-fallback" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <canvas className="tg-water" ref={ref} aria-hidden="true" />
      </span>
      <span className="tg-sr">{label}</span>
    </Glass>
  );
}

export interface VoiceActivityProps {
  levels: readonly number[];
  label?: string;
}
export function VoiceActivity({ levels, label = "语音电平" }: VoiceActivityProps): ReactElement {
  const ref = useWater("voice");
  const bars = voiceLevels(levels);
  return (
    <Glass
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(Math.max(...bars) * 100)}
      className="tg-voice"
    >
      <span className="tg-voice-field">
        <span className="tg-water-fallback" aria-hidden="true">
          {bars.map((n, i) => (
            <i key={i} style={{ height: 8 + n * 88 + "%" }} />
          ))}
        </span>
        <canvas className="tg-water" ref={ref} aria-hidden="true" data-levels={bars.join(",")} />
      </span>
    </Glass>
  );
}

export interface DropletBurstProps {
  trigger?: number | string;
  children?: ReactNode;
}
export function DropletBurst({ trigger, children }: DropletBurstProps): ReactElement {
  const ref = useWater("burst", trigger);
  return (
    <span className="tg-burst-host">
      {children}
      <span className="tg-burst" key={trigger} aria-hidden="true">
        <span className="tg-water-fallback">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ rotate: i * 45 + "deg" }} />
          ))}
        </span>
        <canvas className="tg-water" ref={ref} />
      </span>
    </span>
  );
}
