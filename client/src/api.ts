import type { Meta, Metrics, PatchTicketBody, Ticket } from "@hangar/shared"

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  })
  const data = (await response.json().catch(() => ({}))) as { error?: string }
  if (!response.ok) {
    throw new ApiError(data.error || "Request failed", response.status)
  }
  return data as T
}

let metaRequest: Promise<Meta> | null = null

export function getMeta() {
  metaRequest ??= api<Meta>("/api/meta").catch((error: unknown) => {
    metaRequest = null
    throw error
  })
  return metaRequest
}

export function getMetrics() {
  return api<Metrics>("/api/metrics")
}

export function getTickets() {
  return api<Ticket[]>("/api/tickets")
}

export function getTicket(id: string) {
  return api<Ticket>(`/api/tickets/${encodeURIComponent(id)}`)
}

export function createTicket(body: {
  title: string
  description: string
  category: string
  priority: string
  reporter: string
}) {
  return api<Ticket>("/api/tickets", { method: "POST", body: JSON.stringify(body) })
}

export function updateTicket(id: string, body: PatchTicketBody) {
  return api<Ticket>(`/api/tickets/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  })
}

export function addComment(id: string, body: string) {
  return api<Ticket>(`/api/tickets/${encodeURIComponent(id)}/comments`, {
    method: "POST",
    body: JSON.stringify({ body }),
  })
}
