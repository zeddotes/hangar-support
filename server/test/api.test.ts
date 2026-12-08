import { beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import type { Metrics, Ticket } from "@hangar/shared"
import { app } from "../src/app.ts"
import { resetStore, setClock } from "../src/store.ts"

const NOW = "2026-12-02T15:00:00.000Z"

const validTicket = {
  title: "Export drops the last row",
  description: "The schedule export omits the final row of the grid.",
  category: "Bug",
  priority: "High",
  reporter: "Case worker",
}

beforeEach(() => {
  resetStore()
  setClock(() => new Date(NOW))
  delete process.env.ALLOW_RESET
})

async function ticket(id: string): Promise<Ticket> {
  const response = await request(app).get(`/api/tickets/${id}`)
  expect(response.status).toBe(200)
  return response.body as Ticket
}

describe("metrics", () => {
  it("matches the seed counts and the 50 hour average", async () => {
    const response = await request(app).get("/api/metrics")
    expect(response.status).toBe(200)
    const body = response.body as Metrics
    expect(body.total).toBe(24)
    expect(body.open).toBe(18)
    expect(body.resolved).toBe(6)
    expect(body.averageResolutionHours).toBe(50)
    expect(body.byStatus).toEqual([
      { status: "Submitted", count: 6 },
      { status: "In Review", count: 6 },
      { status: "In Progress", count: 6 },
      { status: "Resolved", count: 6 },
    ])
    expect(body.byCategory).toEqual([
      { category: "Bug", count: 11 },
      { category: "Enhancement", count: 6 },
      { category: "Feedback", count: 7 },
    ])
  })
})

describe("create", () => {
  it("adds a submitted unassigned ticket and updates the counts", async () => {
    const created = await request(app).post("/api/tickets").send(validTicket)
    expect(created.status).toBe(201)
    expect(created.body).toMatchObject({
      id: "HD-025",
      title: validTicket.title,
      status: "Submitted",
      assignee: null,
      createdAt: NOW,
      resolvedAt: null,
      comments: [],
      history: [],
    })

    const metrics = await request(app).get("/api/metrics")
    expect(metrics.body.total).toBe(25)
    expect(metrics.body.open).toBe(19)
    expect(metrics.body.resolved).toBe(6)
  })

  it("rejects missing and unknown values without adding a ticket", async () => {
    const missing = await request(app).post("/api/tickets").send({ ...validTicket, title: "  " })
    expect(missing.status).toBe(400)
    expect(missing.body.error).toBe("Title is required")

    const category = await request(app).post("/api/tickets").send({ ...validTicket, category: "Task" })
    expect(category.status).toBe(400)
    expect(category.body.error).toBe("Category is not an allowed value")

    const metrics = await request(app).get("/api/metrics")
    expect(metrics.body.total).toBe(24)
  })
})

describe("transitions", () => {
  it("rejects a skipped status without changing the ticket", async () => {
    const before = await ticket("HD-001")
    const response = await request(app).patch("/api/tickets/HD-001").send({ status: "In Progress" })
    expect(response.status).toBe(400)
    expect(response.body.error).toMatch(/Cannot change status/)
    expect(await ticket("HD-001")).toEqual(before)
  })

  it("rejects a backward status without changing the ticket", async () => {
    const before = await ticket("HD-002")
    const response = await request(app).patch("/api/tickets/HD-002").send({ status: "Submitted" })
    expect(response.status).toBe(400)
    expect(await ticket("HD-002")).toEqual(before)
  })

  it("rejects In Progress without an assignee, including a combined update", async () => {
    const before = await ticket("HD-002")
    const cleared = await request(app).patch("/api/tickets/HD-002").send({ assignee: null })
    expect(cleared.status).toBe(200)
    expect(cleared.body.assignee).toBeNull()

    const blocked = await request(app).patch("/api/tickets/HD-002").send({ status: "In Progress" })
    expect(blocked.status).toBe(400)
    expect(blocked.body.error).toMatch(/assignee is required/i)

    const combined = await request(app)
      .patch("/api/tickets/HD-002")
      .send({ assignee: null, status: "In Progress" })
    expect(combined.status).toBe(400)
    expect((await ticket("HD-002")).status).toBe("In Review")
    expect((await ticket("HD-002")).history).toEqual(before.history.concat(cleared.body.history.slice(-1)))
  })

  it("accepts assignee and the next status in one patch", async () => {
    const response = await request(app)
      .patch("/api/tickets/HD-001")
      .send({ assignee: "Alex", status: "In Review", priority: "High" })
    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({ status: "In Review", assignee: "Alex", priority: "High" })
    expect(response.body.history).toEqual([
      { at: NOW, field: "status", from: "Submitted", to: "In Review" },
      { at: NOW, field: "priority", from: "Low", to: "High" },
      { at: NOW, field: "assignee", from: null, to: "Alex" },
    ])
  })

  it("resolves an assigned in-progress ticket and then locks it", async () => {
    const started = await request(app)
      .patch("/api/tickets/HD-003")
      .send({ status: "Resolved" })
    expect(started.status).toBe(400)
    expect(started.body.error).toBe("A resolution comment is required")
    expect((await ticket("HD-003")).status).toBe("In Progress")

    const resolved = await request(app)
      .patch("/api/tickets/HD-003")
      .send({ status: "Resolved", resolutionComment: "  Recounted the roster.  " })
    expect(resolved.status).toBe(200)
    expect(resolved.body.status).toBe("Resolved")
    expect(resolved.body.resolvedAt).toBe(NOW)
    expect(resolved.body.comments).toEqual([
      { at: NOW, body: "Recounted the roster.", kind: "resolution" },
    ])
    expect(resolved.body.history.at(-1)).toEqual({
      at: NOW,
      field: "status",
      from: "In Progress",
      to: "Resolved",
    })

    const priority = await request(app).patch("/api/tickets/HD-003").send({ priority: "Low" })
    expect(priority.status).toBe(400)
    expect(priority.body.error).toBe("Resolved tickets are read-only")

    const comment = await request(app)
      .post("/api/tickets/HD-003/comments")
      .send({ body: "One more note" })
    expect(comment.status).toBe(400)

    expect((await ticket("HD-003")).priority).toBe("Medium")
    expect((await ticket("HD-003")).comments).toHaveLength(1)

    const metrics = await request(app).get("/api/metrics")
    const addedHours = (Date.parse(NOW) - Date.parse(resolved.body.createdAt)) / 3_600_000
    expect(metrics.body.resolved).toBe(7)
    expect(metrics.body.open).toBe(17)
    expect(metrics.body.averageResolutionHours).toBeCloseTo((300 + addedHours) / 7, 5)
  })

  it("returns 404 for an unknown ticket", async () => {
    const response = await request(app).patch("/api/tickets/HD-999").send({ priority: "Low" })
    expect(response.status).toBe(404)
    expect(response.body.error).toBe("Ticket not found")
  })
})

describe("comments", () => {
  it("stores a timestamped comment on an open ticket", async () => {
    const response = await request(app)
      .post("/api/tickets/HD-001/comments")
      .send({ body: "  Can reproduce on the export screen.  " })
    expect(response.status).toBe(201)
    expect(response.body.comments).toEqual([
      { at: NOW, body: "Can reproduce on the export screen.", kind: "comment" },
    ])
  })

  it("rejects a blank comment", async () => {
    const response = await request(app).post("/api/tickets/HD-001/comments").send({ body: " " })
    expect(response.status).toBe(400)
    expect(response.body.error).toBe("Comment is required")
    expect((await ticket("HD-001")).comments).toEqual([])
  })
})

describe("reset", () => {
  it("is hidden unless the test flag is set", async () => {
    const hidden = await request(app).post("/api/reset")
    expect(hidden.status).toBe(404)

    await request(app).post("/api/tickets").send(validTicket)
    process.env.ALLOW_RESET = "true"
    const reset = await request(app).post("/api/reset")
    expect(reset.status).toBe(200)
    const metrics = await request(app).get("/api/metrics")
    expect(metrics.body.total).toBe(24)
  })
})
