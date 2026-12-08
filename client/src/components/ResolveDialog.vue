<script setup lang="ts">
import { ref, watch } from "vue"

const props = defineProps<{
  modelValue: boolean
  saving: boolean
}>()

const emit = defineEmits<{
  "update:modelValue": [value: boolean]
  confirm: [comment: string]
}>()

const comment = ref("")

watch(
  () => props.modelValue,
  (open) => {
    if (open) comment.value = ""
  },
)

function close() {
  emit("update:modelValue", false)
}

function confirm() {
  const value = comment.value.trim()
  if (!value) return
  emit("confirm", value)
}
</script>

<template>
  <v-dialog
    :model-value="modelValue"
    max-width="520"
    :persistent="saving"
    @update:model-value="emit('update:modelValue', Boolean($event))"
  >
    <v-card>
      <div class="pa-6 stack-4">
        <h2 class="text-h6">Resolve ticket</h2>
        <p class="text-body-2">
          Resolving locks the ticket. The comment is stored with the resolution.
        </p>
        <v-textarea v-model="comment" label="Resolution comment" auto-grow rows="3" autofocus />
        <div class="d-flex flex-wrap justify-end ga-4">
          <v-btn variant="text" :disabled="saving" @click="close">Cancel</v-btn>
          <v-btn color="primary" :disabled="!comment.trim()" :loading="saving" @click="confirm">
            Confirm resolve
          </v-btn>
        </div>
      </div>
    </v-card>
  </v-dialog>
</template>
