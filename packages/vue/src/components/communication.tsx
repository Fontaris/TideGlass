import { defineComponent, type PropType } from "vue";
import { voiceLevels } from "@tideglass/motion/particles";
import { useWater } from "../internal/water";
import { Glass } from "./glass";

export const TypingIndicator = defineComponent({
  name: "TypingIndicator",
  props: { label: { type: String, default: "正在输入" }, paused: Boolean },
  setup(p) {
    const canvas = useWater("typing");
    return () => (
      <Glass role="status" aria-atomic="true" class="tg-typing">
        <span class="tg-typing-field" data-paused={p.paused || undefined}>
          <span class="tg-water-fallback" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <canvas class="tg-water" ref={canvas} aria-hidden="true" />
        </span>
        <span class="tg-sr">{p.label}</span>
      </Glass>
    );
  },
});
export const VoiceActivity = defineComponent({
  name: "VoiceActivity",
  props: {
    levels: { type: Array as PropType<readonly number[]>, required: true },
    label: { type: String, default: "语音电平" },
  },
  setup(p) {
    const canvas = useWater("voice");
    return () => {
      const bars = voiceLevels(p.levels);
      return (
        <Glass
          role="meter"
          aria-label={p.label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(Math.max(...bars) * 100)}
          class="tg-voice"
        >
          <span class="tg-voice-field">
            <span class="tg-water-fallback" aria-hidden="true">
              {bars.map((n, i) => (
                <i key={i} style={{ height: 8 + n * 88 + "%" }} />
              ))}
            </span>
            <canvas class="tg-water" ref={canvas} aria-hidden="true" data-levels={bars.join(",")} />
          </span>
        </Glass>
      );
    };
  },
});
export const DropletBurst = defineComponent({
  name: "DropletBurst",
  props: { trigger: [String, Number] },
  setup(p, { slots }) {
    const canvas = useWater("burst");
    return () => (
      <span class="tg-burst-host">
        {slots.default?.()}
        <span class="tg-burst" key={p.trigger} aria-hidden="true">
          <span class="tg-water-fallback">
            {Array.from({ length: 8 }, (_, i) => (
              <i key={i} style={{ rotate: i * 45 + "deg" }} />
            ))}
          </span>
          <canvas class="tg-water" ref={canvas} />
        </span>
      </span>
    );
  },
});
