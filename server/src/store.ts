import type { PatchTicketBody, Ticket } from "@hangar/shared"
import { applyPatch } from "./transitions.ts"
import { validateComment, validateCreate } from "./validation.ts"

export interface SeedFile {
  assignees: string[]
  tickets: Ticket[]
}

let seed: SeedFile = { assignees: [], tickets: [] }
let assignees: string[] = []
let tickets: Ticket[] = []
let clock: () => Date = () => new Date()

export function initStore(next: SeedFile) {
  seed = next
  resetStore()
}

export function resetStore() {
  assignees = [...seed.assignees]
  tickets = structuredClone(seed.tickets)
}

export function setClock(next: () => Date) {
  clock = next
}

export function listTickets(): Ticket[] {
  return tickets
}

export function getAssignees(): string[] {
  return assignees
}

function nextId(): string {
  const max = tickets.reduce((highest, ticket) => {
    const match = /^HD-(\d+)$/.exec(ticket.id)
    if (!match) return highest
    return Math.max(highest, Number(match[1]))
  }, 0)
  return `HD-${String(max + 1).padStart(3, "0")}`
}

export function createTicket(body: unknown, now = clock()) {
  const parsed = validateCreate(body)
  if (!parsed.ok) return { ok: false as const, status: 400, error: parsed.error }
  const ticket: Ticket = {
    id: nextId(),
    title: parsed.value.title,
    description: parsed.value.description,
    category: parsed.value.category,
    priority: parsed.value.priority,
    status: "Submitted",
    reporter: parsed.value.reporter,
    assignee: null,
    createdAt: now.toISOString(),
    resolvedAt: null,
    comments: [],
    history: [],
  }
  tickets.push(ticket)
  return { ok: true as const, status: 201, ticket }
}

export function patchTicket(id: string, patch: PatchTicketBody, now = clock()) {
  const index = tickets.findIndex((ticket) => ticket.id === id)
  if (index < 0) return { ok: false as const, status: 404, error: "Ticket not found" }
  const current = tickets[index]
  if (!current) return { ok: false as const, status: 404, error: "Ticket not found" }
  const applied = applyPatch(current, patch, assignees, now)
  if (!applied.ok) return { ok: false as const, status: 400, error: applied.error }
  tickets[index] = applied.ticket
  return { ok: true as const, status: 200, ticket: applied.ticket }
}

export function addComment(id: string, body: unknown, now = clock()) {
  const index = tickets.findIndex((ticket) => ticket.id === id)
  if (index < 0) return { ok: false as const, status: 404, error: "Ticket not found" }
  const current = tickets[index]
  if (!current) return { ok: false as const, status: 404, error: "Ticket not found" }
  if (current.status === "Resolved") {
    return { ok: false as const, status: 400, error: "Resolved tickets are read-only" }
  }
  const parsed = validateComment(body)
  if (!parsed.ok) return { ok: false as const, status: 400, error: parsed.error }
  const ticket: Ticket = {
    ...current,
    comments: [...current.comments, { at: now.toISOString(), body: parsed.value, kind: "comment" }],
  }
  tickets[index] = ticket
  return { ok: true as const, status: 201, ticket }
}
