export const CATEGORIES = ["Bug", "Enhancement", "Feedback"] as const
export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const
export const STATUSES = ["Submitted", "In Review", "In Progress", "Resolved"] as const

export type Category = (typeof CATEGORIES)[number]
export type Priority = (typeof PRIORITIES)[number]
export type Status = (typeof STATUSES)[number]
export type HistoryField = "status" | "priority" | "assignee"

export const LIMITS = {
  title: 120,
  description: 2000,
  reporter: 80,
  comment: 2000,
} as const

export interface HistoryEntry {
  at: string
  field: HistoryField
  from: string | null
  to: string | null
}

export interface Comment {
  at: string
  body: string
  kind: "comment" | "resolution"
}

export interface Ticket {
  id: string
  title: string
  description: string
  category: Category
  priority: Priority
  status: Status
  reporter: string
  assignee: string | null
  createdAt: string
  resolvedAt: string | null
  comments: Comment[]
  history: HistoryEntry[]
}

export interface StatusCount {
  status: Status
  count: number
}

export interface CategoryCount {
  category: Category
  count: number
}

export interface Metrics {
  total: number
  open: number
  resolved: number
  averageResolutionHours: number | null
  byStatus: StatusCount[]
  byCategory: CategoryCount[]
}

export interface Meta {
  assignees: string[]
}

export interface CreateTicketBody {
  title: string
  description: string
  category: Category
  priority: Priority
  reporter: string
}

export interface PatchTicketBody {
  priority?: Priority
  assignee?: string | null
  status?: Status
  resolutionComment?: string
}

export interface ApiError {
  error: string
}

export function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value)
}

export function isPriority(value: unknown): value is Priority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value)
}

export function isStatus(value: unknown): value is Status {
  return typeof value === "string" && (STATUSES as readonly string[]).includes(value)
}

export function nextStatus(status: Status): Status | null {
  const index = STATUSES.indexOf(status)
  if (index < 0 || index >= STATUSES.length - 1) return null
  return STATUSES[index + 1] ?? null
}
