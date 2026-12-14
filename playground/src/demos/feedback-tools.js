const steps = ["选择", "确认", "同步", "完成"];
const marks = [
  "M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM5 10a7 7 0 0 0 14 0M12 17v5",
  "M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5",
  "M4 5v9a8 8 0 0 0 16 0V5h-5v9a3 3 0 0 1-6 0V5ZM4 9h5m6 0h5",
  "M2 12h20M7 5v14m10-14v14",
  "M6 3h12v18l-6-5-6 5Z",
  "M6 3v18l12-9ZM21 4v16",
  "M5 12a7 7 0 1 1 14 0A7 7 0 1 1 5 12Zm5 0a2 2 0 1 0 4 0 2 2 0 0 0-4 0Z",
  "M3 3h8v8H3ZM3 15h8v6H3Zm12 0h6v6h-6ZM16 6h1m3 4h1m-6-1h.5",
];
export const feedbackTools = [
  {
    id: "VoiceRecorder",
    title: "按住说话",
    icon: marks[0],
    hint: "按住开始，上滑取消；也可以按回车开始与结束",
    note: "控件只反馈录音手势与计时。由应用在 start、finish 和 cancel 中连接录音能力。当前音量波形是示意。",
    transient: true,
    initial: { message: "仅演示手势，不会录音" },
    react: "<VoiceRecorder onFinish={ms=>console.log(ms)} onCancel={reason=>console.log(reason)} />",
    vue: '<VoiceRecorder @finish="ms=>console.log(ms)" @cancel="reason=>console.log(reason)" />',
    render({ C, el, ui, set, wrap, hint }) {
      return wrap(
        "stack",
        el(C, {
          onStart: () => set({ message: "计时中" }),
          onFinish: (ms) => set({ message: "已完成 · " + (ms / 1000).toFixed(1) + " 秒" }),
          onCancel: () => set({ message: "已取消" }),
        }),
        hint(ui.message),
      );
    },
  },
  {
    id: "MessageBubble",
    title: "消息气泡",
    icon: marks[1],
    hint: "发送一条消息，模拟发送失败后可直接重试",
    note: "status 表示发送状态，修改 replayKey 可对同一段文字重新播放入场。",
    initial: { status: "read", run: 0 },
    transient: true,
    react: '<MessageBubble text="山顶见。" status="read" />',
    vue: '<MessageBubble text="山顶见。" status="read" />',
    render({ C, el, ui, set, schedule, wrap, btn }) {
      function send(fail) {
        set({ status: "sending", run: ui.run + 1 });
        schedule(() => {
          set({ status: fail ? "failed" : "sent" });
          if (!fail) schedule(() => set({ status: "read" }), 820);
        }, 710);
      }
      return wrap(
        "stack wide",
        wrap(
          "tg-thread-demo",
          el(C, { side: "incoming", text: "等日出，要一起吗？" }),
          el(C, {
            text: "好，明早六点山顶见。",
            status: ui.status,
            replayKey: ui.run,
            onRetry: () => send(false),
          }),
        ),
        wrap(
          "inline",
          btn("发送", () => send(false)),
          btn("模拟失败", () => send(true)),
        ),
      );
    },
  },
  {
    id: "MagneticDrop",
    title: "磁吸拖放",
    icon: marks[2],
    hint: "把左侧照片拖入收藏夹，在外面松手会弹回",
    note: "接近目标时会吸附，只有在目标范围内松手才通知应用。键盘用户可按回车。",
    initial: { n: 0 },
    react: '<MagneticDrop label="照片" targetLabel="收藏夹" onDrop={()=>console.log("已收藏")} />',
    vue: '<MagneticDrop label="照片" target-label="收藏夹" @drop="() => console.log(1)" />',
    render({ C, el, ui, set, wrap, hint }) {
      return wrap("stack", el(C, { onDrop: () => set({ n: ui.n + 1 }) }), hint("已收藏 " + ui.n + " 张照片"));
    },
  },
  {
    id: "LiquidSteps",
    title: "液态步骤条",
    icon: marks[3],
    hint: "点击步骤切换进度，或按顺序走完整个流程",
    note: "value 从 0 开始，等于步骤数时全部完成。",
    initial: { step: 1 },
    binding: ["step", "1"],
    setup: "const items=" + JSON.stringify(steps) + ";",
    react: "<LiquidSteps items={items} value={step} onValueChange={setStep}/>",
    vue: '<LiquidSteps :items="items" v-model:value="step" />',
    render({ C, el, ui, set, wrap, btn }) {
      const n = ui.step;
      return wrap(
        "stack wide",
        el(C, { value: n, items: steps, onValueChange: (step) => set({ step }) }),
        wrap(
          "inline",
          btn("上一步", () => set({ step: Math.max(0, n - 1) })),
          btn(n === steps.length ? "重新开始" : n === 3 ? "完成" : "下一步", () => set({ step: (n + 1) % 5 })),
        ),
      );
    },
  },
  {
    id: "CollectButton",
    title: "收藏反馈",
    icon: marks[4],
    hint: "点击书签，观察收藏和取消时的形变",
    note: "checked 与 checkedChange 可由应用控制，也可以使用 defaultChecked。",
    initial: { saved: false },
    binding: ["saved", "false"],
    react: "<CollectButton checked={saved} onCheckedChange={setSaved}/>",
    vue: '<CollectButton v-model:checked="saved"/>',
    render({ C, ui, el, set }) {
      return el(C, { checked: ui.saved, onCheckedChange: (saved) => set({ saved }) });
    },
  },
  {
    id: "MorphButton",
    title: "播放图标形变",
    icon: marks[5],
    hint: "点按播放与暂停，或切换为停止图标",
    note: "图标由两块连续变形的几何形状组成。value 表示当前按钮动作。",
    initial: { symbol: "play" },
    usesState: true,
    setup: {
      react: 'const [symbol,setSymbol]=useState<"play"|"pause"|"stop">("play");',
      vue: 'const symbol=ref<"play"|"pause"|"stop">("play");',
    },
    react: "<MorphButton value={symbol} onValueChange={setSymbol}/>",
    vue: '<MorphButton v-model:value="symbol"/>',
    render({ C, el, ui, set, wrap, btn }) {
      return wrap(
        "stack",
        el(C, { value: ui.symbol, onValueChange: (symbol) => set({ symbol }) }),
        wrap(
          "inline",
          btn("停止图标", () => set({ symbol: "stop" })),
          btn("回到播放", () => set({ symbol: "play" })),
        ),
      );
    },
  },
  {
    id: "RippleTransition",
    title: "水波转场",
    icon: marks[6],
    hint: "轻点卡片任意位置，下一页从触点向外展开",
    note: "把 x、y 设为卡片内归一化坐标。内容与 trigger 同时改变时执行一次转场。",
    initial: { run: 0, x: 0.5, y: 0.5 },
    binding: ["page", "0"],
    react:
      "<RippleTransition trigger={page}><button onClick={()=>setPage(page+1)}>第 {page+1} 页</button></RippleTransition>",
    vue: '<RippleTransition :trigger="page"><button @click="page++">第 {{page+1}} 页</button></RippleTransition>',
    render({ C, ui, el, cls, set, glyph }) {
      const i = ui.run % 3;
      return el(
        C,
        { trigger: ui.run, x: ui.x, y: ui.y },
        el(
          "button",
          {
            type: "button",
            ...cls("tg-wash-demo"),
            onClick: (e) => {
              const b = e.currentTarget.getBoundingClientRect();
              set({
                x: e.detail ? (e.clientX - b.left) / b.width : 0.5,
                y: e.detail ? (e.clientY - b.top) / b.height : 0.5,
                run: ui.run + 1,
              });
            },
          },
          glyph(["map", "compass", "heart"][i]),
          el("strong", {}, ["山间的清晨", "沿岸步道", "收藏的风景"][i]),
          el("span", {}, "0" + (i + 1) + "  /  03"),
        ),
      );
    },
  },
  {
    id: "Dissolve",
    title: "水滴消散",
    icon: marks[7],
    hint: "让卡片散开成水珠，动画中可再次点击反向聚合",
    note: "hidden 隐藏内容并暂停交互，保留内部状态和原有布局。",
    initial: { off: false },
    binding: ["off", "false"],
    react: "<><Dissolve hidden={off}>旅行手记</Dissolve><button onClick={()=>setOff(!off)}>切换</button></>",
    vue: '<Dissolve :hidden="off">旅行手记</Dissolve><button @click="off=!off">切换</button>',
    render({ C, el, ui, set, wrap, lib, cls, glyph, btn }) {
      return wrap(
        "stack tg-wash-wrap",
        el(
          C,
          { hidden: ui.off },
          el(
            lib.Glass,
            cls("tg-wash-demo"),
            glyph("compass"),
            el("strong", {}, "风从湖面吹来"),
            el("span", {}, "山湖日记 · 06 / 16"),
          ),
        ),
        btn(ui.off ? "重新聚合" : "消散", () => set({ off: !ui.off })),
      );
    },
  },
];
