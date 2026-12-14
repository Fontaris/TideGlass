# 浏览与收藏

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[横滑分页](#carousel) · [条件筛选](#filterchips) · [标签输入](#tokenfield) · [可撤销提示](#undonotice)

## Carousel

**横滑分页** · [预览方法](../preview.md#组件预览) · `#Carousel`

页码从 1 开始，只挂载当前页和相邻两页。示例在轮播外组合了 FilterChips、TokenField 和 UndoNotice。焦点在卡片组时可以用方向键切换。

### React

```tsx
import { useState } from "react";
import { Carousel, Glass } from "@tideglass/react";

export default function Demo() {
  const places=["白沙湾","松林小径","青屿灯塔","观星坡","西岸码头"];
  const [page, setPage] = useState(1);
  return (
    <div>
      <Carousel count={places.length} value={page} onValueChange={setPage} label="我的收藏">
        {n => <Glass style={{padding:32,borderRadius:26}}>{places[n-1]}</Glass>}
      </Carousel>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Carousel, Glass } from "@tideglass/vue";

const places=["白沙湾","松林小径","青屿灯塔","观星坡","西岸码头"];
const page = ref(1);
</script>

<template>
  <div>
    <Carousel :count="places.length" v-model:value="page" label="我的收藏" v-slot="{page:n}">
      <Glass style="padding:32px;border-radius:26px">{{ places[n-1] }}</Glass>
    </Carousel>
  </div>
</template>
```

## FilterChips

**条件筛选** · [预览方法](../preview.md#组件预览) · `#FilterChips`

value 保存选中项的键。limit 为 1 时点按新项直接替换，其他上限只禁用尚未选中的项。每项可以显示数量或单独禁用。

### React

```tsx
import { useState } from "react";
import { FilterChips } from "@tideglass/react";

export default function Demo() {
  const items=[{"label":"日出","value":"日出"},{"label":"摄影","value":"摄影"},{"label":"散步","value":"散步"}];
  const [selected, setSelected] = useState([] as string[]);
  return (
    <div>
      <FilterChips items={items} value={selected} onValueChange={setSelected} limit={2} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { FilterChips } from "@tideglass/vue";

const items=[{"label":"日出","value":"日出"},{"label":"摄影","value":"摄影"},{"label":"散步","value":"散步"}];
const selected = ref([] as string[]);
</script>

<template>
  <div>
    <FilterChips :items="items" v-model:value="selected" :limit="2" />
  </div>
</template>
```

## TokenField

**标签输入** · [预览方法](../preview.md#组件预览) · `#TokenField`

支持输入法合成、批量粘贴、重复提示和键盘删除。超出 limit 的内容保留在输入框。提供 name 可用 FormData.getAll 取得结果。

### React

```tsx
import { useState } from "react";
import { TokenField } from "@tideglass/react";

export default function Demo() {
  const [tags, setTags] = useState(["日出","散步"]);
  return (
    <div>
      <TokenField name="tags" value={tags} onValueChange={setTags} limit={5} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { TokenField } from "@tideglass/vue";

const tags = ref(["日出","散步"]);
</script>

<template>
  <div>
    <TokenField name="tags" v-model:value="tags" :limit="5" />
  </div>
</template>
```

## UndoNotice

**可撤销提示** · [预览方法](../preview.md#组件预览) · `#UndoNotice`

onUndo 恢复业务数据，onDismiss 区分主动关闭和超时。可选 duration 使用毫秒，悬停、键盘聚焦或页面隐藏时暂停。相同消息的新操作使用新 key。

### React

```tsx
import { useState } from "react";
import { UndoNotice } from "@tideglass/react/motion";

export default function Demo() {
  const [saved,setSaved] = useState(true);
  return (
    <div>
      {saved ? <button onClick={()=>setSaved(false)}>移出收藏</button> :
        <UndoNotice message="已移出收藏" onUndo={()=>setSaved(true)}/>}
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { UndoNotice } from "@tideglass/vue/motion";

const saved=ref(true);
</script>

<template>
  <div>
    <button v-if="saved" @click="saved=false">移出收藏</button>
    <UndoNotice v-else message="已移出收藏" @undo="saved=true"/>
  </div>
</template>
```
