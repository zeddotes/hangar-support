<script setup lang="ts">
import { CATEGORIES, LIMITS, PRIORITIES, type Category, type Priority } from "@hangar/shared"
import { ref } from "vue"
import { useRouter } from "vue-router"
import { createTicket } from "../api"

interface FormHandle {
  validate: () => Promise<{ valid: boolean }>
}

const router = useRouter()
const form = ref<FormHandle | null>(null)
const title = ref("")
const description = ref("")
const category = ref<Category | null>(null)
const priority = ref<Priority | null>(null)
const reporter = ref("")
const submitting = ref(false)
const formError = ref("")

function textRules(label: string, max: number) {
  return [
    (value: string) => !!value?.trim() || `${label} is required`,
    (value: string) => !value || value.trim().length <= max || `${label} must be at most ${max} characters`,
  ]
}

function choiceRule(label: string) {
  return [(value: string | null) => !!value || `${label} is required`]
}

async function submit() {
  formError.value = ""
  const result = await form.value?.validate()
  if (!result?.valid || !category.value || !priority.value) {
    formError.value = title.value.trim() ? "Fix the highlighted fields before submitting." : "Title is required"
    return
  }
  submitting.value = true
  try {
    const created = await createTicket({
      title: title.value,
      description: description.value,
      category: category.value,
      priority: priority.value,
      reporter: reporter.value,
    })
    await router.push(`/tickets/${created.id}`)
  } catch (err) {
    formError.value = err instanceof Error ? err.message : "Could not submit feedback"
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="page">
    <header class="page-header">
      <h1 class="text-h5">New request</h1>
      <p class="text-body-2 text-medium-emphasis">
        New tickets start as Submitted and unassigned.
      </p>
    </header>

    <v-card class="pa-6" max-width="720">
      <div class="stack-4">
      <v-alert
        v-if="formError"
        type="error"
        variant="tonal"
        data-testid="form-error"
      >
        {{ formError }}
      </v-alert>

      <v-form ref="form" class="stack-4" @submit.prevent="submit">
        <v-text-field
          id="title"
          v-model="title"
          label="Title"
          :rules="textRules('Title', LIMITS.title)"
          autocomplete="off"
        />
        <v-textarea
          id="description"
          v-model="description"
          label="Description"
          rows="4"
          auto-grow
          :rules="textRules('Description', LIMITS.description)"
        />
        <div class="pair-grid">
          <v-select
            id="category"
            v-model="category"
            :items="CATEGORIES"
            label="Category"
            :rules="choiceRule('Category')"
          />
          <v-select
            id="priority"
            v-model="priority"
            :items="PRIORITIES"
            label="Priority"
            :rules="choiceRule('Priority')"
          />
        </div>
        <v-text-field
          id="reporter"
          v-model="reporter"
          label="Reporter"
          :rules="textRules('Reporter', LIMITS.reporter)"
          autocomplete="name"
        />
        <div class="d-flex flex-wrap justify-end ga-4">
          <v-btn variant="text" to="/feedback">Cancel</v-btn>
          <v-btn type="submit" color="primary" :loading="submitting">Submit feedback</v-btn>
        </div>
      </v-form>
      </div>
    </v-card>
  </div>
</template>
