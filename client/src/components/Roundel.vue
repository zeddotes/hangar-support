<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 40 })
</script>

<template>
  <span class="roundel" :style="{ width: `${size}px`, height: `${size}px` }" aria-hidden="true">
    <span class="roundel-disc">
      <v-icon icon="mdi-leaf-maple" :size="Math.round(size * 0.42)" />
    </span>
  </span>
</template>

<style scoped>
.roundel {
  display: inline-grid;
  place-items: center;
  flex: none;
  border-radius: 50%;
  background: #003080;
}

.roundel-disc {
  display: inline-grid;
  place-items: center;
  width: 68%;
  height: 68%;
  border-radius: 50%;
  background: #fff;
  color: #d2291c;
}
</style>
