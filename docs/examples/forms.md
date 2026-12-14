# 输入与选择

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[输入框](#input) · [搜索框](#searchfield) · [复选框](#checkbox) · [单选组](#radiogroup) · [下拉选择](#select) · [可搜索选择框](#combobox)

## Input

**输入框** · [预览方法](../preview.md#组件预览) · `#Input`

支持受控值、清空和原生输入属性。

### React

```tsx
import { useState } from "react";
import { Input } from "@tideglass/react";

export default function Demo() {
  const [name, setName] = useState("山间的清晨");
  return (
    <div>
      <Input clearable aria-label="相册名称" value={name} onValueChange={setName} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Input } from "@tideglass/vue";

const name = ref("山间的清晨");
</script>

<template>
  <div>
    <Input clearable aria-label="相册名称" v-model:value="name" />
  </div>
</template>
```

## SearchField

**搜索框** · [预览方法](../preview.md#组件预览) · `#SearchField`

输入时实时更新查询词，可用 Escape 清空。

### React

```tsx
import { useState } from "react";
import { SearchField } from "@tideglass/react";

export default function Demo() {
  const [query, setQuery] = useState("");
  return (
    <div>
      <SearchField aria-label="搜索城市" value={query} onValueChange={setQuery} />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { SearchField } from "@tideglass/vue";

const query = ref("");
</script>

<template>
  <div>
    <SearchField aria-label="搜索城市" v-model:value="query" />
  </div>
</template>
```

## Checkbox

**复选框** · [预览方法](../preview.md#组件预览) · `#Checkbox`

checked 控制选中，indeterminate 表示部分选中。

### React

```tsx
import { useState } from "react";
import { Checkbox } from "@tideglass/react";

export default function Demo() {
  const [checked, setChecked] = useState(true);
  return (
    <div>
      <label><Checkbox checked={checked} onCheckedChange={setChecked} /> 照片</label>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Checkbox } from "@tideglass/vue";

const checked = ref(true);
</script>

<template>
  <div>
    <label><Checkbox v-model:checked="checked" /> 照片</label>
  </div>
</template>
```

## RadioGroup

**单选组** · [预览方法](../preview.md#组件预览) · `#RadioGroup`

同组只能选择一项。orientation 可设为 horizontal。

### React

```tsx
import { useState } from "react";
import { RadioGroup } from "@tideglass/react";

export default function Demo() {
  const items = [
    {
      "value": "auto",
      "label": "自动"
    },
    {
      "value": "high",
      "label": "高清"
    },
    {
      "value": "raw",
      "label": "原图",
      "disabled": true
    }
  ];
  const [value, setValue] = useState("auto");
  return (
    <div>
      <RadioGroup items={items} value={value} onValueChange={setValue} aria-label="图片质量" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { RadioGroup } from "@tideglass/vue";

const items = [
  {
    "value": "auto",
    "label": "自动"
  },
  {
    "value": "high",
    "label": "高清"
  },
  {
    "value": "raw",
    "label": "原图",
    "disabled": true
  }
];
const value = ref("auto");
</script>

<template>
  <div>
    <RadioGroup :items="items" v-model:value="value" aria-label="图片质量" />
  </div>
</template>
```

## Select

**下拉选择** · [预览方法](../preview.md#组件预览) · `#Select`

玻璃按钮包裹原生 select，保留键盘与系统选择器。

### React

```tsx
import { useState } from "react";
import { Select } from "@tideglass/react";

export default function Demo() {
  const items = [
    {
      "value": "auto",
      "label": "自动"
    },
    {
      "value": "high",
      "label": "高清"
    },
    {
      "value": "raw",
      "label": "原图",
      "disabled": true
    }
  ];
  const [value, setValue] = useState("auto");
  return (
    <div>
      <Select items={items} value={value} onValueChange={setValue} aria-label="图片质量" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Select } from "@tideglass/vue";

const items = [
  {
    "value": "auto",
    "label": "自动"
  },
  {
    "value": "high",
    "label": "高清"
  },
  {
    "value": "raw",
    "label": "原图",
    "disabled": true
  }
];
const value = ref("auto");
</script>

<template>
  <div>
    <Select :items="items" v-model:value="value" aria-label="图片质量" />
  </div>
</template>
```

## Combobox

**可搜索选择框** · [预览方法](../preview.md#组件预览) · `#Combobox`

可筛选候选项，清空后值为 null。

### React

```tsx
import { Combobox } from "@tideglass/react";

export default function Demo() {
  const items = ["杭州","苏州","上海","北京","深圳"].map(value => ({ value }));
  return (
    <div>
      <Combobox items={items} placeholder="选择城市" aria-label="城市" empty="没有匹配的城市" />
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Combobox } from "@tideglass/vue";

const items = ["杭州","苏州","上海","北京","深圳"].map(value => ({ value }));
</script>

<template>
  <div>
    <Combobox :items="items" placeholder="选择城市" aria-label="城市" empty="没有匹配的城市" />
  </div>
</template>
```
