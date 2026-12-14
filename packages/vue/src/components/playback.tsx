import { defineComponent, ref, watch, computed, type PropType } from "vue";
import { attachSeek, bindAudio, clockLabel, seconds, idlePlayback } from "@tideglass/core/playback";
import { NowPlaying } from "./media";
import { Glass } from "./glass";
export interface AudioTrack {
  src: string;
  title: string;
  artist?: string;
  artwork?: string;
}
export const MediaScrubber = defineComponent({
  name: "MediaScrubber",
  props: {
    value: { type: Number, required: true },
    duration: { type: Number, required: true },
    buffered: Number,
  },
  emits: { seek: (_time: number) => true },
  setup(p, { emit }) {
    const input = ref<HTMLInputElement>(),
      preview = ref<number | null>(null);
    watch(
      input,
      (el, _, clean) => {
        if (el)
          clean(
            attachSeek(
              el,
              (n) => (preview.value = n),
              (n) => emit("seek", n),
            ),
          );
      },
      { flush: "sync" },
    );
    return () => {
      const total = seconds(p.duration),
        now = seconds(preview.value ?? p.value, total);
      const buffer = total ? (seconds(p.buffered ?? 0, total) / total) * 100 : 0,
        progress = total ? (now / total) * 100 : 0;
      return (
        <div class="tg-seek">
          <div class="tg-seek-track">
            <div class="tg-seek-line" aria-hidden="true">
              <div class="tg-seek-buffer" style={{ width: buffer + "%" }} />
              <div class="tg-seek-played" style={{ width: progress + "%" }} />
              <Glass
                class="tg-seek-thumb"
                variant="clear"
                data-tg-lens=""
                style={{ insetInlineStart: progress + "%" }}
              />
            </div>
            <input
              ref={input}
              type="range"
              aria-label="播放位置"
              aria-valuetext={clockLabel(now) + " / " + clockLabel(total)}
              min={0}
              max={total || 1}
              step="any"
              disabled={!total}
              value={now}
            />
          </div>
          <div class="tg-times">
            <span>{clockLabel(now)}</span>
            <span>−{clockLabel(Math.ceil(total - now))}</span>
          </div>
        </div>
      );
    };
  },
});
export const MusicPlayer = defineComponent({
  name: "MusicPlayer",
  props: { tracks: { type: Array as PropType<AudioTrack[]>, required: true } },
  emits: { trackChange: (_index: number) => true },
  setup(p, { emit }) {
    const audio = ref<HTMLAudioElement>(),
      status = ref(idlePlayback()),
      index = ref(0);
    const active = computed(() => Math.min(index.value, Math.max(0, p.tracks.length - 1)));
    let player: ReturnType<typeof bindAudio> | undefined,
      resume = false;
    function skip(by: number, ended = false) {
      if (p.tracks.length < 2) return;
      resume = ended || (!!audio.value && !audio.value.paused);
      index.value = (active.value + by + p.tracks.length) % p.tracks.length;
      emit("trackChange", index.value);
    }
    watch(
      [audio, active, () => p.tracks[active.value]?.src],
      ([el, _, src], _old, clean) => {
        if (!el || src === undefined) return;
        const api = bindAudio(
          el,
          src,
          (v) => (status.value = v),
          () => skip(1, true),
        );
        player = api;
        if (resume) void api.start();
        resume = false;
        clean(() => {
          api.dispose();
          player = undefined;
        });
      },
      { flush: "post" },
    );
    return () => {
      const track = p.tracks[active.value],
        state = status.value;
      if (!track) return <span role="status">暂无曲目</span>;
      return (
        <NowPlaying
          title={track.title}
          artist={track.artist}
          artwork={track.artwork}
          playing={state.playing}
          disablePrevious={p.tracks.length < 2}
          disableNext={p.tracks.length < 2}
          onPrevious={() => skip(-1)}
          onNext={() => skip(1)}
          onToggle={() => player?.toggle()}
        >
          <audio ref={audio} preload="metadata" />
          <MediaScrubber
            key={track.src}
            value={state.time}
            duration={state.duration}
            buffered={state.buffered}
            onSeek={(n) => player?.seek(n)}
          />
          {state.failed && <span role="status">无法播放，请检查音源或重试</span>}
        </NowPlaying>
      );
    };
  },
});
