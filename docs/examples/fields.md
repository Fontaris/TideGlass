# 输入与列表

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[液态键盘](#liquidkeyboard) · [数字密码](#passcodeinput) · [月历](#calendar) · [多行输入](#textarea) · [分页](#pagination) · [加载更多](#loadmore) · [拖拽排序](#reorderlist) · [水波折射](#ripple)

## LiquidKeyboard

**液态键盘** · [预览方法](../preview.md#组件预览) · `#LiquidKeyboard`

layout 支持 text 和 numeric。key 事件返回字符、空格或 Backspace、Enter、Clear，由业务端处理输入。

### React

```tsx
import { useState } from "react";
import { LiquidKeyboard } from "@tideglass/react";

export default function Demo() {
  function edit(text:string,key:string) {
    if (key==="Backspace") return text.slice(0,-1);
    if (key==="Clear") return "";
    return text + (key==="Enter"?"\n":key);
  }
  const [text, setText] = useState("");
  return (
    <div>
      <output style={{whiteSpace:"pre-wrap"}}>{text}</output>
      <LiquidKeyboard onKey={key=>setText(t=>edit(t,key))}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LiquidKeyboard } from "@tideglass/vue";

function edit(text:string,key:string) {
  if (key==="Backspace") return text.slice(0,-1);
  if (key==="Clear") return "";
  return text + (key==="Enter"?"\n":key);
}
const text = ref("");
</script>

<template>
  <div>
    <output style="white-space:pre-wrap">{{text}}</output>
    <LiquidKeyboard @key="text=edit(text,$event)"/>
  </div>
</template>
```

## PasscodeInput

**数字密码** · [预览方法](../preview.md#组件预览) · `#PasscodeInput`

length 支持 4 至 8 位数字。keypad 显示数字键盘。填满时触发 complete，组件只负责输入和遮挡，验证由应用处理。

### React

```tsx
import { PasscodeInput } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <PasscodeInput length={6} keypad/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { PasscodeInput } from "@tideglass/vue";
</script>

<template>
  <div>
    <PasscodeInput :length="6" keypad/>
  </div>
</template>
```

## Calendar

**月历** · [预览方法](../preview.md#组件预览) · `#Calendar`

日期为本地 YYYY-MM-DD。min 和 max 包含边界，PageUp 和 PageDown 可跨月。今天按钮会直接选中今天。

### React

```tsx
import { Calendar } from "@tideglass/react";

export default function Demo() {
  return (
    <div>
      <Calendar defaultValue="2028-02-29"/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Calendar } from "@tideglass/vue";
</script>

<template>
  <div>
    <Calendar default-value="2028-02-29"/>
  </div>
</template>
```

## TextArea

**多行输入** · [预览方法](../preview.md#组件预览) · `#TextArea`

rows 和 maxRows 设定行数范围，maxLength 启用原生长度上限和计数。支持 readOnly 和 disabled。

### React

```tsx
import { useState } from "react";
import { TextArea } from "@tideglass/react";

export default function Demo() {
  const [value, setValue] = useState("");
  return (
    <div>
      <TextArea value={value} onValueChange={setValue} maxRows={6} maxLength={200} placeholder="写下此刻的想法…"/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { TextArea } from "@tideglass/vue";

const value = ref("");
</script>

<template>
  <div>
    <TextArea v-model:value="value" :max-rows="6" :max-length="200" placeholder="写下此刻的想法…"/>
  </div>
</template>
```

## Pagination

**分页** · [预览方法](../preview.md#组件预览) · `#Pagination`

total 表示总页数，页码从 1 开始。页数为零时显示空状态，最多同时展示五个页码。

### React

```tsx
import { useState } from "react";
import { Pagination } from "@tideglass/react";

export default function Demo() {
  const [page, setPage] = useState(1);
  return (
    <div>
      <Pagination total={12} value={page} onValueChange={setPage}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Pagination } from "@tideglass/vue";

const page = ref(1);
</script>

<template>
  <div>
    <Pagination :total="12" v-model:value="page"/>
  </div>
</template>
```

## LoadMore

**加载更多** · [预览方法](../preview.md#组件预览) · `#LoadMore`

load 返回 Promise。pull 启用顶部下拉，默认滚动接近末尾加载。失败后可重试，done 标识已到末页。演示使用本地模拟数据。

### React

```tsx
import { useState } from "react";
import { LoadMore } from "@tideglass/react/motion";

export default function Demo() {
  async function load() {
    await new Promise(resolve=>setTimeout(resolve,600));
    setCount(n=>Math.min(12,n+3));
  }
  const [count, setCount] = useState(6);
  return (
    <div>
      <LoadMore load={load} done={count>=12}>
        {Array.from({length:count},(_,i)=><p key={i}>章节 {i+1}</p>)}
      </LoadMore>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { LoadMore } from "@tideglass/vue/motion";

async function load() {
  await new Promise(resolve=>setTimeout(resolve,600));
  count.value=Math.min(12,count.value+3);
}
const count = ref(6);
</script>

<template>
  <div>
    <LoadMore :load="load" :done="count>=12">
      <p v-for="n in count" :key="n">章节 {{n}}</p>
    </LoadMore>
  </div>
</template>
```

## ReorderList

**拖拽排序** · [预览方法](../preview.md#组件预览) · `#ReorderList`

每项包含唯一 id 和 label。支持上下移动按钮，手柄聚焦后也能用方向键、Home 和 End 排序。返回新的数组。

### React

```tsx
import { useState } from "react";
import { ReorderList } from "@tideglass/react";

export default function Demo() {
  const [tracks, setTracks] = useState([{"id":"1","label":"潮汐序曲"},{"id":"2","label":"深海来信"},{"id":"3","label":"日落航线"},{"id":"4","label":"夜航灯塔"}]);
  return (
    <div>
      <ReorderList value={tracks} onValueChange={setTracks}/>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ReorderList } from "@tideglass/vue";

const tracks = ref([{"id":"1","label":"潮汐序曲"},{"id":"2","label":"深海来信"},{"id":"3","label":"日落航线"},{"id":"4","label":"夜航灯塔"}]);
</script>

<template>
  <div>
    <ReorderList v-model:value="tracks"/>
  </div>
</template>
```

## Ripple

**水波折射** · [预览方法](../preview.md#组件预览) · `#Ripple`

用 data-tideglass-backdrop 标记同源图片或可读取的画布。请替换示例中的 /photo.jpg。取样失败时使用透明模糊，减少动态模式下保留点击。

### React

```tsx
import { Ripple } from "@tideglass/react/motion";

export default function Demo() {
  return (
    <div>
      <div style={{position:"relative"}}>
        <img src="/photo.jpg" alt="" data-tideglass-backdrop="" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>
        <Ripple label="点按水面"/>
      </div>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { Ripple } from "@tideglass/vue/motion";
</script>

<template>
  <div>
    <div style="position:relative">
      <img src="/photo.jpg" alt="" data-tideglass-backdrop style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover"/>
      <Ripple label="点按水面"/>
    </div>
  </div>
</template>
```
