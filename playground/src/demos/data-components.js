const columns = [
  { key: "place", label: "地点", width: 116 },
  { key: "area", label: "区域", width: 100 },
  { key: "score", label: "评分", width: 80 },
];
const rows = [
  { id: "lake", place: "山湖营地", area: "山地", score: 98 },
  { id: "beach", place: "白沙湾", area: "海岸", score: 91 },
  { id: "woods", place: "雾林小径", area: "山地", score: 87 },
  { id: "light", place: "青屿灯塔", area: "海岸", score: 96 },
  { id: "pier", place: "西岸码头", area: "海岸", score: 83 },
];
const nodes = [
  {
    id: "trip",
    label: "旅行手记",
    children: [
      {
        id: "coast",
        label: "沿岸步道",
        children: [
          { id: "beach", label: "白沙湾" },
          { id: "light", label: "青屿灯塔" },
        ],
      },
      { id: "lake", label: "山湖营地" },
    ],
  },
  { id: "album", label: "相册", children: [{ id: "forest", label: "晨雾杉林" }] },
  { id: "archived", label: "归档", disabled: true },
];
const items = Array.from({ length: 10000 }, (_, i) => ({
  id: String(i),
  label: "行程记录 " + String(i + 1).padStart(5, "0"),
  detail: ["海岸", "山地", "杉林"][i % 3],
}));
const tableSetup = "const columns = " + JSON.stringify(columns) + ";\nconst rows = " + JSON.stringify(rows) + ";";
const treeSetup = "const nodes = " + JSON.stringify(nodes) + ";";
export const dataComponents = [
  {
    id: "Table",
    initial: {},
    title: "玻璃表格",
    icon: "M3 4h18v16H3zM3 9h18M3 14h18M10 4v16M16 4v16",
    hint: "查看不同景点的评分和区域，窄屏时可横向浏览",
    note: "表格使用语义化 table；columns 指定字段、标题与初始宽度，rows 必须提供稳定 id。React 可用 renderCell，Vue 可用 cell 作用域插槽。",
    setup: tableSetup,
    react: '<Table columns={columns} rows={rows} label="景点评分" />',
    vue: '<Table :columns="columns" :rows="rows" label="景点评分" />',
    render({ C, el, wrap }) {
      return wrap("stack wide", el(C, { columns, rows, label: "景点评分" }));
    },
  },
  {
    id: "DataTable",
    initial: {},
    title: "可交互数据表格",
    icon: "M3 4h18v16H3zM3 9h18M3 14h18M10 4v16M16 4v16M19 6v.1",
    hint: "输入“海岸”筛选结果；点按评分列排序；拖动列边界或聚焦后按方向键调整宽度",
    note: "搜索支持多词匹配，表头按升序、降序、恢复原顺序循环切换。列宽手柄可用左右方向键或 Home/End 调整，支持鼠标和触控。",
    setup: tableSetup,
    react: '<DataTable columns={columns} rows={rows} searchLabel="搜索景点" />',
    vue: '<DataTable :columns="columns" :rows="rows" search-label="搜索景点" />',
    render({ C, el, wrap }) {
      return wrap("stack wide", el(C, { columns, rows, searchLabel: "搜索景点", label: "景点评分" }));
    },
  },
  {
    id: "Tree",
    initial: {},
    title: "树形目录",
    icon: "M4 4v16M4 8h7M11 6h8v4h-8zM4 16h7M11 14h8v4h-8z",
    hint: "展开文件夹、选择景点；使用方向键、Home/End、回车导航",
    note: "用 nodes 描述递归结构，value 控制当前选中项，expanded 控制展开节点；也可通过 defaultValue/defaultExpanded 启用组件内部状态。",
    setup: treeSetup,
    react: '<Tree nodes={nodes} defaultExpanded={["trip","coast"]} defaultValue="beach" />',
    vue: '<Tree :nodes="nodes" :default-expanded="[\'trip\',\'coast\']" default-value="beach" />',
    render({ C, el, wrap }) {
      return wrap("stack wide", el(C, { nodes, defaultExpanded: ["trip", "coast"], defaultValue: "beach" }));
    },
  },
  {
    id: "VirtualList",
    initial: {},
    title: "万条虚拟列表",
    icon: "M4 4h13v16H4zM7 8h7M7 12h7M7 16h7M20 4v16m-2-14 2-2 2 2",
    hint: "滚动万条记录，只绘制可见范围和少量缓冲项目",
    note: "固定行高的长列表虚拟化；rowHeight、height 与 overscan 分别设置行高、窗口高度和缓冲行数。React 可用 renderItem，Vue 可用 default 作用域插槽。",
    setup: 'const items = Array.from({length:10000},(_,i)=>({id:String(i), label:"行程记录 "+(i+1)}));',
    react: "<VirtualList items={items} rowHeight={42} height={260} overscan={4} />",
    vue: '<VirtualList :items="items" :row-height="42" :height="260" :overscan="4" />',
    render({ C, el, wrap }) {
      return wrap("stack wide", el(C, { items, rowHeight: 42, height: 260, overscan: 4, label: "旅行记录" }));
    },
  },
];
