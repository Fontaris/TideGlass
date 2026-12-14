# TideGlass 动效反馈

[运行动效预览](preview.md#组件预览) · [组件清单](inventory.md) · [全部示例](examples.md) · [安装说明](development.md)

操作后，先让用户知道输入已被接收，再根据实际任务显示进度和结果。默认保留当前焦点。能在按钮、输入框或消息旁就地说明的结果，优先使用行内反馈。设计参考 Apple 的[反馈指南](https://developer.apple.com/design/human-interface-guidelines/feedback)与[动效指南](https://developer.apple.com/design/human-interface-guidelines/motion)。

## 先试八个完整流程

打开离线页面后，左侧选「动效」。九个状态组件都提供「独立」「行内」「图标」「场景」四种预览。前三种可以指定状态、暂停和重播。演示过程暂停后可以从剩余时间继续。切换框架时保留所选状态与展示形式。通用动效、水滴飞入、数字滚动、异步操作按钮和操作与消息组的六个组件也能切换到「场景」。点「查看代码」，将组件、附带的 `*-model.ts` 文件和 `feedback.css` 放入同一目录。右上角切换 React 与 Vue，切换时会重置运行中的场景。

| 流程 | 试一试 | 可直接复用的源码 |
| --- | --- | --- |
| [消息与回复](examples/feedback.md#sendfeedback) | 勾选发送失败，发送、重试，等对方输入并回复，点按喜欢 | [React](../playground/src/recipes/Conversation.tsx) · [Vue](../playground/src/recipes/Conversation.vue) |
| [编辑与保存](examples/feedback.md#savefeedback) | 输入一个字，再补全标题。写入期间再修改一次，核对最后保存的内容 | [React](../playground/src/recipes/Draft.tsx) · [Vue](../playground/src/recipes/Draft.vue) |
| [重连与同步](examples/feedback.md#networkfeedback) | 重新连接，同步时断网，再次连接，或单独取消同步 | [React](../playground/src/recipes/Connection.tsx) · [Vue](../playground/src/recipes/Connection.vue) |
| [扫码验票](examples/feedback.md#scanfeedback) | 勾选模糊票码，模拟验票，确认识别失败时仍保持锁定，然后重新识别 | [React](../playground/src/recipes/Boarding.tsx) · [Vue](../playground/src/recipes/Boarding.vue) |
| [移除与还原](examples/feedback.md#deletefeedback) | 按住移除草稿，撤销。也可关闭提示，再从回收站还原 | [React](../playground/src/recipes/Remove.tsx) · [Vue](../playground/src/recipes/Remove.vue) |
| [购物袋](examples/motion-tools.md#flytotarget) | 点加号，观察水滴飞入和总价进位。添加 4 张明信片，核对库存，减掉一张再核对 | [React](../playground/src/recipes/Bag.tsx) · [Vue](../playground/src/recipes/Bag.vue) · [计价与库存](../playground/src/recipes/Bag-model.ts) |
| [语音留言](examples/messages.md#voiceactivity) | 模拟录制，暂停、继续或清空。发送中途取消会保留已录的波形 | [React](../playground/src/recipes/VoiceNote.tsx) · [Vue](../playground/src/recipes/VoiceNote.vue) · [模拟电平](../playground/src/recipes/VoiceNote-model.ts) |
| [离线地图](examples/messages.md#downloadbutton) | 模拟校验失败，暂停、续传，下载后重试。只有校验通过，才能打开路线 | [React](../playground/src/recipes/OfflineMap.tsx) · [Vue](../playground/src/recipes/OfflineMap.vue) · [路线与下载](../playground/src/recipes/OfflineMap-model.ts) |

八个示例共用[这一份样式](../playground/src/recipes/feedback.css)。示例在本地模拟消息、存储、网络、识别、库存、语音和文件系统的响应。不会真实下单、打开麦克风、上传录音或下载地图。切换组件、框架或重置时会清理未完成的模拟。生产应用应接入实际事件。

## 让现有控件动起来

下面的组件都可以从 `@tideglass/react/motion` 或 `@tideglass/vue/motion` 导入。完整入口也导出相同实现。

| 组件 | 适用场景 | 触发规则 |
| --- | --- | --- |
| [MotionCue](examples/motion-tools.md#motioncue) | 给现有按钮、输入框、图标加一次动作 | 改变 `trigger`。首次挂载保持静止。`effect` 可选 `bounce` 回弹、`shake` 轻震、`pulse` 脉动、`lift` 跃起、`wiggle` 摇摆、`squish` 挤压。`intensity` 默认 1，范围 0 至 1.5 |
| [RollingNumber](examples/motion-tools.md#rollingnumber) | 步数、金额、点赞总数 | 改变 `value`，只滚动变动的数位。`locale` 默认 `zh-CN`，`decimals` 默认 0，`grouping` 默认开启。`duration` 默认为 395 毫秒，支持 0 至 2000，0 立即显示。快速更新的读数可缩短到 135 毫秒。`announce` 开启后播报最终值，快速刷新的数值宜保持关闭 |
| [FlyToTarget](examples/motion-tools.md#flytotarget) | 加入购物车、行程清单、收藏夹 | 触发按钮放在组件内，`targetId` 指向已挂载、可见的元素。`trigger` 改变后从源控件飞向目标。直径 `size` 默认 34 像素，`duration` 默认 640 毫秒。滚动、窗口变动、目标消失或卸载会停止动画 |
| [ActionButton](examples/motion-tools.md#actionbutton) | 把普通提交操作变为有结果的按钮 | `label` 提供名称，`action(signal)` 返回 Promise。等待时拒绝重复提交，失败可以重试。开启 `cancelable` 后再次激活会发出中止信号，卸载也会中止。`successDuration` 默认 1600 毫秒 |

`MotionCue` 和 `FlyToTarget` 都可包住已有子控件。递增计数即可重播，避免替换输入元素。业务值在操作发生时更新。飞行中断、用户偏好减少动画或目标已移出视口时，计数仍需正确。

### 给保存操作加反馈

React 示例中，调用方提供真正的保存函数。处理请求时把 `signal` 交给可取消的接口，对失败的响应抛出错误。成功文案只在 Promise 完成后出现。

```tsx
import { ActionButton } from "@tideglass/react/motion";

type Props = { save: (signal: AbortSignal) => Promise<void> };

export function SaveDraft({ save }: Props) {
  return (
    <ActionButton
      label="保存草稿"
      action={save}
      pendingLabel="正在保存"
      successLabel="已保存"
      retryLabel="保存失败，重试"
      cancelable
    />
  );
}
```

Vue 版本接收相同的函数。

```vue
<script setup lang="ts">
import { ActionButton } from "@tideglass/vue/motion";
defineProps<{ save: (signal: AbortSignal) => Promise<void> }>();
</script>

<template>
  <ActionButton
    label="保存草稿"
    :action="save"
    pending-label="正在保存"
    success-label="已保存"
    retry-label="保存失败，重试"
    cancelable
  />
</template>
```

React 通过 `onStateChange` 和 `onActionError` 监听结果，Vue 使用 `@state-change` 和 `@action-error`。取消后忽略旧任务的返回值。已经被服务端执行的操作仍需服务端支持撤销或补偿。

## 由应用控制的九种结果

统一的 `state` 接受 `idle`、`pending`、`success`、`error`、`cancelled`。组件会停留在调用方指定的状态，等待多久都不会自行成功。`layout` 默认为 `badge`，也可用 `inline` 或 `icon`。图标模式保留读屏文本。请用 `label` 提供具体原因或下一步操作。改变 `replayKey` 会重新绘制图形，状态播报区仍保留。`paused` 只控制动效。

| 组件 | 动效 | 业务事件 |
| --- | --- | --- |
| [SendFeedback](examples/feedback.md#sendfeedback) | 纸飞机与双勾 | 收到送达回执后显示已送达。只有服务端接收确认时可覆盖为「已发送」 |
| [SaveFeedback](examples/feedback.md#savefeedback) | 云朵、上传箭头与勾号 | 最后一次编辑已写入。新编辑使旧响应失效 |
| [SyncFeedback](examples/feedback.md#syncfeedback) | 双箭头旋转和停稳 | 数据合并结束、失败或由用户取消 |
| [NetworkFeedback](examples/feedback.md#networkfeedback) | 信号逐层恢复 | 应用实际连通后恢复，后续数据同步单独报告 |
| [ValidationFeedback](examples/feedback.md#validationfeedback) | 等待、通过或错误符号 | 输入法结束合成后校验，错误文本应解释如何修正 |
| [LockFeedback](examples/feedback.md#lockfeedback) | 锁梁抬起或保持锁定 | 使用真实授权结果更新图形 |
| [ScanFeedback](examples/feedback.md#scanfeedback) | 扫描线、定位框和识别结果 | 由识别服务报告结果，组件不访问相机 |
| [DeleteFeedback](examples/feedback.md#deletefeedback) | 纸张落入回收站、合盖 | 收到移除结果后提供 `UndoNotice`。文案应符合实际可恢复性 |
| [NotificationFeedback](examples/feedback.md#notificationfeedback) | 铃铛轻摆或静音 | 新消息抵达时只提示一次，连续新消息用唯一事件编号重播 |

## 直接操作与消息

- [ReactionButton](examples/messages.md#reactionbutton) 接收 `symbol` 为 `heart`、`star` 或 `bookmark`。受控模式用 `value`，React 监听 `onValueChange`，Vue 使用 `v-model:value`。已有选中状态不会在挂载时散开水滴。`count` 由应用提供。
- [DropletBurst](examples/messages.md#dropletburst) 在挂载及 `trigger` 改变时散开一次。可以包裹现有按钮，重播仅替换粒子层。
- [HoldToConfirm](examples/messages.md#holdtoconfirm) 默认持续按住 900 毫秒，`duration` 可调至 300 至 10000 毫秒。空格和回车也能操作。松手、移出、失焦、Esc 或切到后台均取消。辅助输入可以连续激活两次，第一次只进入准备状态。通过 `onConfirm` 或 `@confirm` 执行业务动作。
- [TypingIndicator](examples/messages.md#typingindicator) 在收到正在输入的事件时挂载，收到消息或输入结束时卸载。可用 `paused` 暂停。`label` 提供对方的名称。
- [VoiceActivity](examples/messages.md#voiceactivity) 显示 `levels` 中的 0 至 1 归一化电平。超过 24 列后按区间保留峰值。组件不申请麦克风权限。
- [DownloadButton](examples/messages.md#downloadbutton) 的 `state` 对应 `idle`、`downloading`、`paused`、`verifying`、`success`、`error` 和 `cancelled`。可传 0 至 100 的 `value`，大小未知时省略。`onAction` 或 `@action` 只发出 `start`、`pause`、`resume`、`retry`、`open`。确认完成前禁用打开文件。上传与队列见[文件与传输](transfer.md)。

## 透明度与无障碍

使用可读取的图片或 Canvas 并加上 `data-tideglass-backdrop`，让水滴取样实际背景。纯色或不可读取的背景下，保留文字、轮廓和必要指示。详见[材质设置](material.md)。

开启减少动态效果后，装饰性飞入、散开、滚动与轻震停止，操作结果、按钮反馈和可读数值保留。给错误提供可操作说明，同一结果避免同时使用多处读屏播报。对不可逆操作还应由应用确认权限和业务后果。
