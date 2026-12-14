const seed = [0.08, 0.13, 0.22, 0.33, 0.56, 0.32, 0.11, 0.4, 0.76, 0.96, 0.7, 0.42, 0.22, 0.49, 0.28, 0.12, 0.06];
const downloadText = {
  idle: "等待下载",
  downloading: "下载中",
  paused: "已暂停",
  verifying: "正在确认",
  success: "下载完成",
  cancelled: "下载已取消",
  error: "连接中断",
};
const symbols = { heart: "喜欢", star: "星标", bookmark: "收藏" };

function reactionSource({ symbol, liked }) {
  const option = ' symbol="' + symbol + '"';
  return {
    binding: ["liked", String(liked)],
    react: "<ReactionButton" + option + " value={liked} onValueChange={setLiked} count={liked?129:128} />",
    vue: "<ReactionButton" + option + ' v-model:value="liked" :count="liked ? 129 : 128" />',
  };
}
function downloadSource({ state, value, unknown }) {
  const number = !unknown && ["downloading", "paused"].includes(state);
  const start = '<DownloadButton state="' + state + '" label="沿岸漫步.txt"';
  return {
    react: start + (number ? " value={" + value + "}" : "") + " onAction={setAction} />\n<output>{action}</output>",
    vue: start + (number ? ' :value="' + value + '"' : "") + ' @action="action=$event" />\n<output>{{action}}</output>',
  };
}
function typingSource({ paused }) {
  const tag = '<TypingIndicator label="对方正在输入"' + (paused ? " paused" : "") + " />";
  return { react: tag, vue: tag };
}
function levelSource({ levels }) {
  return { setup: "const levels=" + JSON.stringify(levels.map((n) => +n.toFixed(3))) + ";" };
}

function waveform({ C, ui, el, set, wrap, btn, cancel, schedule }) {
  function advance() {
    const phase = ui.phase + 0.34;
    const levels = seed.map((n, i) =>
      Math.min(
        1,
        0.055 + n * 0.32 + Math.abs(Math.sin(phase + i * 0.43)) * Math.abs(Math.sin(phase * 0.5 - i * 0.18)) * 0.76,
      ),
    );
    set({ phase, levels, running: true });
    schedule(advance, 82);
  }
  function stop() {
    cancel();
    set({ running: false });
  }
  return wrap(
    "stack feedback-demo",
    el(C, { levels: ui.levels, label: "模拟音量" }),
    wrap(
      "inline",
      btn(ui.running ? "暂停波形" : "模拟说话", ui.running ? stop : advance),
      btn("静音", () => {
        cancel();
        set({ levels: seed.map(() => 0), running: false });
      }),
    ),
  );
}
function download({ C, ui, el, set, wrap, btn, cancel, schedule, cls, lib }) {
  function tick() {
    const value = Math.min(100, ui.value + 4);
    if (value === 100) {
      set({ value, state: "verifying" });
      schedule(() => set({ state: "success" }), 820);
    } else {
      set({ value, state: "downloading" });
      schedule(tick, 154);
    }
  }
  function action(what) {
    cancel();
    if (what === "pause") return set({ state: "paused" });
    if (what === "open") return set({ opened: !ui.opened });
    set({ state: "downloading", value: what === "resume" ? ui.value : 0, opened: false });
    schedule(tick, 154);
  }
  const active = ui.state === "downloading" || ui.state === "paused";
  const stop = (state) => {
    cancel();
    set({ state });
  };
  return wrap(
    "stack feedback-demo",
    el(
      lib.Glass,
      cls("tg-plaque download-info"),
      el("strong", {}, "沿岸漫步.txt"),
      el("span", { role: "status" }, downloadText[ui.state]),
      active && !ui.unknown ? el("span", {}, ui.value + "%") : null,
    ),
    el(C, {
      state: ui.state,
      value: ui.unknown ? undefined : ui.value,
      label: "沿岸漫步.txt",
      onAction: action,
    }),
    ui.opened ? el(lib.Glass, cls("tg-plaque"), "第一站 · 白沙湾　→　第二站 · 青屿灯塔") : null,
    wrap(
      "inline",
      active ? btn("断开", () => stop("error")) : null,
      active ? btn("取消", () => stop("cancelled")) : null,
      ui.state === "success"
        ? btn("重新演示", () => set({ opened: false, state: "idle", value: 0 }))
        : btn(ui.unknown ? "显示进度" : "未知大小", () => set({ unknown: !ui.unknown })),
    ),
  );
}
export const communication = [
  {
    id: "ReactionButton",
    title: "喜欢与收藏",
    icon: "M12 21 4 13C-3 5 7 0 12 7c5-7 15-2 8 6Z",
    hint: "点按喜欢，再次点按取消。选择心形、星标或书签，对比水滴散开和回弹",
    note: "value 表示当前选中状态。count 可传实际数量。只在用户点按并选中时播放水滴，首次展示已有收藏时保持静止。",
    initial: { liked: false, symbol: "heart" },
    ...reactionSource({ liked: false, symbol: "heart" }),
    codeFor: reactionSource,
    render({ C, ui, set, el, wrap, btn }) {
      return wrap(
        "stack feedback-demo reaction-demo",
        el(C, {
          symbol: ui.symbol,
          value: ui.liked,
          onValueChange: (liked) => set({ liked }),
          count: ui.liked ? 129 : 128,
        }),
        wrap(
          "inline",
          ...Object.entries(symbols).map(([key, title]) => btn(title, () => set({ symbol: key, liked: false }))),
        ),
      );
    },
  },
  {
    id: "HoldToConfirm",
    title: "按住确认",
    icon: "M12 2a10 10 0 1 1-10 10M12 6a6 6 0 1 1-6 6M9 12l2 2 4-5",
    hint: "按住 0.9 秒完成。提前松开或移出按钮会取消，键盘可以按住空格或回车",
    note: "duration 以毫秒为单位，默认 900。onConfirm 或 @confirm 只触发一次。辅助激活可分两次完成。演示只计数，不提交数据。",
    initial: { count: 0 },
    binding: ["count", "0"],
    react: "<HoldToConfirm onConfirm={()=>setCount(n=>n+1)} />\n<output>已确认 {count} 次</output>",
    vue: '<HoldToConfirm @confirm="count++" />\n<output>已确认 {{count}} 次</output>',
    render({ C, ui, set, el, wrap, hint }) {
      return wrap(
        "stack feedback-demo",
        el(C, { onConfirm: () => set({ count: ui.count + 1 }) }),
        hint("已确认 " + ui.count + " 次"),
      );
    },
  },
  {
    id: "DownloadButton",
    title: "下载按钮",
    icon: "M12 2v13M6 9l6 6 6-6M4 16v5h16v-5",
    hint: "点击下载、暂停、继续，试试断开后重试。示例完全在本地运行",
    note: "state 表示下载阶段。value 在 0 到 100 之间，未知时省略。onAction 或 @action 只发出意图，由业务层操作文件和更新进度。",
    initial: { value: 0, state: "idle", unknown: false, opened: false },
    transient: true,
    setup: { react: 'const [action,setAction]=useState("");', vue: 'const action=ref("");' },
    usesState: true,
    ...downloadSource({ state: "idle" }),
    codeFor: downloadSource,
    render: download,
  },
  {
    id: "TypingIndicator",
    title: "正在输入",
    icon: "M5 18 3 21V6q0-2 2-2h14q2 0 2 2v10q0 2-2 2H5ZM7 11h.1M12 11h.1M17 11h.1",
    hint: "三个小水滴依次抬起。暂停或模拟消息到达，查看从等待到正文的过渡",
    note: "在对方开始输入时挂载，收到消息或对方停止输入时移除。paused 保留当前形状并暂停循环。",
    initial: { paused: false, arrived: false },
    ...typingSource({ paused: false }),
    codeFor: typingSource,
    render({ C, ui, el, wrap, btn, set, lib, cls }) {
      return wrap(
        "stack feedback-demo",
        ui.arrived
          ? el(lib.Glass, { ...cls("tg-plaque reply"), role: "status" }, "好，明早在白沙湾见。")
          : el(C, { paused: ui.paused, label: "对方正在输入" }),
        wrap(
          "inline",
          ui.arrived ? null : btn(ui.paused ? "继续" : "暂停", () => set({ paused: !ui.paused })),
          btn(ui.arrived ? "再次输入" : "收到消息", () => set({ arrived: !ui.arrived, paused: false })),
        ),
      );
    },
  },
  {
    id: "VoiceActivity",
    title: "语音电平",
    icon: "M3 10v4m4-8v12M12 3v18m5-14v10m4-7v4",
    hint: "点按模拟说话，观察水滴随音量伸缩。演示没有开启麦克风",
    note: "levels 传入 0 到 1 的数值数组，超过 24 项时按区间保留峰值。由应用提供数据，组件只负责显示。",
    initial: { levels: seed, phase: 0, running: false },
    transient: true,
    ...levelSource({ levels: seed }),
    codeFor: levelSource,
    react: '<VoiceActivity levels={levels} label="录音音量" />',
    vue: '<VoiceActivity :levels="levels" label="录音音量" />',
    render: waveform,
  },
  {
    id: "DropletBurst",
    title: "水滴散开",
    icon: "M12 2v4m0 12v4M2 12h4m12 0h4M5 5l3 3m8 8 3 3M5 19l3-3m8-8 3-3",
    hint: "点按中心触发一次水滴散开。连续点击可从头播放，切换背景观察水滴折射",
    note: "将按钮或图标放进组件，改变 trigger 可以重新播放。保留子元素的焦点和状态。开启减少动态效果后隐藏粒子。",
    initial: { pulse: 0 },
    binding: ["pulse", "0"],
    imports: "DropletBurst, PressSurface",
    react:
      "<DropletBurst trigger={pulse}>\n  <PressSurface onClick={()=>setPulse(n=>n+1)}>轻触</PressSurface>\n</DropletBurst>",
    vue: '<DropletBurst :trigger="pulse">\n  <PressSurface @click="pulse++">轻触</PressSurface>\n</DropletBurst>',
    render({ C, ui, el, set, wrap, lib }) {
      return wrap(
        "burst-demo",
        el(C, { trigger: ui.pulse }, el(lib.PressSurface, { onClick: () => set({ pulse: ui.pulse + 1 }) }, "轻触")),
      );
    },
  },
];
