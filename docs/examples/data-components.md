# 数据与目录

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[玻璃表格](#table) · [可交互数据表格](#datatable) · [树形目录](#tree) · [万条虚拟列表](#virtuallist)

## Table

**玻璃表格** · [预览方法](../preview.md#组件预览) · `#Table`

表格使用语义化 table；columns 指定字段、标题与初始宽度，rows 必须提供稳定 id。React 可用 renderCell，Vue 可用 cell 作用域插槽。

### React

```tsx
import { Table } from "@tideglass/react";

export default function Demo() {
  const columns = [{"key":"place","label":"地点","width":116},{"key":"area","label":"区域","width":100},{"key":"score","label":"评分","width":80}];
  const rows = [{"id":"lake","place":"山湖营地","area":"山地","score":98},{"id":"beach","place":"白沙湾","area":"海岸","score":91},{"id":"woods","place":"雾林小径","area":"山地","score":87},{"id":"light","place":"青屿灯塔","area":"海岸","score":96},{"id":"pier","place":"西岸码头","area":"海岸","score":83}];
  return (
    <div>
      <Table columns={columns} rows={rows} label="景点评分" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Table } from "@tideglass/vue";

const columns = [{"key":"place","label":"地点","width":116},{"key":"area","label":"区域","width":100},{"key":"score","label":"评分","width":80}];
const rows = [{"id":"lake","place":"山湖营地","area":"山地","score":98},{"id":"beach","place":"白沙湾","area":"海岸","score":91},{"id":"woods","place":"雾林小径","area":"山地","score":87},{"id":"light","place":"青屿灯塔","area":"海岸","score":96},{"id":"pier","place":"西岸码头","area":"海岸","score":83}];
</script>

<template>
  <div>
    <Table :columns="columns" :rows="rows" label="景点评分" />
  </div>
</template>
```

## DataTable

**可交互数据表格** · [预览方法](../preview.md#组件预览) · `#DataTable`

搜索支持多词匹配，表头按升序、降序、恢复原顺序循环切换。列宽手柄可用左右方向键或 Home/End 调整，支持鼠标和触控。

### React

```tsx
import { DataTable } from "@tideglass/react";

export default function Demo() {
  const columns = [{"key":"place","label":"地点","width":116},{"key":"area","label":"区域","width":100},{"key":"score","label":"评分","width":80}];
  const rows = [{"id":"lake","place":"山湖营地","area":"山地","score":98},{"id":"beach","place":"白沙湾","area":"海岸","score":91},{"id":"woods","place":"雾林小径","area":"山地","score":87},{"id":"light","place":"青屿灯塔","area":"海岸","score":96},{"id":"pier","place":"西岸码头","area":"海岸","score":83}];
  return (
    <div>
      <DataTable columns={columns} rows={rows} searchLabel="搜索景点" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { DataTable } from "@tideglass/vue";

const columns = [{"key":"place","label":"地点","width":116},{"key":"area","label":"区域","width":100},{"key":"score","label":"评分","width":80}];
const rows = [{"id":"lake","place":"山湖营地","area":"山地","score":98},{"id":"beach","place":"白沙湾","area":"海岸","score":91},{"id":"woods","place":"雾林小径","area":"山地","score":87},{"id":"light","place":"青屿灯塔","area":"海岸","score":96},{"id":"pier","place":"西岸码头","area":"海岸","score":83}];
</script>

<template>
  <div>
    <DataTable :columns="columns" :rows="rows" search-label="搜索景点" />
  </div>
</template>
```

## Tree

**树形目录** · [预览方法](../preview.md#组件预览) · `#Tree`

用 nodes 描述递归结构，value 控制当前选中项，expanded 控制展开节点；也可通过 defaultValue/defaultExpanded 启用组件内部状态。

### React

```tsx
import { Tree } from "@tideglass/react";

export default function Demo() {
  const nodes = [{"id":"trip","label":"旅行手记","children":[{"id":"coast","label":"沿岸步道","children":[{"id":"beach","label":"白沙湾"},{"id":"light","label":"青屿灯塔"}]},{"id":"lake","label":"山湖营地"}]},{"id":"album","label":"相册","children":[{"id":"forest","label":"晨雾杉林"}]},{"id":"archived","label":"归档","disabled":true}];
  return (
    <div>
      <Tree nodes={nodes} defaultExpanded={["trip","coast"]} defaultValue="beach" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Tree } from "@tideglass/vue";

const nodes = [{"id":"trip","label":"旅行手记","children":[{"id":"coast","label":"沿岸步道","children":[{"id":"beach","label":"白沙湾"},{"id":"light","label":"青屿灯塔"}]},{"id":"lake","label":"山湖营地"}]},{"id":"album","label":"相册","children":[{"id":"forest","label":"晨雾杉林"}]},{"id":"archived","label":"归档","disabled":true}];
</script>

<template>
  <div>
    <Tree :nodes="nodes" :default-expanded="['trip','coast']" default-value="beach" />
  </div>
</template>
```

## VirtualList

**万条虚拟列表** · [预览方法](../preview.md#组件预览) · `#VirtualList`

固定行高的长列表虚拟化；rowHeight、height 与 overscan 分别设置行高、窗口高度和缓冲行数。React 可用 renderItem，Vue 可用 default 作用域插槽。

### React

```tsx
import { VirtualList } from "@tideglass/react";

export default function Demo() {
  const items = Array.from({length:10000},(_,i)=>({id:String(i), label:"行程记录 "+(i+1)}));
  return (
    <div>
      <VirtualList items={items} rowHeight={42} height={260} overscan={4} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { VirtualList } from "@tideglass/vue";

const items = Array.from({length:10000},(_,i)=>({id:String(i), label:"行程记录 "+(i+1)}));
</script>

<template>
  <div>
    <VirtualList :items="items" :row-height="42" :height="260" :overscan="4" />
  </div>
</template>
```
