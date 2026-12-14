import cover from "./album.svg?inline";

const playlist = [
  ["湖面的风", "清晨电台", 218],
  ["云层之上", "青屿来信", 196],
  ["日落之后", "暮色唱片", 237],
];

export function listening({ el, lib, wrap, after, refresh }) {
  let track = 0,
    position = 36,
    playing = false,
    started = 0,
    tick = 0;
  const saved = new Set();
  function play(next) {
    playing = next;
    const id = ++tick;
    started = performance.now() - position * 1000;
    function loop() {
      if (!playing || id !== tick) return;
      position = (performance.now() - started) / 1000;
      if (position >= playlist[track][2]) return skip(1);
      refresh();
      after(100, loop);
    }
    if (playing) loop();
    else refresh();
  }
  function skip(delta) {
    position = 0;
    track = (track + delta + playlist.length) % playlist.length;
    play(playing);
  }
  return () => {
    const [title, artist, duration] = playlist[track];
    const levels = Array.from({ length: 18 }, (_, i) => {
      const wave = Math.sin(i * 0.61 + 4.1 * position) * Math.cos(i * 0.81 - 2.9 * position);
      return playing ? 0.14 + 0.85 * Math.abs(wave) : 0.13 + 0.055 * Math.sin(i * 1.2);
    });
    return wrap(
      "listening",
      el(
        lib.NowPlaying,
        {
          title,
          artist,
          artwork: cover,
          playing,
          onPrevious: () => skip(-1),
          onNext: () => skip(1),
          onToggle: () => play(!playing),
        },
        el(lib.MediaScrubber, {
          duration,
          value: position,
          buffered: duration,
          onSeek: (seconds) => {
            position = seconds;
            play(playing);
          },
        }),
      ),
      wrap(
        "listening-row",
        el(lib.VoiceActivity, { levels, label: "音乐波形" }),
        el(lib.ReactionButton, {
          key: track,
          label: "喜欢这首歌",
          value: saved.has(track),
          onValueChange: (on) => {
            if (on) saved.add(track);
            else saved.delete(track);
            refresh();
          },
        }),
      ),
      el(lib.Volume, { defaultValue: 58 }),
    );
  };
}

export function conversation({ el, lib, wrap, after, refresh }) {
  let status,
    length,
    reply = "",
    take = 0;
  function sent(ms) {
    const id = ++take;
    reply = "";
    length = Math.max(1, Math.round(ms / 1000));
    status = "sending";
    refresh();
    const update = (ms, next, text) =>
      after(ms, () => {
        if (id !== take) return;
        status = next;
        reply = text;
        refresh();
      });
    update(420, "sent", "");
    update(1020, "read", "typing");
    update(2410, "read", "好，湖边见！");
  }
  return () =>
    wrap(
      "conversation",
      wrap(
        "messages",
        el(lib.MessageBubble, { text: "出发了吗？山顶的云散了。", side: "incoming" }),
        length ? el(lib.MessageBubble, { text: "语音　" + length + "″", status, replayKey: take }) : null,
        reply === "typing"
          ? el(lib.TypingIndicator, {})
          : reply
            ? el(lib.MessageBubble, { text: reply, side: "incoming" })
            : null,
      ),
      el(lib.VoiceRecorder, { onFinish: sent }),
    );
}

export function trail({ v, el, lib, cls, wrap, after, refresh }) {
  let ready = false,
    percent = 0,
    phase = "idle";
  function prepare() {
    after(1180, () => {
      ready = true;
      refresh();
    });
  }
  function save() {
    const start = performance.now();
    function advance() {
      percent = Math.min(100, Math.round((performance.now() - start) / 32));
      phase = percent < 100 ? "loading" : "complete";
      refresh();
      if (percent < 100) after(80, advance);
      else
        after(460, () => {
          phase = "saved";
          refresh();
        });
    }
    advance();
  }
  const route = "M8 67C35 67 47 8 86 28S128 77 163 52S205 4 230 33S266 53 290 12";
  return () =>
    wrap(
      "trail",
      el(
        lib.LazyReveal,
        { ready, onEnter: prepare },
        wrap(
          "itinerary",
          wrap("trip-title", el("strong", {}, "青屿步道"), el("span", {}, "4.8 km")),
          el(
            "svg",
            { viewBox: "0 0 300 82", "aria-hidden": "true" },
            el("path", { d: route, [v ? "stroke-dasharray" : "strokeDasharray"]: "3 6", opacity: 0.58 }),
            el("path", {
              d: route,
              pathLength: 100,
              [v ? "stroke-dasharray" : "strokeDasharray"]: percent + " 100",
            }),
            ...[
              [8, 67],
              [86, 28],
              [163, 52],
              [290, 12],
            ].map(([cx, cy]) => el("circle", { key: cx, cx, cy, r: 4 })),
          ),
          wrap(
            "landmarks",
            el("span", {}, "湖畔"),
            el("span", {}, "松林"),
            el("span", {}, "云台"),
            el("span", {}, "山顶"),
          ),
        ),
      ),
      el(
        "div",
        { ...cls("trip-state"), "data-phase": phase },
        !ready
          ? null
          : phase === "idle"
            ? el(lib.SwipeConfirm, {
                label: "滑动保存离线地图",
                successLabel: "正在保存",
                onConfirm: () => after(360, save),
              })
            : phase === "saved"
              ? el(lib.ResultFeedback, { state: "success", message: "已保存离线地图" })
              : wrap(
                  "transfer",
                  wrap(
                    "trip-title",
                    el("span", {}, "正在保存"),
                    wrap("download-value", el(lib.RollingNumber, { value: percent, duration: 135 }), "%"),
                  ),
                  el(lib.LiquidProgress, { value: percent }),
                ),
      ),
    );
}
