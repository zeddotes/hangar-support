import {
  LIMITS,
  STATUSES,
  isPriority,
  isStatus,
  type PatchTicketBody,
  type Ticket,
} from "@hangar/shared"

type Applied = { ok: true; ticket: Ticket }
type Rejected = { ok: false; error: string }

export function applyPatch(
  ticket: Ticket,
  patch: PatchTicketBody,
  assignees: readonly string[],
  now: Date,
): Applied | Rejected {
  if (ticket.status === "Resolved") {
    return { ok: false, error: "Resolved tickets are read-only" }
  }
  if (!patch || typeof patch !== "object") {
    return { ok: false, error: "Request body is required" }
  }

  const hasPriority = patch.priority !== undefined
  const hasAssignee = Object.prototype.hasOwnProperty.call(patch, "assignee")
  const hasStatus = patch.status !== undefined
  const hasResolution = patch.resolutionComment !== undefined

  if (!hasPriority && !hasAssignee && !hasStatus && !hasResolution) {
    return { ok: false, error: "No changes provided" }
  }

  if (hasPriority && !isPriority(patch.priority)) {
    return { ok: false, error: "Priority is not an allowed value" }
  }

  let assignee = ticket.assignee
  if (hasAssignee) {
    const raw = patch.assignee
    const normalized = raw === "" || raw == null ? null : raw
    if (typeof normalized !== "string" && normalized !== null) {
      return { ok: false, error: "Assignee is not an allowed value" }
    }
    if (normalized !== null && !assignees.includes(normalized)) {
      return { ok: false, error: "Assignee is not an allowed value" }
    }
    assignee = normalized
  }

  if (hasStatus && !isStatus(patch.status)) {
    return { ok: false, error: "Status is not an allowed value" }
  }

  const status = hasStatus && patch.status ? patch.status : ticket.status
  if (status !== ticket.status && STATUSES.indexOf(status) !== STATUSES.indexOf(ticket.status) + 1) {
    return { ok: false, error: `Cannot change status from ${ticket.status} to ${status}` }
  }

  if ((status === "In Progress" || status === "Resolved") && !assignee) {
    return { ok: false, error: "An assignee is required before a ticket can be In Progress" }
  }

  let resolution: string | null = null
  if (status === "Resolved") {
    resolution = (patch.resolutionComment ?? "").trim()
    if (!resolution) {
      return { ok: false, error: "A resolution comment is required" }
    }
    if (resolution.length > LIMITS.comment) {
      return { ok: false, error: `Resolution comment must be at most ${LIMITS.comment} characters` }
    }
  } else if (hasResolution && (patch.resolutionComment ?? "").trim() !== "") {
    return { ok: false, error: "A resolution comment is only allowed when resolving a ticket" }
  }

  const priority = hasPriority && patch.priority ? patch.priority : ticket.priority
  const at = now.toISOString()
  const history = [...ticket.history]
  if (status !== ticket.status) {
    history.push({ at, field: "status", from: ticket.status, to: status })
  }
  if (priority !== ticket.priority) {
    history.push({ at, field: "priority", from: ticket.priority, to: priority })
  }
  if (assignee !== ticket.assignee) {
    history.push({ at, field: "assignee", from: ticket.assignee, to: assignee })
  }

  const comments = [...ticket.comments]
  if (resolution) {
    comments.push({ at, body: resolution, kind: "resolution" })
  }

  return {
    ok: true,
    ticket: {
      ...ticket,
      priority,
      assignee,
      status,
      resolvedAt: status === "Resolved" ? at : ticket.resolvedAt,
      history,
      comments,
    },
  }
}
