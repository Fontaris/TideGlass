# 消息与图表

[全部示例](../examples.md) · [安装](../development.md#安装本地构建) · [配置材质](../material.md)

[聊天消息滚动](#messagescroller) · [液态数据图表](#chart)

## MessageScroller

**聊天消息滚动** · [预览方法](../preview.md#组件预览) · `#MessageScroller`

历史消息前插时保留原来的可见消息，追加消息只在靠近底部时自动跟随。消息 id 必须稳定且唯一；加载由业务层处理。也可传 renderMessage 自定义消息内容。

### React

```tsx
import { useState } from "react";
import { MessageScroller } from "@tideglass/react";

export default function Demo() {
  const seed=[{"id":"1","sender":"小潮","text":"今天的海面很安静。","time":"09:03"},{"id":"2","sender":"我","own":true,"text":"等会儿去海边走走？","time":"09:04"},{"id":"3","sender":"小潮","text":"好呀，先到灯塔再沿岸散步。","time":"09:05"},{"id":"4","sender":"我","own":true,"text":"午后的阳光很适合拍照。","time":"09:06"},{"id":"5","sender":"小潮","text":"记得带上水和帽子。","time":"09:07"},{"id":"6","sender":"我","own":true,"text":"准备出发！","time":"09:08"}];
  const [messages,setMessages]=useState(seed);
  return (
    <div>
      <MessageScroller messages={messages} height={230} />
      <button onClick={()=>setMessages(prev=>[...prev,{id:String(prev.length+1),sender:"小潮",text:"又收到一条消息",time:"09:12",own:false}])}>收到新消息</button>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { MessageScroller } from "@tideglass/vue";

const seed=[{"id":"1","sender":"小潮","text":"今天的海面很安静。","time":"09:03"},{"id":"2","sender":"我","own":true,"text":"等会儿去海边走走？","time":"09:04"},{"id":"3","sender":"小潮","text":"好呀，先到灯塔再沿岸散步。","time":"09:05"},{"id":"4","sender":"我","own":true,"text":"午后的阳光很适合拍照。","time":"09:06"},{"id":"5","sender":"小潮","text":"记得带上水和帽子。","time":"09:07"},{"id":"6","sender":"我","own":true,"text":"准备出发！","time":"09:08"}];
const messages=ref(seed);
</script>

<template>
  <div>
    <MessageScroller :messages="messages" :height="230" />
    <button @click='messages=[...messages,{id:String(messages.length+1),sender:"小潮",text:"又收到一条消息",time:"09:12",own:false}]'>收到新消息</button>
  </div>
</template>
```

## Chart

**液态数据图表** · [预览方法](../preview.md#组件预览) · `#Chart`

自动根据正负数区间和可用宽度绘制 SVG 图形；点选事件返回原始数据点和索引。无法绘制的非有限数值会跳过。无数据时显示空状态。

### React

```tsx
import { useState } from "react";
import { Chart } from "@tideglass/react";

export default function Demo() {
  const data=[{"label":"周一","value":32},{"label":"周二","value":46},{"label":"周三","value":39},{"label":"周四","value":72},{"label":"周五","value":58},{"label":"周六","value":90},{"label":"周日","value":78}];
  const [type,setType]=useState<"line" | "bar">("line");
  return (
    <div>
      <Chart data={data} type={type} label="本周访问量" />
      <button onClick={()=>setType("bar")}>柱状图</button>
    </div>
  );
}
```

### Vue

```vue
<script setup lang="ts">
import { ref } from "vue";
import { Chart } from "@tideglass/vue";

const data=[{"label":"周一","value":32},{"label":"周二","value":46},{"label":"周三","value":39},{"label":"周四","value":72},{"label":"周五","value":58},{"label":"周六","value":90},{"label":"周日","value":78}];
const type=ref<"line" | "bar">("line");
</script>

<template>
  <div>
    <Chart :data="data" :type="type" label="本周访问量" />
    <button @click='type="bar"'>柱状图</button>
  </div>
</template>
```
