<script setup lang="ts">
defineProps<{
  label: string
  value: string
  hint: string
  testId: string
}>()
</script>

<template>
  <v-card class="pa-6" height="100%">
    <div class="stack-2">
      <div class="text-overline text-medium-emphasis">{{ label }}</div>
      <div class="text-h4" :data-testid="testId">{{ value }}</div>
      <div class="text-caption text-medium-emphasis">{{ hint }}</div>
    </div>
  </v-card>
</template>
