<script setup lang="ts">
import { ref, watch } from "vue";
import {
  Checkbox,
  Glass,
  Input,
  PressSurface,
  SendFeedback,
  NotificationFeedback,
  TypingIndicator,
  ReactionButton,
} from "@tideglass/vue";
import "./feedback.css";

type Phase = "idle" | "pending" | "error" | "typing" | "received";
const text = ref("明早去白沙湾看日出吗？");
const phase = ref<Phase>("idle");
const fail = ref(false);
const labels = { idle: "发送", pending: "取消发送", error: "重试", typing: "等待回复", received: "再发一条" };
watch(phase, (state, _, clear) => {
  if (state !== "pending" && state !== "typing") return;
  const next = state === "typing" ? "received" : fail.value ? "error" : "typing";
  const timer = window.setTimeout(() => (phase.value = next), state === "pending" ? 1050 : 1750);
  clear(() => clearTimeout(timer));
});
function submit() {
  if (phase.value === "typing" || !text.value.trim()) return;
  if (phase.value === "error") fail.value = false;
  phase.value = phase.value === "received" || phase.value === "pending" ? "idle" : "pending";
}
</script>
<template>
  <div class="tg-flow">
    <div class="tg-flow-row">
      <strong>青屿 · 私信</strong>
      <NotificationFeedback v-if="phase === 'received'" state="success" layout="inline" label="新回复" />
    </div>
    <Input v-if="phase === 'idle'" v-model:value="text" aria-label="消息内容" size="lg" :maxlength="38" />
    <Glass v-else class="tg-flow-bubble tg-flow-me">{{ text }}</Glass>
    <div class="tg-flow-row tg-flow-right">
      <SendFeedback :state="phase === 'typing' || phase === 'received' ? 'success' : phase" layout="inline" />
    </div>
    <div class="tg-flow-response">
      <TypingIndicator v-if="phase === 'typing'" label="青屿正在输入" />
      <template v-if="phase === 'received'">
        <Glass class="tg-flow-bubble">好，明早在白沙湾见。</Glass>
        <ReactionButton label="喜欢这条回复" />
      </template>
    </div>
    <div class="tg-flow-row">
      <label class="tg-flow-check"><Checkbox v-model:checked="fail" :disabled="phase !== 'idle'" />模拟发送失败</label>
      <PressSurface @click="submit" :disabled="!text.trim() || phase === 'typing'">{{ labels[phase] }}</PressSurface>
    </div>
  </div>
</template>
