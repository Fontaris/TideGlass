const trips = [
  {
    name: "白沙湾",
    kind: "海岸",
    time: "05:48",
    note: "从东边的石阶下到海滩，等第一束光。",
    tags: ["日出", "散步"],
  },
  {
    name: "松林小径",
    kind: "山林",
    time: "08:20",
    note: "沿着溪流往上走，木桥边有一张长椅。",
    tags: ["徒步"],
  },
  {
    name: "青屿灯塔",
    kind: "海岸",
    time: "16:12",
    note: "坐最慢的一班船，在甲板上看海鸟。",
    tags: ["渡船", "摄影"],
  },
  {
    name: "观星坡",
    kind: "山林",
    time: "19:45",
    note: "天黑前上山，越过松林就能看到银河。",
    tags: ["星空", "摄影"],
  },
  {
    name: "西岸码头",
    kind: "海岸",
    time: "18:32",
    note: "走到栈桥的尽头，看灯一盏一盏亮起来。",
    tags: ["日落"],
  },
];
const filters = ["海岸", "山林"].map((label) => ({ label, value: label }));
const tags = ["日出", "摄影", "散步"].map((label) => ({ label, value: label }));
const names = trips.map((item) => item.name);
const undoSetup = {
  react: "const [saved,setSaved] = useState(true);",
  vue: "const saved=ref(true);",
};
const sampleTags = '["日出","散步"]';

function collection({ lib, ui, set, wrap, btn, el, cls, glyph }) {
  const saved = trips.filter((t) => !ui.removed.includes(t.name));
  const rows = saved.filter((t) => !ui.filters.length || ui.filters.includes(t.kind));
  const page = Math.min(ui.page, rows.length);
  const current = rows[page - 1];
  const last = ui.last;
  function remove(item) {
    set({
      removed: [...ui.removed, item.name],
      last: item.name,
      editing: false,
      page: Math.max(1, Math.min(page, rows.length - 1)),
    });
  }
  function undo() {
    const removed = ui.removed.filter((name) => name !== last);
    const all = trips.filter((t) => !removed.includes(t.name) && (!ui.filters.length || ui.filters.includes(t.kind)));
    const restored = all.findIndex((t) => t.name === last);
    set({
      removed,
      last: null,
      page: restored >= 0 ? restored + 1 : Math.max(1, page),
      editing: false,
    });
  }
  function renderPage(slot) {
    const i = typeof slot === "number" ? slot : slot.page;
    const item = rows[i - 1];
    const labels = ui.labels[item.name] ?? item.tags;
    return el(
      lib.Glass,
      { ...cls("tg-plaque itinerary"), key: item.name },
      wrap(
        "trip-heading",
        el("small", {}, item.kind + "　/　" + item.time),
        el(
          "button",
          {
            type: "button",
            "aria-label": "移出收藏 " + item.name,
            ...cls("trip-remove"),
            onClick: () => remove(item),
          },
          glyph("heart"),
        ),
      ),
      el("strong", {}, item.name),
      el("p", {}, item.note),
      wrap(
        "trip-tags",
        el("span", {}, labels.map((tag) => "#" + tag).join("  ") || "尚未添加标签"),
        el(
          "button",
          {
            type: "button",
            "aria-expanded": ui.editing && page === i,
            onClick: () => set({ editing: !ui.editing, last: null }),
          },
          ui.editing && page === i ? "完成" : "编辑标签",
        ),
      ),
    );
  }
  return wrap(
    "collection",
    el(lib.FilterChips, {
      items: filters.map((item) => ({ ...item, count: saved.filter((t) => t.kind === item.value).length })),
      label: "按地点筛选",
      value: ui.filters,
      onValueChange: (value) => set({ filters: value, page: 1, editing: false }),
    }),
    rows.length
      ? el(
          lib.Carousel,
          {
            count: rows.length,
            value: page,
            label: "我的收藏",
            onValueChange: (value) => set({ page: value, editing: false }),
          },
          renderPage,
        )
      : wrap(
          "stack",
          el("span", {}, saved.length ? "当前分类已空" : "收藏已清空"),
          btn(saved.length ? "查看全部" : "恢复全部", () =>
            set(saved.length ? { filters: [], page: 1 } : { filters: [], removed: [], last: null, page: 1 }),
          ),
        ),
    ui.editing && current
      ? el(lib.TokenField, {
          key: current.name,
          limit: 4,
          label: "行程标签",
          value: ui.labels[current.name] ?? current.tags,
          onValueChange: (value) => set({ labels: { ...ui.labels, [current.name]: value } }),
        })
      : null,
    last
      ? el(lib.UndoNotice, {
          key: last,
          message: "已移出「" + last + "」",
          onUndo: undo,
          onDismiss: () => set({ last: null }),
        })
      : null,
  );
}
export const browse = [
  {
    id: "Carousel",
    title: "横滑分页",
    icon: "M5 4h14v16H5zM1 7v10M23 7v10M10 16h4",
    hint: "左右滑动收藏卡片，拖动圆点切页。点心形可移出并撤销，也能编辑标签",
    note: "页码从 1 开始，只挂载当前页和相邻两页。示例在轮播外组合了 FilterChips、TokenField 和 UndoNotice。焦点在卡片组时可以用方向键切换。",
    initial: { page: 1, filters: [], labels: {}, last: null, editing: false, removed: [] },
    binding: ["page", "1"],
    setup: "const places=" + JSON.stringify(names) + ";",
    imports: "Carousel, Glass",
    react:
      '<Carousel count={places.length} value={page} onValueChange={setPage} label="我的收藏">\n  {n => <Glass style={{padding:32,borderRadius:26}}>{places[n-1]}</Glass>}\n</Carousel>',
    vue: '<Carousel :count="places.length" v-model:value="page" label="我的收藏" v-slot="{page:n}">\n  <Glass style="padding:32px;border-radius:26px">{{ places[n-1] }}</Glass>\n</Carousel>',
    render: collection,
  },
  {
    id: "FilterChips",
    title: "条件筛选",
    icon: "M3 5h18M6 12h12M9 19h6",
    hint: "选择一个或多个标签筛选行程，再次点按取消。最多同时选择两个",
    note: "value 保存选中项的键。limit 为 1 时点按新项直接替换，其他上限只禁用尚未选中的项。每项可以显示数量或单独禁用。",
    initial: { selected: [] },
    setup: "const items=" + JSON.stringify(tags) + ";",
    binding: ["selected", "[] as string[]"],
    react: "<FilterChips items={items} value={selected} onValueChange={setSelected} limit={2} />",
    vue: '<FilterChips :items="items" v-model:value="selected" :limit="2" />',
    render({ C, ui, set, el, wrap, lib, cls }) {
      const matches = trips.filter((t) => !ui.selected.length || ui.selected.some((tag) => t.tags.includes(tag)));
      return wrap(
        "collection",
        el(C, { items: tags, value: ui.selected, limit: 2, onValueChange: (selected) => set({ selected }) }),
        el(
          lib.Glass,
          cls("tg-plaque trip-results"),
          el("span", { role: "status" }, "行程 · " + matches.length),
          ...matches.map((item) =>
            el("div", { key: item.name }, el("span", {}, item.name), el("small", {}, item.time)),
          ),
        ),
      );
    },
  },
  {
    id: "TokenField",
    title: "标签输入",
    icon: "M3 4h10l9 9-9 9-10-10ZM8 8h.1",
    hint: "输入文字后按回车，或一次粘贴多个逗号分隔的标签。留空后按退格键可选中末项",
    note: "支持输入法合成、批量粘贴、重复提示和键盘删除。超出 limit 的内容保留在输入框。提供 name 可用 FormData.getAll 取得结果。",
    initial: { tags: ["日出", "散步"] },
    binding: ["tags", sampleTags],
    react: '<TokenField name="tags" value={tags} onValueChange={setTags} limit={5} />',
    vue: '<TokenField name="tags" v-model:value="tags" :limit="5" />',
    render({ C, ui, set, el, wrap }) {
      return wrap(
        "collection",
        el("span", {}, "行程标签　" + ui.tags.length + " / 5"),
        el(C, { name: "tags", value: ui.tags, limit: 5, onValueChange: (tags) => set({ tags }) }),
      );
    },
  },
  {
    id: "UndoNotice",
    title: "可撤销提示",
    icon: "M3 5v7h7M3 12Q8 4 15 6a7 7 0 0 1 0 14h-4",
    hint: "移出收藏后可以撤销。默认不设倒计时，关闭提示后可重新收藏",
    note: "onUndo 恢复业务数据，onDismiss 区分主动关闭和超时。可选 duration 使用毫秒，悬停、键盘聚焦或页面隐藏时暂停。相同消息的新操作使用新 key。",
    initial: { saved: true, open: false },
    usesState: true,
    setup: undoSetup,
    react:
      '{saved ? <button onClick={()=>setSaved(false)}>移出收藏</button> :\n  <UndoNotice message="已移出收藏" onUndo={()=>setSaved(true)}/>}',
    vue: '<button v-if="saved" @click="saved=false">移出收藏</button>\n<UndoNotice v-else message="已移出收藏" @undo="saved=true"/>',
    render({ C, ui, set, el, wrap, lib, cls, btn, glyph }) {
      return wrap(
        "collection",
        el(
          lib.Glass,
          cls("tg-plaque single-trip"),
          glyph("compass"),
          el("strong", {}, "白沙湾"),
          btn(ui.saved ? "移出收藏" : "重新收藏", () => set({ saved: !ui.saved, open: ui.saved })),
        ),
        ui.open
          ? el(C, {
              message: "已移出收藏",
              onUndo: () => set({ open: false, saved: true }),
              onDismiss: () => set({ open: false }),
            })
          : null,
      );
    },
  },
];
