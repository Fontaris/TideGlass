<script setup lang="ts">
import { ref, watch } from "vue";
import { DeleteFeedback, HoldToConfirm, PressSurface, UndoNotice, type FeedbackState } from "@tideglass/vue";
import "./feedback.css";

const state = ref<FeedbackState>("idle");
const notice = ref(false);
watch(state, (phase, _, clear) => {
  if (phase !== "pending") return;
  const timer = window.setTimeout(() => {
    state.value = "success";
    notice.value = true;
  }, 1150);
  clear(() => clearTimeout(timer));
});
function restore() {
  state.value = "cancelled";
  notice.value = false;
}
</script>
<template>
  <div class="tg-flow">
    <div class="tg-flow-row"><strong>沿岸漫步.txt</strong><span>行程草稿</span></div>
    <DeleteFeedback :state="state" :label="state === 'cancelled' ? '已还原草稿' : undefined" />
    <div class="tg-flow-slot">
      <UndoNotice v-if="notice" message="草稿已移除" @undo="restore" @dismiss="notice = false" />
      <PressSurface v-else-if="state === 'success'" @click="restore">从回收站还原</PressSurface>
      <HoldToConfirm v-else label="按住移除草稿" :disabled="state === 'pending'" @confirm="state = 'pending'" />
    </div>
  </div>
</template>
