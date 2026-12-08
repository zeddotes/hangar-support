<script setup lang="ts">
import type { Metrics } from "@hangar/shared"
import { computed, onMounted, ref } from "vue"
import { ApiError } from "../api"
import { getMetrics } from "../api"
import BreakdownChart from "../components/BreakdownChart.vue"
import MetricCard from "../components/MetricCard.vue"
import { formatHours } from "../format"

const metrics = ref<Metrics | null>(null)
const loading = ref(true)
const error = ref("")

const cards = computed(() => {
  const current = metrics.value
  if (!current) return []
  return [
    { label: "Total", value: String(current.total), hint: "All tickets", testId: "metric-total" },
    { label: "Open", value: String(current.open), hint: "Every status except Resolved", testId: "metric-open" },
    { label: "Resolved", value: String(current.resolved), hint: "Closed with a resolution", testId: "metric-resolved" },
    {
      label: "Avg. resolution",
      value: formatHours(current.averageResolutionHours),
      hint: "Resolved tickets only",
      testId: "metric-average",
    },
  ]
})

async function load() {
  loading.value = true
  error.value = ""
  try {
    metrics.value = await getMetrics()
  } catch (err) {
    metrics.value = null
    error.value = err instanceof ApiError ? err.message : "Could not load metrics"
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="text-h5">Overview</h1>
      <p class="text-body-2 text-medium-emphasis">Ticket volume and resolution time.</p>
    </header>

    <v-alert v-if="error" type="error" variant="tonal">
      {{ error }}
      <template #append>
        <v-btn variant="text" @click="load">Retry</v-btn>
      </template>
    </v-alert>

    <div v-if="loading" class="metric-grid">
      <v-skeleton-loader v-for="index in 4" :key="index" type="article" />
    </div>

    <template v-else-if="metrics">
      <div class="metric-grid">
        <MetricCard
          v-for="card in cards"
          :key="card.testId"
          :label="card.label"
          :value="card.value"
          :hint="card.hint"
          :test-id="card.testId"
        />
      </div>
      <div class="split-grid">
        <v-card class="pa-6" height="100%">
          <BreakdownChart
            title="Tickets by status"
            :labels="metrics.byStatus.map((row) => row.status)"
            :counts="metrics.byStatus.map((row) => row.count)"
          />
        </v-card>
        <v-card class="pa-6" height="100%">
          <BreakdownChart
            title="Tickets by category"
            :labels="metrics.byCategory.map((row) => row.category)"
            :counts="metrics.byCategory.map((row) => row.count)"
          />
        </v-card>
      </div>
    </template>
  </div>
</template>
