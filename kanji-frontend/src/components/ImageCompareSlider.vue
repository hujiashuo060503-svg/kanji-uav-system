<template>
  <div class="compare-wrapper">
    <img :src="afterImage" class="compare-img" alt="After" />
    <div class="before-layer" :style="{ clipPath: `inset(0 ${100 - position}% 0 0)` }">
      <img :src="beforeImage" class="compare-img" alt="Before" />
    </div>

    <span class="badge badge-left">{{ beforeLabel }}</span>
    <span class="badge badge-right">{{ afterLabel }}</span>
    <span class="drag-hint">← 左右拖动滑块对比 →</span>

    <div class="divider-line" :style="{ left: `${position}%` }">
      <div class="divider-handle">⇄</div>
    </div>

    <input
      v-model="position"
      type="range"
      min="0"
      max="100"
      class="compare-range"
      aria-label="拖动对比影像"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface CompareProps {
  beforeImage: string
  afterImage: string
  beforeLabel?: string
  afterLabel?: string
}

withDefaults(defineProps<CompareProps>(), {
  beforeLabel: '原片 / 日景',
  afterLabel: '成片 / 夜景'
})

const position = ref<number>(50)
</script>

<style scoped>
.compare-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 14px;
  user-select: none;
  background: #020617;
}
.compare-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  pointer-events: none;
}
.before-layer {
  position: absolute;
  inset: 0;
}
.badge {
  position: absolute;
  top: 14px;
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  color: #ffffff;
  background: rgba(2, 6, 23, 0.68);
  border: 1px solid rgba(255, 255, 255, 0.2);
  backdrop-filter: blur(8px);
  z-index: 2;
}
.badge-left {
  left: 14px;
}
.badge-right {
  right: 14px;
}
.drag-hint {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);
  background: rgba(2, 6, 23, 0.52);
  backdrop-filter: blur(6px);
  z-index: 2;
  pointer-events: none;
}
.divider-line {
  position: absolute;
  top: 0;
  bottom: 0;
  width: 2px;
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 0 12px rgba(0, 0, 0, 0.6);
  z-index: 3;
  pointer-events: none;
}
.divider-handle {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: #ffffff;
  color: #0284c7;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  font-weight: 800;
  box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
  border: 2px solid #e0f2fe;
}
.compare-range {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: ew-resize;
  z-index: 4;
}
</style>
