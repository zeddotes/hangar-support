<script setup lang="ts">
import { BarElement, CategoryScale, Chart as ChartJS, LinearScale, Tooltip } from "chart.js"
import { computed } from "vue"
import { Bar } from "vue-chartjs"
import { useTheme } from "vuetify"

ChartJS.register(BarElement, CategoryScale, LinearScale, Tooltip)

const props = defineProps<{
  title: string
  labels: string[]
  counts: number[]
}>()

const theme = useTheme()

const colors = computed(() => {
  const palette = theme.current.value.colors
  return [palette.primary, palette.info, palette.warning, palette.success, palette.secondary]
})

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      data: props.counts,
      backgroundColor: props.labels.map((_, index) => colors.value[index % colors.value.length]),
      borderRadius: 4,
      maxBarThickness: 48,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    tooltip: { enabled: true },
  },
  scales: {
    y: {
      beginAtZero: true,
      ticks: { precision: 0 },
    },
  },
}
</script>

<template>
  <section class="stack-4" :aria-label="title">
    <h2 class="text-subtitle-1 font-weight-medium">{{ title }}</h2>
    <ul class="breakdown-list">
      <li v-for="(label, index) in labels" :key="label">
        <span>{{ label }}</span>
        <span class="font-weight-medium">{{ counts[index] }}</span>
      </li>
    </ul>
    <div class="chart-frame" aria-hidden="true">
      <Bar :data="chartData" :options="chartOptions" :key="theme.global.name.value" />
    </div>
  </section>
</template>

<style scoped>
.breakdown-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  padding: 0;
  margin: 0;
}

.breakdown-list li {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  line-height: 1.5;
}

.chart-frame {
  height: 220px;
}
</style>
