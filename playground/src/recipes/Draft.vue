<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Checkbox, Input, PressSurface, SaveFeedback, ValidationFeedback, type FeedbackState } from "@tideglass/vue";
import "./feedback.css";

const saved = ref("沿岸漫步");
const title = ref(saved.value);
const blocked = ref(false);
const composing = ref(false);
const state = ref<FeedbackState>("success");
const valid = computed(() => Array.from(title.value.trim()).length >= 2);
watch([title, blocked, composing], ([next, fail, busy], _, clear) => {
  state.value = next === saved.value ? "success" : "idle";
  if (next === saved.value || busy || !valid.value) return;
  const delay = window.setTimeout(() => (state.value = "pending"), 480);
  const writing = window.setTimeout(() => {
    if (!fail) saved.value = next;
    state.value = fail ? "error" : "success";
  }, 1500);
  clear(() => {
    clearTimeout(delay);
    clearTimeout(writing);
  });
});
</script>
<template>
  <div class="tg-flow">
    <div class="tg-flow-row">
      <strong>编辑行程标题</strong><span>{{ Array.from(title).length }} / 24</span>
    </div>
    <Input
      size="lg"
      aria-label="行程标题"
      :aria-invalid="!valid && !composing"
      :maxlength="24"
      v-model:value="title"
      @compositionstart="composing = true"
      @compositionend="composing = false"
    />
    <div class="tg-flow-slot">
      <ValidationFeedback v-if="!composing && !valid" state="error" layout="inline" label="请至少输入两个字" />
      <SaveFeedback v-else :state="composing ? 'idle' : state" layout="inline" />
    </div>
    <div class="tg-flow-row">
      <span>上次保存</span><strong>{{ saved }}</strong>
    </div>
    <div class="tg-flow-row">
      <label class="tg-flow-check"><Checkbox v-model:checked="blocked" />模拟写入失败</label>
      <PressSurface v-if="state === 'error'" @click="blocked = false">重试保存</PressSurface>
      <PressSurface v-else @click="title = saved" :disabled="title === saved">还原</PressSurface>
    </div>
  </div>
</template>
