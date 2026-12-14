const regions = ["杭州", "苏州", "上海", "北京", "深圳"].map((value) => ({ value, label: value }));
const quality = [
  { value: "auto", label: "自动" },
  { value: "high", label: "高清" },
  { value: "raw", label: "原图", disabled: true },
];
const setup = "const items = " + JSON.stringify(quality, null, 2) + ";";

function choose({ C, el, set, ui }) {
  return el(C, {
    items: quality,
    value: ui.quality,
    size: "lg",
    "aria-label": "图片质量",
    onValueChange: (quality) => set({ quality }),
  });
}

export const forms = [
  {
    id: "Input",
    title: "输入框",
    icon: "M4 6h16q2 0 2 2v8q0 2-2 2H4q-2 0-2-2V8q0-2 2-2Zm4 3v6",
    hint: "输入相册名称，点击右侧清除按钮重新填写",
    note: "支持受控值、清空和原生输入属性。",
    initial: { name: "山间的清晨" },
    binding: ["name", '"山间的清晨"'],
    react: '<Input clearable aria-label="相册名称" value={name} onValueChange={setName} />',
    vue: '<Input clearable aria-label="相册名称" v-model:value="name" />',
    render({ C, el, set, ui }) {
      return el(C, {
        "aria-label": "相册名称",
        placeholder: "相册名称",
        size: "lg",
        clearable: true,
        value: ui.name,
        onValueChange: (name) => set({ name }),
      });
    },
  },
  {
    id: "SearchField",
    title: "搜索框",
    icon: "M17.5 10.5a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 5 5",
    hint: "输入城市名筛选，清空后显示全部城市",
    note: "输入时实时更新查询词，可用 Escape 清空。",
    initial: { query: "" },
    binding: ["query", '""'],
    react: '<SearchField aria-label="搜索城市" value={query} onValueChange={setQuery} />',
    vue: '<SearchField aria-label="搜索城市" v-model:value="query" />',
    render({ C, el, set, ui, wrap, hint }) {
      const names = regions.filter((item) => item.label.includes(ui.query.trim())).map((item) => item.label);
      return wrap(
        "stack wide",
        el(C, {
          "aria-label": "搜索城市",
          placeholder: "搜索城市",
          size: "lg",
          value: ui.query,
          onValueChange: (query) => set({ query }),
        }),
        hint(names.join(" · ") || "没有匹配的城市"),
      );
    },
  },
  {
    id: "Checkbox",
    title: "复选框",
    icon: "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2Zm2 9 3 3 7-7",
    hint: "选择照片和视频，观察全选框的半选状态",
    note: "checked 控制选中，indeterminate 表示部分选中。",
    initial: { photos: true, videos: false },
    binding: ["checked", "true"],
    react: "<label><Checkbox checked={checked} onCheckedChange={setChecked} /> 照片</label>",
    vue: '<label><Checkbox v-model:checked="checked" /> 照片</label>',
    render({ C, lib, ui, el, cls, set }) {
      const option = (title, checked, onCheckedChange, indeterminate = false) =>
        el("label", {}, el(C, { checked, onCheckedChange, indeterminate }), title);
      return el(
        lib.Glass,
        cls("form-options"),
        option("全部选择", ui.photos && ui.videos, (all) => set({ photos: all, videos: all }), ui.photos !== ui.videos),
        option("照片", ui.photos, (photos) => set({ photos })),
        option("视频", ui.videos, (videos) => set({ videos })),
      );
    },
  },
  {
    id: "RadioGroup",
    title: "单选组",
    icon: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
    hint: "使用方向键切换图片质量，禁用项会被跳过",
    note: "同组只能选择一项。orientation 可设为 horizontal。",
    initial: { quality: "auto" },
    binding: ["value", '"auto"'],
    setup,
    react: '<RadioGroup items={items} value={value} onValueChange={setValue} aria-label="图片质量" />',
    vue: '<RadioGroup :items="items" v-model:value="value" aria-label="图片质量" />',
    render(context) {
      const { lib, el, cls } = context;
      return el(lib.Glass, cls("form-options"), el("strong", {}, "图片质量"), choose(context));
    },
  },
  {
    id: "Select",
    title: "下拉选择",
    icon: "M5 5h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2 7h3m4-1 2 2 2-2",
    hint: "点击选择图片质量，展开时使用设备原生选项列表",
    note: "玻璃按钮包裹原生 select，保留键盘与系统选择器。",
    initial: { quality: "auto" },
    binding: ["value", '"auto"'],
    setup,
    react: '<Select items={items} value={value} onValueChange={setValue} aria-label="图片质量" />',
    vue: '<Select :items="items" v-model:value="value" aria-label="图片质量" />',
    render: choose,
  },
  {
    id: "Combobox",
    title: "可搜索选择框",
    icon: "M13 10a5 5 0 1 1-10 0 5 5 0 0 1 10 0Zm-1 4 4 4m0-9 3 3 3-3",
    hint: "输入城市名或展开列表，使用方向键和回车选择",
    note: "可筛选候选项，清空后值为 null。",
    initial: { city: null },
    setup: 'const items = ["杭州","苏州","上海","北京","深圳"].map(value => ({ value }));',
    react: '<Combobox items={items} placeholder="选择城市" aria-label="城市" empty="没有匹配的城市" />',
    vue: '<Combobox :items="items" placeholder="选择城市" aria-label="城市" empty="没有匹配的城市" />',
    render({ C, el, ui, set }) {
      return el(C, {
        items: regions,
        size: "lg",
        value: ui.city,
        onValueChange: (city) => set({ city }),
        placeholder: "选择城市",
        empty: "没有匹配的城市",
        "aria-label": "城市",
      });
    },
  },
];
