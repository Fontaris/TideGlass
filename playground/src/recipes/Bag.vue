<script setup lang="ts">
import { computed, ref, useId } from "vue";
import {
  ActionButton,
  DropletBurst,
  FlyToTarget,
  MotionCue,
  PressSurface,
  RollingNumber,
  type FeedbackState,
} from "@tideglass/vue/motion";
import { checkStock, resizeBag, souvenirs, summary } from "./Bag-model";
import "./feedback.css";

const target = useId();
const items = ref(souvenirs());
const state = ref<FeedbackState>("idle");
const total = computed(() => summary(items.value));
const busy = computed(() => state.value === "pending" || state.value === "success");
const check = (signal: AbortSignal) => checkStock(items.value, signal);
function adjust(index: number, delta: 1 | -1) {
  items.value = resizeBag(items.value, index, delta);
}
</script>
<template>
  <div class="tg-flow tg-flow-bag">
    <div class="tg-flow-row">
      <strong>海岸纪念铺</strong>
      <MotionCue :trigger="total.count" effect="squish">
        <span :id="target" class="tg-flow-count">购物袋 <RollingNumber :value="total.count" announce /></span>
      </MotionCue>
    </div>
    <div v-for="(item, i) in items" :key="item.name" class="tg-flow-row tg-flow-product">
      <span
        >{{ item.name }}<small>¥{{ (item.price / 100).toFixed(2) }}</small></span
      >
      <div class="tg-flow-step">
        <PressSurface :aria-label="'减少' + item.name" :disabled="busy || !item.count" @click="adjust(i, -1)"
          >−</PressSurface
        >
        <RollingNumber :value="item.count" />
        <FlyToTarget :target-id="target" :trigger="item.added" :size="32">
          <PressSurface :aria-label="'增加' + item.name" :disabled="busy || item.count >= 9" @click="adjust(i, 1)"
            >＋</PressSurface
          >
        </FlyToTarget>
      </div>
    </div>
    <div class="tg-flow-row">
      <strong>合计 ¥<RollingNumber :value="total.amount" :decimals="2" /></strong>
      <span class="tg-flow-checkout">
        <ActionButton
          label="核对库存"
          pending-label="核对中"
          success-label="库存充足"
          retry-label="重新核对"
          :disabled="!total.count"
          :action="check"
          cancelable
          @state-change="state = $event"
        />
        <DropletBurst v-if="state === 'success'" />
      </span>
    </div>
    <small role="status">{{
      state === "error" && total.over ? "库存不足，每种请减至 3 件以内。" : "每种限 3 件，仅模拟库存核对。"
    }}</small>
  </div>
</template>
