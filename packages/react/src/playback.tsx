import { useEffect, useRef, useState, type ReactElement } from "react";
import { attachSeek, bindAudio, clockLabel, seconds, idlePlayback } from "@tideglass/core/playback";
import { NowPlaying } from "./media";
import { Glass } from "./glass";
export interface AudioTrack {
  src: string;
  title: string;
  artist?: string;
  artwork?: string;
}
export interface MediaScrubberProps {
  value: number;
  duration: number;
  buffered?: number;
  onSeek: (time: number) => void;
}
export function MediaScrubber(p: MediaScrubberProps): ReactElement {
  const input = useRef<HTMLInputElement>(null),
    latest = useRef(p.onSeek);
  const [preview, setPreview] = useState<number | null>(null);
  useEffect(() => {
    latest.current = p.onSeek;
  });
  useEffect(() => attachSeek(input.current!, setPreview, (n) => latest.current(n)), []);
  const total = seconds(p.duration),
    now = seconds(preview ?? p.value, total);
  const buffer = total ? (seconds(p.buffered ?? 0, total) / total) * 100 : 0,
    progress = total ? (now / total) * 100 : 0;
  return (
    <div className="tg-seek">
      <div className="tg-seek-track">
        <div className="tg-seek-line" aria-hidden="true">
          <div className="tg-seek-buffer" style={{ width: buffer + "%" }} />
          <div className="tg-seek-played" style={{ width: progress + "%" }} />
          <Glass
            className="tg-seek-thumb"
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
          readOnly
        />
      </div>
      <div className="tg-times">
        <span>{clockLabel(now)}</span>
        <span>−{clockLabel(Math.ceil(total - now))}</span>
      </div>
    </div>
  );
}
export interface MusicPlayerProps {
  tracks: AudioTrack[];
  onTrackChange?: (index: number) => void;
}
export function MusicPlayer(p: MusicPlayerProps): ReactElement {
  const audio = useRef<HTMLAudioElement>(null),
    player = useRef<ReturnType<typeof bindAudio> | null>(null);
  const [state, setState] = useState(idlePlayback),
    [index, setIndex] = useState(0);
  const active = Math.min(index, Math.max(0, p.tracks.length - 1)),
    track = p.tracks[active];
  const resume = useRef(false);
  function skip(by: number, ended = false) {
    if (p.tracks.length < 2) return;
    const next = (active + by + p.tracks.length) % p.tracks.length;
    resume.current = ended || (!!audio.current && !audio.current.paused);
    setIndex(next);
    p.onTrackChange?.(next);
  }
  const advance = useRef(skip);
  useEffect(() => {
    advance.current = skip;
  });
  useEffect(() => {
    if (!audio.current || !track) return;
    const api = bindAudio(audio.current, track.src, setState, () => advance.current(1, true));
    player.current = api;
    if (resume.current) void api.start();
    resume.current = false;
    return () => {
      api.dispose();
      player.current = null;
    };
  }, [track?.src, active]);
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
      onToggle={() => player.current?.toggle()}
    >
      <audio ref={audio} preload="metadata" />
      <MediaScrubber
        key={track.src}
        value={state.time}
        duration={state.duration}
        buffered={state.buffered}
        onSeek={(n) => player.current?.seek(n)}
      />
      {state.failed && <span role="status">无法播放，请检查音源或重试</span>}
    </NowPlaying>
  );
}
