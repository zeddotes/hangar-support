<script setup lang="ts">
import {
  PRIORITIES,
  nextStatus,
  type HistoryEntry,
  type Priority,
  type Ticket,
} from "@hangar/shared"
import { computed, ref, watch } from "vue"
import { useRoute } from "vue-router"
import { ApiError, addComment, getMeta, getTicket, updateTicket } from "../api"
import ResolveDialog from "../components/ResolveDialog.vue"
import { formatDate, priorityColor, statusColor } from "../format"

const route = useRoute()
const ticketId = computed(() => String(route.params.id ?? ""))

const ticket = ref<Ticket | null>(null)
const assignees = ref<string[]>([])
const loading = ref(true)
const pending = ref<null | "comment" | "fields" | "status">(null)
const missing = ref(false)
const error = ref("")
const priorityValue = ref<Priority>("Low")
const assigneeValue = ref("")
const commentDraft = ref("")
const resolveOpen = ref(false)
const snackbar = ref(false)
const snackbarText = ref("")

const busy = computed(() => pending.value !== null)
const resolved = computed(() => ticket.value?.status === "Resolved")
const next = computed(() => (ticket.value ? nextStatus(ticket.value.status) : null))
const assigneeItems = computed(() => [
  { title: "Unassigned", value: "" },
  ...assignees.value.map((name) => ({ title: name, value: name })),
])
const dirty = computed(() => {
  if (!ticket.value) return false
  return priorityValue.value !== ticket.value.priority || (assigneeValue.value || null) !== ticket.value.assignee
})
const advanceNeedsAssignee = computed(() => next.value === "In Progress" || next.value === "Resolved")
const advanceDisabled = computed(() => advanceNeedsAssignee.value && !assigneeValue.value)

function notify(text: string) {
  snackbarText.value = text
  snackbar.value = true
}

function syncForm() {
  if (!ticket.value) return
  priorityValue.value = ticket.value.priority
  assigneeValue.value = ticket.value.assignee ?? ""
}

function message(err: unknown) {
  return err instanceof Error ? err.message : "Request failed"
}

async function load() {
  loading.value = true
  error.value = ""
  missing.value = false
  ticket.value = null
  try {
    const [nextTicket, meta] = await Promise.all([getTicket(ticketId.value), getMeta()])
    ticket.value = nextTicket
    assignees.value = meta.assignees
    syncForm()
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) missing.value = true
    else error.value = message(err)
  } finally {
    loading.value = false
  }
}

async function sendPatch(
  body: { priority: Priority; assignee: string | null; status?: Ticket["status"]; resolutionComment?: string },
  success: string,
  action: "fields" | "status",
) {
  if (!ticket.value) return
  pending.value = action
  error.value = ""
  try {
    ticket.value = await updateTicket(ticket.value.id, body)
    syncForm()
    notify(success)
  } catch (err) {
    error.value = message(err)
    const current = ticket.value
    if (current) {
      try {
        ticket.value = await getTicket(current.id)
        syncForm()
      } catch {
        // Keep the error from the failed update.
      }
    }
  } finally {
    pending.value = null
  }
}

async function saveFields() {
  await sendPatch(
    { priority: priorityValue.value, assignee: assigneeValue.value || null },
    "Ticket updated",
    "fields",
  )
}

async function advance() {
  if (!next.value) return
  if (next.value === "Resolved") {
    resolveOpen.value = true
    return
  }
  const label = next.value
  await sendPatch(
    { status: label, priority: priorityValue.value, assignee: assigneeValue.value || null },
    `Moved to ${label}`,
    "status",
  )
}

async function confirmResolve(comment: string) {
  await sendPatch(
    {
      status: "Resolved",
      priority: priorityValue.value,
      assignee: assigneeValue.value || null,
      resolutionComment: comment,
    },
    "Ticket resolved",
    "status",
  )
  if (!error.value) resolveOpen.value = false
}

async function submitComment() {
  if (!ticket.value) return
  const body = commentDraft.value.trim()
  if (!body) {
    error.value = "Comment is required"
    return
  }
  pending.value = "comment"
  error.value = ""
  try {
    ticket.value = await addComment(ticket.value.id, body)
    commentDraft.value = ""
    syncForm()
    notify("Comment added")
  } catch (err) {
    error.value = message(err)
  } finally {
    pending.value = null
  }
}

function historyText(entry: HistoryEntry) {
  const from = entry.from ?? "Unassigned"
  const to = entry.to ?? "Unassigned"
  if (entry.field === "status") return `Status changed from ${from} to ${to}`
  if (entry.field === "priority") return `Priority changed from ${from} to ${to}`
  return `Assignee changed from ${from} to ${to}`
}

watch(ticketId, () => {
  void load()
}, { immediate: true })
</script>

<template>
  <div>
    <v-skeleton-loader v-if="loading" type="article, actions" />

    <v-alert v-else-if="missing" type="warning" variant="tonal" title="Ticket not found">
      <v-btn class="mt-4" variant="text" to="/feedback">Back to feedback</v-btn>
    </v-alert>

    <v-alert v-else-if="error && !ticket" type="error" variant="tonal">
      {{ error }}
      <template #append>
        <v-btn variant="text" @click="load">Retry</v-btn>
      </template>
    </v-alert>

    <div v-else-if="ticket" class="page">
      <header class="page-header">
        <div class="text-overline text-medium-emphasis">{{ ticket.id }}</div>
        <div class="d-flex flex-wrap align-center ga-4">
          <h1 class="text-h5">{{ ticket.title }}</h1>
          <v-chip :color="statusColor(ticket.status)" variant="tonal" data-testid="ticket-status">
            {{ ticket.status }}
          </v-chip>
          <v-chip :color="priorityColor(ticket.priority)" variant="tonal">{{ ticket.priority }}</v-chip>
        </div>
      </header>

      <v-alert v-if="resolved" type="success" variant="tonal">
        This ticket is resolved and read-only.
      </v-alert>
      <v-alert v-if="error" type="error" variant="tonal" data-testid="ticket-error">
        {{ error }}
      </v-alert>

      <div class="detail-grid">
        <div class="stack-6">
          <v-card class="pa-6">
            <div class="stack-4">
            <h2 class="text-subtitle-1 font-weight-medium">Report</h2>
            <p class="text-body-1">{{ ticket.description }}</p>
            <div class="meta-grid text-body-2">
              <div class="meta-item"><span class="text-medium-emphasis">Category</span><div>{{ ticket.category }}</div></div>
              <div class="meta-item"><span class="text-medium-emphasis">Reporter</span><div>{{ ticket.reporter }}</div></div>
              <div class="meta-item"><span class="text-medium-emphasis">Submitted</span><div>{{ formatDate(ticket.createdAt) }}</div></div>
              <div class="meta-item"><span class="text-medium-emphasis">Resolved</span><div>{{ formatDate(ticket.resolvedAt) }}</div></div>
            </div>
            </div>
          </v-card>

          <v-card class="pa-6">
            <div class="stack-4">
            <h2 class="text-subtitle-1 font-weight-medium">Comments</h2>
            <p v-if="ticket.comments.length === 0" class="text-body-2 text-medium-emphasis">No comments yet.</p>
            <div v-else class="stack-4">
              <article v-for="(comment, index) in ticket.comments" :key="`${comment.at}-${index}`" class="stack-2">
                <v-chip
                  v-if="comment.kind === 'resolution'"
                  class="align-self-start"
                  size="x-small"
                  color="success"
                  variant="tonal"
                >
                  Resolution
                </v-chip>
                <div class="text-body-2">{{ comment.body }}</div>
                <div class="text-caption text-medium-emphasis">{{ formatDate(comment.at) }}</div>
              </article>
            </div>
            <v-textarea
              v-model="commentDraft"
              label="Comment"
              rows="2"
              auto-grow
              :disabled="resolved || busy"
            />
            <div class="d-flex flex-wrap justify-end">
              <v-btn color="primary" :disabled="resolved || !commentDraft.trim()" :loading="pending === 'comment'" @click="submitComment">
                Add comment
              </v-btn>
            </div>
            </div>
          </v-card>
          </div>

        <div class="stack-6">
          <v-card class="pa-6">
            <div class="stack-4">
            <h2 class="text-subtitle-1 font-weight-medium">Triage</h2>
            <v-select
              v-model="priorityValue"
              :items="PRIORITIES"
              label="Priority"
              :disabled="resolved || busy"
            />
            <v-select
              v-model="assigneeValue"
              :items="assigneeItems"
              label="Assignee"
              :disabled="resolved || busy"
            />
            <p v-if="!resolved && advanceDisabled" class="text-body-2 text-medium-emphasis">
              Choose an assignee before moving to {{ next }}.
            </p>
            <div class="d-flex flex-wrap ga-4">
              <v-btn variant="tonal" :disabled="resolved || !dirty" :loading="pending === 'fields'" @click="saveFields">
                Save changes
              </v-btn>
              <v-btn
                v-if="next"
                color="primary"
                :disabled="advanceDisabled || busy"
                :loading="pending === 'status'"
                @click="advance"
              >
                {{ next === "Resolved" ? "Resolve" : `Move to ${next}` }}
              </v-btn>
            </div>
            </div>
          </v-card>

          <v-card class="pa-6">
            <div class="stack-4">
            <h2 class="text-subtitle-1 font-weight-medium">Activity</h2>
            <p v-if="ticket.history.length === 0" class="text-body-2 text-medium-emphasis">No activity yet.</p>
            <v-timeline v-else side="end">
              <v-timeline-item
                v-for="(entry, index) in ticket.history"
                :key="`${entry.at}-${index}`"
                dot-color="primary"
                size="x-small"
              >
                <div class="stack-2">
                  <div class="text-body-2">{{ historyText(entry) }}</div>
                  <div class="text-caption text-medium-emphasis">{{ formatDate(entry.at) }}</div>
                </div>
              </v-timeline-item>
            </v-timeline>
            </div>
          </v-card>
          </div>
        </div>

      <ResolveDialog v-model="resolveOpen" :saving="pending === 'status'" @confirm="confirmResolve" />
      <v-snackbar v-model="snackbar" :timeout="2500">{{ snackbarText }}</v-snackbar>
    </div>
  </div>
</template>
