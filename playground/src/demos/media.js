const tracks = [
  ["云层之上", "Luna · 山间来信"],
  ["潮声", "Ari · 沿海公路"],
  ["日落之后", "Mira · 暮色"],
];

export const media = [
  {
    id: "NowPlaying",
    title: "媒体控制",
    icon: "M4 18V6l12 6zM20 6v12",
    hint: "切换曲目或播放状态，预览不播放音频",
    note: "由宿主提供曲目与播放状态。缓冲期间禁用操作。可传入 artwork 设置封面。",
    initial: { track: 0, playing: false, buffering: false },
    binding: ["playing", "false"],
    react:
      '<NowPlaying title="云层之上" artist="Luna" playing={playing} onToggle={() => setPlaying(!playing)} disablePrevious disableNext />',
    vue: '<NowPlaying title="云层之上" artist="Luna" :playing="playing" @toggle="playing = !playing" disable-previous disable-next />',
    render({ C, ui, el, wrap, btn, set, schedule }) {
      const skip = (delta) => {
        set({ track: (ui.track + delta + tracks.length) % tracks.length, buffering: true });
        schedule(() => set({ buffering: false }), 720);
      };
      const [title, artist] = tracks[ui.track];
      return wrap(
        "stack wide",
        el(C, {
          title,
          artist,
          playing: ui.playing,
          buffering: ui.buffering,
          onToggle: () => set({ playing: !ui.playing }),
          onPrevious: () => skip(-1),
          onNext: () => skip(1),
        }),
        btn(ui.buffering ? "结束缓冲" : "模拟缓冲", () => {
          set({ buffering: !ui.buffering });
          if (ui.buffering) schedule(() => set({ buffering: false }), 1800);
        }),
      );
    },
  },
  {
    id: "Volume",
    title: "音量与静音",
    icon: "M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12",
    hint: "拖动滑杆，点扬声器静音或恢复音量",
    note: "数值范围为 0 到 100，只改变应用内状态。再次点击扬声器可恢复最近一次非零音量。",
    initial: { volume: 62 },
    binding: ["volume", "62"],
    react: "<Volume value={volume} onValueChange={setVolume} />",
    vue: '<Volume v-model:value="volume" />',
    render({ C, ui, el, wrap, set }) {
      return wrap("wide demo-center", el(C, { value: ui.volume, onValueChange: (volume) => set({ volume }) }));
    },
  },
  {
    id: "Battery",
    title: "电量指示",
    icon: "M2 6h17v12H2zM22 10v4M6 10v4m4-4v4",
    hint: "比较充电、低电量和未获取到数据的状态",
    note: "应用传入百分比和充电状态，省略 value 时显示电量未知。",
    initial: { value: 76, charging: true },
    react: "<Battery value={76} charging />",
    vue: '<Battery :value="76" charging />',
    render({ C, ui, wrap, btn, el, set }) {
      return wrap(
        "stack wide",
        el(C, ui),
        wrap(
          "inline",
          ...[
            ["低电量", 12],
            ["充电", 76],
            ["满电", 100],
            ["未知", undefined],
          ].map(([s, value]) => btn(s, () => set({ value, charging: value === 76 }))),
        ),
      );
    },
  },
  {
    id: "Connectivity",
    title: "连接状态",
    icon: "M2 8q10-9 20 0M5 12q7-6 14 0M9 16q3-3 6 0M12 19v.3",
    hint: "模拟断开后点击重试，等待连接恢复",
    note: "由应用传入连接状态。retryable 打开重试入口，组件不访问设备网络设置。",
    initial: { state: "offline" },
    binding: ["online", "false"],
    react: '<Connectivity state={online ? "online" : "offline"} retryable onRetry={() => setOnline(true)} />',
    vue: "<Connectivity :state=\"online ? 'online' : 'offline'\" retryable @retry=\"online = true\" />",
    render({ C, ui, el, wrap, btn, set, cancel, schedule }) {
      const reconnect = () => {
        set({ state: "connecting" });
        schedule(() => set({ state: "online" }), 1250);
      };
      return wrap(
        "stack wide",
        el(C, { state: ui.state, name: "TideGlass Studio", retryable: true, onRetry: reconnect }),
        btn(ui.state === "offline" ? "模拟连接" : "模拟断开", () => {
          cancel();
          if (ui.state === "offline") reconnect();
          else set({ state: "offline" });
        }),
      );
    },
  },
];
