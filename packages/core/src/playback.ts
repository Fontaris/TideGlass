interface Playback {
  playing: boolean;
  failed: boolean;
  time: number;
  duration: number;
  buffered: number;
}
export function idlePlayback(): Playback {
  return { playing: false, failed: false, time: 0, duration: 0, buffered: 0 };
}
export const seconds = (n: number, limit = Infinity) => (Number.isFinite(n) ? Math.min(limit, Math.max(n, 0)) : 0);
export function clockLabel(time: number) {
  const n = Math.floor(seconds(time));
  return Math.floor(n / 60) + ":" + String(n % 60).padStart(2, "0");
}

export function bindAudio(audio: HTMLAudioElement, src: string, update: (s: Playback) => void, end: () => void) {
  const controller = new AbortController();
  const { signal } = controller;
  let attempt = 0;
  const sync = () => {
    const duration = seconds(audio.duration);
    let buffered = 0;
    for (let i = 0; i < audio.buffered.length; i++) {
      if (audio.buffered.start(i) <= audio.currentTime && audio.buffered.end(i) >= audio.currentTime)
        buffered = audio.buffered.end(i);
    }
    update({
      playing: !audio.paused && !audio.ended,
      failed: !!audio.error,
      duration,
      time: seconds(audio.currentTime, duration),
      buffered,
    });
  };
  const start = async () => {
    const token = ++attempt;
    try {
      if (audio.error) audio.load();
      await audio.play();
    } catch {
      if (!signal.aborted && token === attempt) update({ ...idlePlayback(), failed: true });
    }
  };
  for (const name of ["timeupdate", "durationchange", "play", "pause", "playing", "progress", "error", "seeked"])
    audio.addEventListener(name, sync, { signal });
  audio.addEventListener(
    "ended",
    () => {
      sync();
      end();
    },
    { signal },
  );
  update(idlePlayback());
  audio.src = src;
  return {
    start,
    toggle() {
      if (audio.paused) void start();
      else {
        attempt++;
        audio.pause();
      }
    },
    seek(time: number) {
      if (seconds(audio.duration)) audio.currentTime = seconds(time, audio.duration);
    },
    dispose() {
      controller.abort();
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
    },
  };
}

export function attachSeek(input: HTMLInputElement, preview: (n: number | null) => void, commit: (n: number) => void) {
  const controller = new AbortController(),
    { signal } = controller;
  let id: number | undefined;
  const cancel = () => {
    if (id === undefined) return;
    id = undefined;
    preview(null);
  };
  input.addEventListener(
    "pointerdown",
    (e) => {
      if (e.button !== 0 || e.isPrimary === false) return;
      id = e.pointerId;
      input.setPointerCapture?.(id);
    },
    { signal },
  );
  input.addEventListener(
    "input",
    () => {
      if (id === undefined) commit(input.valueAsNumber);
      else preview(input.valueAsNumber);
    },
    { signal },
  );
  input.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerId === id) {
        const n = input.valueAsNumber;
        cancel();
        commit(n);
      }
    },
    { signal },
  );
  for (const name of ["pointercancel", "lostpointercapture", "blur"]) input.addEventListener(name, cancel, { signal });
  window.addEventListener("blur", cancel, { signal });
  return () => controller.abort();
}
