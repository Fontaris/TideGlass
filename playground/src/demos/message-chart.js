const initialMessages = [
  { id: "1", sender: "小潮", text: "今天的海面很安静。", time: "09:03" },
  { id: "2", sender: "我", own: true, text: "等会儿去海边走走？", time: "09:04" },
  { id: "3", sender: "小潮", text: "好呀，先到灯塔再沿岸散步。", time: "09:05" },
  { id: "4", sender: "我", own: true, text: "午后的阳光很适合拍照。", time: "09:06" },
  { id: "5", sender: "小潮", text: "记得带上水和帽子。", time: "09:07" },
  { id: "6", sender: "我", own: true, text: "准备出发！", time: "09:08" },
];
const earlier = [
  { id: "-2", sender: "小潮", text: "早安！", time: "08:55" },
  { id: "-1", sender: "我", own: true, text: "早安，今天要一起出去吗？", time: "08:56" },
  { id: "0", sender: "小潮", text: "一起去看海吧。", time: "08:58" },
];
const week = [
  { label: "周一", value: 32 },
  { label: "周二", value: 46 },
  { label: "周三", value: 39 },
  { label: "周四", value: 72 },
  { label: "周五", value: 58 },
  { label: "周六", value: 90 },
  { label: "周日", value: 78 },
];

export const messageChart = [
  {
    id: "MessageScroller",
    title: "聊天消息滚动",
    icon: "M4 4h16v13H9l-5 4V4zM8 8h8M8 12h6",
    hint: "上滑查看以前的聊天，然后加载历史或添加新消息；返回最新可清除未读",
    note: "历史消息前插时保留原来的可见消息，追加消息只在靠近底部时自动跟随。消息 id 必须稳定且唯一；加载由业务层处理。也可传 renderMessage 自定义消息内容。",
    initial: { messages: initialMessages, hasMore: true, serial: 7 },
    setup: {
      react: "const seed=" + JSON.stringify(initialMessages) + ";\nconst [messages,setMessages]=useState(seed);",
      vue: "const seed=" + JSON.stringify(initialMessages) + ";\nconst messages=ref(seed);",
    },
    usesState: true,
    react:
      '<MessageScroller messages={messages} height={230} />\n<button onClick={()=>setMessages(prev=>[...prev,{id:String(prev.length+1),sender:"小潮",text:"又收到一条消息",time:"09:12",own:false}])}>收到新消息</button>',
    vue: '<MessageScroller :messages="messages" :height="230" />\n<button @click=\'messages=[...messages,{id:String(messages.length+1),sender:"小潮",text:"又收到一条消息",time:"09:12",own:false}]\'>收到新消息</button>',
    render({ C, ui, set, el, wrap, btn }) {
      return wrap(
        "stack",
        el(C, {
          messages: ui.messages,
          height: 228,
          hasMore: ui.hasMore,
          onLoadPrevious() {
            set({ messages: [...earlier, ...ui.messages], hasMore: false });
          },
        }),
        wrap(
          "inline",
          btn("收到新消息", () =>
            set({
              messages: [
                ...ui.messages,
                { id: String(ui.serial), sender: "小潮", text: "海风正好，我们到了。", time: "09:12" },
              ],
              serial: ui.serial + 1,
            }),
          ),
          btn("重置", () => set({ messages: initialMessages, hasMore: true, serial: 7 })),
        ),
      );
    },
  },
  {
    id: "Chart",
    title: "液态数据图表",
    icon: "M3 3v18h18M5 16l5-5 4 3 7-9",
    hint: "点击任意数据点查看数值；可用方向键切换，试试折线、柱状图和空状态",
    note: "自动根据正负数区间和可用宽度绘制 SVG 图形；点选事件返回原始数据点和索引。无法绘制的非有限数值会跳过。无数据时显示空状态。",
    initial: { type: "line", empty: false },
    setup: {
      react: "const data=" + JSON.stringify(week) + ';\nconst [type,setType]=useState<"line" | "bar">("line");',
      vue: "const data=" + JSON.stringify(week) + ';\nconst type=ref<"line" | "bar">("line");',
    },
    usesState: true,
    react: '<Chart data={data} type={type} label="本周访问量" />\n<button onClick={()=>setType("bar")}>柱状图</button>',
    vue: '<Chart :data="data" :type="type" label="本周访问量" />\n<button @click=\'type="bar"\'>柱状图</button>',
    render({ C, ui, set, el, wrap, btn }) {
      return wrap(
        "stack",
        el(C, { data: ui.empty ? [] : week, type: ui.type, label: "本周访问量" }),
        wrap(
          "inline",
          btn("折线图", () => set({ type: "line", empty: false })),
          btn("柱状图", () => set({ type: "bar", empty: false })),
          btn(ui.empty ? "恢复数据" : "空状态", () => set({ empty: !ui.empty })),
        ),
      );
    },
  },
];
