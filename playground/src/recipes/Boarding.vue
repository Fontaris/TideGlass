<script setup lang="ts">
import { ref, watch } from "vue";
import { Checkbox, ScanFeedback, LockFeedback, PressSurface, type FeedbackState } from "@tideglass/vue";
import "./feedback.css";
const scan = ref<FeedbackState>("idle");
const gate = ref<FeedbackState>("idle");
const blurred = ref(false);
watch([scan, gate], ([state, lock], _, clear) => {
  if (state === "pending") {
    const timer = window.setTimeout(() => {
      scan.value = blurred.value ? "error" : "success";
      if (!blurred.value) gate.value = "pending";
    }, 1600);
    clear(() => clearTimeout(timer));
  } else if (lock === "pending") {
    const timer = window.setTimeout(() => (gate.value = "success"), 1100);
    clear(() => clearTimeout(timer));
  }
});
function action() {
  if (gate.value === "success") {
    gate.value = "idle";
    scan.value = "idle";
    return;
  }
  if (scan.value === "error") blurred.value = false;
  scan.value = scan.value === "pending" ? "cancelled" : "pending";
}
</script>
<template>
  <div class="tg-flow">
    <div class="tg-flow-row"><strong>白沙湾 · 电子船票</strong><span>09:40</span></div>
    <div class="tg-flow-pair">
      <ScanFeedback :state="scan" />
      <LockFeedback :state="gate" />
    </div>
    <div class="tg-flow-row">
      <label class="tg-flow-check"
        ><Checkbox v-model:checked="blurred" :disabled="scan === 'pending' || scan === 'success'" />模拟模糊票码</label
      >
      <PressSurface :disabled="gate === 'pending'" @click="action">
        {{
          scan === "pending"
            ? "停止扫描"
            : scan === "error"
              ? "重新识别"
              : gate === "success"
                ? "重新上锁"
                : gate === "pending"
                  ? "正在开闸"
                  : "模拟验票"
        }}
      </PressSurface>
    </div>
  </div>
</template>
