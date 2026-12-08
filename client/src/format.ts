import type { Priority, Status } from "@hangar/shared"

export function formatDate(value: string | null): string {
  if (!value) return "—"
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value))
}

export function formatHours(hours: number | null): string {
  if (hours == null || Number.isNaN(hours)) return "—"
  const rounded = Math.round(hours * 10) / 10
  const text = Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)
  return `${text} h`
}

export function statusColor(status: Status): string {
  switch (status) {
    case "Submitted":
      return "secondary"
    case "In Review":
      return "info"
    case "In Progress":
      return "warning"
    case "Resolved":
      return "success"
  }
}

export function priorityColor(priority: Priority): string {
  switch (priority) {
    case "Low":
      return "secondary"
    case "Medium":
      return "info"
    case "High":
      return "warning"
    case "Critical":
      return "error"
  }
}
