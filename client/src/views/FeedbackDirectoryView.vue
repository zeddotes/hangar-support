<script setup lang="ts">
import { CATEGORIES, PRIORITIES, STATUSES, type Category, type Priority, type Status, type Ticket } from "@hangar/shared"
import { computed, onMounted, ref } from "vue"
import { useRouter } from "vue-router"
import { getTickets } from "../api"
import { formatDate, priorityColor, statusColor } from "../format"

const router = useRouter()
const tickets = ref<Ticket[]>([])
const loading = ref(true)
const error = ref("")
const search = ref("")
const statusFilter = ref<Status | null>(null)
const categoryFilter = ref<Category | null>(null)
const priorityFilter = ref<Priority | null>(null)
const sortBy = ref<{ key: string; order: "asc" | "desc" }[]>([{ key: "id", order: "asc" }])
const pageSize = ref(10)

const headers = [
  { title: "ID", key: "id" },
  { title: "Title", key: "title" },
  { title: "Category", key: "category" },
  { title: "Priority", key: "priority" },
  { title: "Status", key: "status" },
  { title: "Assignee", key: "assignee" },
  { title: "Submitted", key: "createdAt" },
  { title: "", key: "actions", sortable: false, align: "end" as const },
]

const filtered = computed(() => {
  const query = search.value.trim().toLowerCase()
  return tickets.value.filter((item) => {
    const matchesQuery = !query || item.id.toLowerCase().includes(query) || item.title.toLowerCase().includes(query)
    const matchesStatus = !statusFilter.value || item.status === statusFilter.value
    const matchesCategory = !categoryFilter.value || item.category === categoryFilter.value
    const matchesPriority = !priorityFilter.value || item.priority === priorityFilter.value
    return matchesQuery && matchesStatus && matchesCategory && matchesPriority
  })
})

async function load() {
  loading.value = true
  error.value = ""
  try {
    tickets.value = await getTickets()
  } catch (err) {
    tickets.value = []
    error.value = err instanceof Error ? err.message : "Could not load tickets"
  } finally {
    loading.value = false
  }
}

function openRow(_event: Event, row: { item: Ticket }) {
  void router.push(`/tickets/${row.item.id}`)
}

onMounted(() => {
  void load()
})
</script>

<template>
  <div class="page">
    <div class="page-header-bar">
      <header class="page-header">
        <h1 class="text-h5">Feedback directory</h1>
        <p class="text-body-2 text-medium-emphasis">Search, filter, and open a ticket.</p>
      </header>
      <v-btn color="primary" to="/feedback/new" prepend-icon="mdi-plus">New request</v-btn>
    </div>

    <v-alert v-if="error" type="error" variant="tonal">
      {{ error }}
      <template #append>
        <v-btn variant="text" @click="load">Retry</v-btn>
      </template>
    </v-alert>

    <v-card class="pa-6">
      <div class="stack-6">
      <div class="filter-grid">
        <v-text-field
          v-model="search"
          class="filter-search"
          label="Search by ID or title"
          prepend-inner-icon="mdi-magnify"
          clearable
          hide-details
        />
        <v-select v-model="statusFilter" :items="STATUSES" label="Status" clearable hide-details />
        <v-select v-model="categoryFilter" :items="CATEGORIES" label="Category" clearable hide-details />
        <v-select v-model="priorityFilter" :items="PRIORITIES" label="Priority" clearable hide-details />
      </div>

      <v-skeleton-loader v-if="loading" type="table" />
      <v-data-table
        v-else
        v-model:sort-by="sortBy"
        v-model:items-per-page="pageSize"
        class="ticket-table"
        :headers="headers"
        :items="filtered"
        item-value="id"
        hover
        :items-per-page-options="[10, 25]"
        @click:row="openRow"
      >
        <template #item.status="{ item }">
          <v-chip size="small" :color="statusColor(item.status)" variant="tonal">{{ item.status }}</v-chip>
        </template>
        <template #item.priority="{ item }">
          <v-chip size="small" :color="priorityColor(item.priority)" variant="tonal">{{ item.priority }}</v-chip>
        </template>
        <template #item.assignee="{ item }">
          {{ item.assignee ?? "Unassigned" }}
        </template>
        <template #item.createdAt="{ item }">
          {{ formatDate(item.createdAt) }}
        </template>
        <template #item.actions="{ item }">
          <v-btn :to="`/tickets/${item.id}`" variant="text" size="small" :aria-label="`Open ${item.id}`" @click.stop>
            Open
          </v-btn>
        </template>
        <template #no-data>
          <div class="pa-8 text-medium-emphasis" data-testid="empty-state">No tickets match these filters.</div>
        </template>
      </v-data-table>
      </div>
    </v-card>
  </div>
</template>

<style scoped>
.ticket-table :deep(tbody tr) {
  cursor: pointer;
}

@media (max-width: 959px) {
  .ticket-table :deep(th),
  .ticket-table :deep(td) {
    white-space: nowrap;
  }
}

@media (max-width: 599px) {
  .ticket-table :deep(.v-data-table-footer) {
    gap: 8px 16px;
    padding: 16px 0 0;
  }
}
</style>
