import { CATEGORIES, STATUSES, type Metrics, type Ticket } from "@hangar/shared"

export function computeMetrics(tickets: readonly Ticket[]): Metrics {
  const resolvedTickets = tickets.filter((ticket) => ticket.status === "Resolved" && ticket.resolvedAt)
  const resolved = resolvedTickets.length
  const total = tickets.length
  const open = tickets.filter((ticket) => ticket.status !== "Resolved").length

  let averageResolutionHours: number | null = null
  if (resolved > 0) {
    const sum = resolvedTickets.reduce((totalHours, ticket) => {
      const created = new Date(ticket.createdAt).getTime()
      const done = new Date(ticket.resolvedAt as string).getTime()
      return totalHours + (done - created) / 3_600_000
    }, 0)
    averageResolutionHours = sum / resolved
  }

  return {
    total,
    open,
    resolved,
    averageResolutionHours,
    byStatus: STATUSES.map((status) => ({
      status,
      count: tickets.filter((ticket) => ticket.status === status).length,
    })),
    byCategory: CATEGORIES.map((category) => ({
      category,
      count: tickets.filter((ticket) => ticket.category === category).length,
    })),
  }
}
