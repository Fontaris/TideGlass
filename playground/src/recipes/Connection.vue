<script setup lang="ts">
import { ref, watch } from "vue";
import { NetworkFeedback, SyncFeedback, PressSurface, type FeedbackState } from "@tideglass/vue";
import "./feedback.css";

const network = ref<FeedbackState>("error");
const sync = ref<FeedbackState>("idle");
watch([network, sync], ([link, stage], _, clear) => {
  if (link === "pending") {
    const timer = window.setTimeout(() => {
      network.value = "success";
      sync.value = "pending";
    }, 1250);
    clear(() => clearTimeout(timer));
  } else if (stage === "pending") {
    const timer = window.setTimeout(() => (sync.value = "success"), 1850);
    clear(() => clearTimeout(timer));
  }
});
function toggle() {
  if (network.value === "success") {
    network.value = "error";
    if (sync.value === "pending") sync.value = "error";
  } else network.value = network.value === "pending" ? "cancelled" : "pending";
}
</script>
<template>
  <div class="tg-flow">
    <strong>旅行相册</strong>
    <div class="tg-flow-row">
      <NetworkFeedback layout="inline" :state="network" />
      <PressSurface @click="toggle">{{
        network === "pending" ? "取消连接" : network === "success" ? "模拟断网" : "重新连接"
      }}</PressSurface>
    </div>
    <div class="tg-flow-row">
      <SyncFeedback layout="inline" :state="sync" />
      <PressSurface :disabled="network !== 'success'" @click="sync = sync === 'pending' ? 'cancelled' : 'pending'">
        {{ sync === "pending" ? "取消同步" : "再次同步" }}
      </PressSurface>
    </div>
  </div>
</template>
