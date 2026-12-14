<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { PressSurface, RollingNumber, SendFeedback, VoiceActivity } from "@tideglass/vue/motion";
import { blank, noteView, scheduleNote, toggleNote } from "./VoiceNote-model";
import "./feedback.css";

const note = ref(blank);
const view = computed(() => noteView(note.value));
watch(note, (current, _, cleanup) => {
  const stop = scheduleNote(current, (next) => (note.value = next));
  if (stop) cleanup(stop);
});
</script>
<template>
  <div class="tg-flow tg-flow-voice">
    <div class="tg-flow-row">
      <strong>语音留言 · 模拟</strong>
      <span><RollingNumber :duration="145" :value="note.step / 2" :decimals="1" /> / 6 秒</span>
    </div>
    <VoiceActivity :levels="view.levels" label="模拟录音电平" />
    <div class="tg-flow-slot">
      <SendFeedback
        v-if="note.mode === 'sending' || note.mode === 'sent'"
        :state="note.mode === 'sent' ? 'success' : 'pending'"
        layout="inline"
      />
      <span v-else role="status">{{ view.label }}</span>
    </div>
    <div class="tg-flow-row">
      <PressSurface @click="note = toggleNote(note)">{{ view.action }}</PressSurface>
      <PressSurface v-if="view.canClear" @click="note = blank">清空</PressSurface>
      <PressSurface v-if="view.canSend" @click="note = { ...note, mode: 'sending' }">发送</PressSurface>
    </div>
  </div>
</template>
