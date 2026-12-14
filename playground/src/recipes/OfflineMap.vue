<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Checkbox, DownloadButton, PressSurface, RollingNumber } from "@tideglass/vue";
import { initialFile, mapView, points, route, scheduleMap, updateMap } from "./OfflineMap-model";
import "./feedback.css";

const file = ref(initialFile);
const view = computed(() => mapView(file.value));
watch(file, (current, _, cleanup) => {
  const stop = scheduleMap(current, (next) => (file.value = next));
  if (stop) cleanup(stop);
});
</script>
<template>
  <div class="tg-flow tg-flow-map">
    <div class="tg-flow-row">
      <strong>青屿步道 · 离线地图</strong>
      <span><RollingNumber :duration="135" :value="file.mb" /> / 24 MB</span>
    </div>
    <svg viewBox="0 0 280 80" aria-hidden="true">
      <path :d="route" stroke-dasharray="3 5" opacity=".46" />
      <path :d="route" pathLength="100" :stroke-dasharray="view.progress + ' 100'" />
      <circle v-for="([x, y], index) in points" :key="index" :cx="x" :cy="y" r="4" />
    </svg>
    <div class="tg-flow-row">
      <span role="status">{{ view.label }}</span>
      <DownloadButton
        label="青屿步道"
        :state="file.state"
        :value="view.progress"
        :disabled="file.open"
        @action="file = updateMap(file, $event)"
      />
    </div>
    <div class="tg-flow-row">
      <template v-if="file.state === 'success'">
        <span>{{ file.open ? "码头 → 海湾 → 松林 → 灯塔" : "点击对勾查看路线" }}</span>
        <PressSurface @click="file = initialFile">重置</PressSurface>
      </template>
      <template v-else>
        <label class="tg-flow-check">
          <Checkbox :checked="file.fail" :disabled="view.active" @checked-change="file = { ...file, fail: $event }" />
          模拟校验失败
        </label>
        <PressSurface v-if="view.active" @click="file = updateMap(file, 'cancel')">取消</PressSurface>
      </template>
    </div>
  </div>
</template>
