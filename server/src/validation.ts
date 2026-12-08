import {
  LIMITS,
  isCategory,
  isPriority,
  type CreateTicketBody,
} from "@hangar/shared"

type Ok<T> = { ok: true; value: T }
type Err = { ok: false; error: string }
type Result<T> = Ok<T> | Err

function readText(value: unknown, label: string, max: number): Result<string> {
  if (typeof value !== "string" || value.trim() === "") {
    return { ok: false, error: `${label} is required` }
  }
  const trimmed = value.trim()
  if (trimmed.length > max) {
    return { ok: false, error: `${label} must be at most ${max} characters` }
  }
  return { ok: true, value: trimmed }
}

export function validateCreate(body: unknown): Result<CreateTicketBody> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body is required" }
  }
  const record = body as Record<string, unknown>
  const title = readText(record.title, "Title", LIMITS.title)
  if (!title.ok) return title
  const description = readText(record.description, "Description", LIMITS.description)
  if (!description.ok) return description
  const reporter = readText(record.reporter, "Reporter", LIMITS.reporter)
  if (!reporter.ok) return reporter
  if (record.category == null || record.category === "") {
    return { ok: false, error: "Category is required" }
  }
  if (!isCategory(record.category)) {
    return { ok: false, error: "Category is not an allowed value" }
  }
  if (record.priority == null || record.priority === "") {
    return { ok: false, error: "Priority is required" }
  }
  if (!isPriority(record.priority)) {
    return { ok: false, error: "Priority is not an allowed value" }
  }
  return {
    ok: true,
    value: {
      title: title.value,
      description: description.value,
      category: record.category,
      priority: record.priority,
      reporter: reporter.value,
    },
  }
}

export function validateComment(body: unknown): Result<string> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body is required" }
  }
  return readText((body as { body?: unknown }).body, "Comment", LIMITS.comment)
}
