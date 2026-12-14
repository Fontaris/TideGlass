const notes = ["山间的清晨", "沿湖散步", "日落之前", "穿过云层", "林间小径", "北岸的渡船", "雪线之上", "夜色渐深"];
const reminders = ["已保存到收藏", "已同步至云端", "下载完成"];
const initial = { brightness: 68, volume: 46, wifi: true, focus: false };

function panelCode(mode = "ios26") {
  const react = (layout) => '<ControlPanel layout="' + layout + '" value={settings} onValueChange={setSettings} />';
  const vue = (layout) => '<ControlPanel layout="' + layout + '" v-model:value="settings" />';
  if (mode === "compare")
    return {
      react:
        '<div style={{ display:"flex", gap:20, flexWrap:"wrap" }}>\n  ' +
        react("ios18") +
        "\n  " +
        react("ios26") +
        "\n</div>",
      vue: '<div style="display:flex;gap:20px;flex-wrap:wrap">\n  ' + vue("ios18") + "\n  " + vue("ios26") + "\n</div>",
    };
  return { react: react(mode), vue: vue(mode) };
}

export const panel = {
  id: "ControlPanel",
  title: "控制中心",
  icon: "M3 4h10v7H3zM17 4h4v16h-4zM3 15h10v5H3z",
  hint: "上下滑动切换分组，长按展开控制，点左上角加号编辑快捷项",
  note: "两版布局共用全局材质和控制数据。音乐、设备和系统操作只在预览中模拟。可用 onAction 接入应用自己的快捷操作。",
  initial: { settings: initial, mode: "ios26", visited: ["ios26"] },
  binding: ["settings", JSON.stringify(initial)],
  ...panelCode(),
  codeFor: ({ mode }) => panelCode(mode),
  render({ C, el, ui, cls, wrap, set, schedule, cancel }) {
    const modes = { ios18: "iOS 18", ios26: "iOS 26", compare: "并排对比", compact: "精简" };
    const update = (settings) => {
      set({ settings });
      if (!settings.playing) {
        cancel();
        return;
      }
      schedule(
        () => {
          const now = ui.settings;
          if (!now.playing) return;
          const n = (now.position ?? 34) + 1;
          update({ ...now, position: n % 100, track: n === 100 ? ((now.track ?? 0) + 1) % 3 : now.track });
        },
        [2380, 1950, 2470][settings.track ?? 0],
      );
    };
    const show = (layout) =>
      el(
        "div",
        {
          ...cls("cc-example"),
          key: layout,
          hidden: ui.mode !== layout && (ui.mode !== "compare" || layout === "compact"),
        },
        ui.mode === "compare" ? el("span", { ...cls("cc-caption") }, modes[layout]) : null,
        el(C, { key: "controls", layout, value: ui.settings, onValueChange: update }),
      );
    return el(
      "div",
      { ...cls("cc-studio"), "data-mode": ui.mode },
      el(
        "div",
        { ...cls("cc-modes"), role: "group", "aria-label": "控制中心布局" },
        ...Object.entries(modes).map(([name, label]) =>
          el(
            "button",
            {
              type: "button",
              key: name,
              "data-mode-id": name,
              "aria-pressed": ui.mode === name,
              onClick: () => {
                const opened = name === "compare" ? ["ios18", "ios26"] : [name];
                set({ mode: name, visited: [...new Set([...ui.visited, ...opened])] });
              },
            },
            label,
          ),
        ),
      ),
      wrap("cc-examples", ...["ios18", "ios26", "compact"].filter((id) => ui.visited.includes(id)).map(show)),
    );
  },
};

export const pickers = [
  {
    id: "DatePicker",
    title: "日期滚轮",
    icon: "M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2m-8 3h2",
    hint: "滚动或拖动年月日，也可以用方向键调整",
    note: "使用 YYYY-MM-DD。通过 min、max 限制可选日期，切换月份或年份时自动调整至有效日期。",
    initial: { date: "2028-02-29" },
    binding: ["date", '"2028-02-29"'],
    react: '<DatePicker value={date} min="2020-01-01" max="2040-12-31" onValueChange={setDate} />',
    vue: '<DatePicker v-model:value="date" min="2020-01-01" max="2040-12-31" />',
    render({ C, el, ui, set, wrap }) {
      return wrap(
        "stack wide",
        el("output", {}, ui.date),
        el(C, {
          value: ui.date,
          min: "2020-01-01",
          max: "2040-12-31",
          onValueChange: (date) => set({ date }),
        }),
      );
    },
  },
  {
    id: "TimePicker",
    title: "时间滚轮",
    icon: "M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20M12 6v6l4 2",
    hint: "拖动小时和分钟，切换分钟步长",
    note: "使用 24 小时制 HH:mm。minuteStep 应为能整除 60 的正整数，未对齐的分钟向下取整。",
    initial: { time: "08:30", step: 5 },
    binding: ["time", '"08:30"'],
    react: "<TimePicker value={time} minuteStep={5} onValueChange={setTime} />",
    vue: '<TimePicker v-model:value="time" :minute-step="5" />',
    render({ C, el, ui, set, wrap, btn }) {
      return wrap(
        "stack wide",
        el("output", {}, ui.time),
        el(C, { value: ui.time, minuteStep: ui.step, onValueChange: (time) => set({ time }) }),
        wrap(
          "inline",
          ...[1, 5, 15].map((step) =>
            btn(step + " 分钟", () => {
              const minutes = Math.floor(Number(ui.time.slice(3)) / step) * step;
              set({ step, time: ui.time.slice(0, 3) + String(minutes).padStart(2, "0") });
            }),
          ),
        ),
      );
    },
  },
];

export const gestures = [
  {
    id: "LongPress",
    title: "长按展开",
    icon: "M9 13V5a2 2 0 0 1 4 0v6l5 1q3 1 2 5l-2 4h-8l-6-7q-1-3 2-2l3 2M5 7Q4 3 7 2",
    hint: "按住 450 毫秒展开，也可以点按或用键盘操作",
    note: "移动超过 10 像素取消长按。按 Esc 收起并将焦点还给触发按钮。delay 以毫秒为单位。",
    initial: { quiet: false },
    react: '<LongPress label="专注模式" delay={450}>提醒已静音</LongPress>',
    vue: '<LongPress label="专注模式" :delay="450">提醒已静音</LongPress>',
    render({ C, ui, lib, wrap, el, set }) {
      return wrap(
        "stack wide",
        el(
          C,
          { label: "专注模式" },
          wrap(
            "tg-focus-toggle",
            "静音提醒",
            el(lib.Switch, {
              "aria-label": "静音提醒",
              checked: ui.quiet,
              onCheckedChange: (quiet) => set({ quiet }),
            }),
          ),
        ),
      );
    },
  },
  {
    id: "PullToRefresh",
    title: "下拉刷新",
    icon: "M12 2v12m-5-5 5 5 5-5M4 14a8 8 0 0 0 16 0",
    hint: "从列表顶部往下拉，出现松开刷新后释放",
    note: "只有列表位于顶部且超过阈值才触发刷新。应用在请求期间设置 refreshing，也可以点击上方按钮。",
    initial: { busy: false, round: 0 },
    binding: ["busy", "false"],
    action: "refresh",
    react: "<PullToRefresh refreshing={busy} onRefresh={refresh}><p>旅行手记</p></PullToRefresh>",
    vue: '<PullToRefresh :refreshing="busy" @refresh="refresh"><p>旅行手记</p></PullToRefresh>',
    render({ C, ui, wrap, el, cls, set, schedule }) {
      const refresh = () => {
        if (ui.busy) return;
        set({ busy: true });
        schedule(() => set({ busy: false, round: ui.round + 1 }), 1050);
      };
      const rows = notes.map((_, i) => notes[(i + ui.round) % notes.length]);
      return wrap(
        "stack wide",
        el(
          C,
          {
            refreshing: ui.busy,
            onRefresh: refresh,
            label: ui.round ? "已更新 " + ui.round + " 次 · 再次刷新" : "刷新列表",
          },
          el(
            "ol",
            cls("chapter-list"),
            ...rows.map((title, i) => el("li", { key: title }, el("small", {}, String(i + 1).padStart(2, "0")), title)),
          ),
        ),
      );
    },
  },
  {
    id: "Toast",
    title: "动态通知",
    icon: "M5 17h14l-2-4V9a5 5 0 0 0-10 0v4zM10 20q2 3 4 0",
    hint: "连续发送通知，悬停或聚焦可暂停计时",
    note: "按顺序展示消息，相同内容只展示一次。dismiss 返回当前文字，由应用移除已关闭的消息。duration 设为 0 时保留至手动关闭。",
    initial: { queue: [], index: 0 },
    binding: ["queue", '["已保存到收藏","已同步至云端"]'],
    react: "<Toast messages={queue} onDismiss={text => setQueue(items => items.filter(item => item !== text))} />",
    vue: '<Toast :messages="queue" @dismiss="text => queue = queue.filter(item => item !== text)" />',
    render({ C, el, ui, wrap, btn, set, hint }) {
      function push(message) {
        set({ queue: [...new Set([...ui.queue, message])] });
      }
      function send() {
        push(reminders[ui.index % reminders.length]);
        set({ index: ui.index + 1 });
      }
      return wrap(
        "stack wide",
        wrap(
          "notice-slot",
          ui.queue.length
            ? el(C, {
                messages: ui.queue,
                duration: 3600,
                onDismiss: (text) => set({ queue: ui.queue.filter((s) => s !== text) }),
              })
            : hint("暂无通知"),
        ),
        wrap(
          "inline",
          btn("发送通知", send),
          btn("重复发送", () => push(ui.queue[0] ?? reminders[0])),
        ),
      );
    },
  },
];
