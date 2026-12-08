import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import express, { type ErrorRequestHandler, type Response } from "express"
import type { PatchTicketBody } from "@hangar/shared"
import { computeMetrics } from "./metrics"
import {
  addComment,
  createTicket,
  getAssignees,
  initStore,
  listTickets,
  patchTicket,
  resetStore,
} from "./store"

const dataPath = join(dirname(fileURLToPath(import.meta.url)), "../data/hangar_support_dummy_data.json")
initStore(JSON.parse(readFileSync(dataPath, "utf8")))

export const app = express()
app.use(express.json())

function fail(res: Response, status: number, error: string) {
  res.status(status).json({ error })
}

app.get("/api/meta", (_req, res) => {
  res.json({ assignees: getAssignees() })
})

app.get("/api/metrics", (_req, res) => {
  res.json(computeMetrics(listTickets()))
})

app.get("/api/tickets", (_req, res) => {
  res.json(listTickets())
})

app.get("/api/tickets/:id", (req, res) => {
  const ticket = listTickets().find((item) => item.id === req.params.id)
  if (!ticket) {
    fail(res, 404, "Ticket not found")
    return
  }
  res.json(ticket)
})

app.post("/api/tickets", (req, res) => {
  const result = createTicket(req.body)
  if (!result.ok) {
    fail(res, result.status, result.error)
    return
  }
  res.status(result.status).json(result.ticket)
})

app.patch("/api/tickets/:id", (req, res) => {
  const result = patchTicket(req.params.id, req.body as PatchTicketBody)
  if (!result.ok) {
    fail(res, result.status, result.error)
    return
  }
  res.status(result.status).json(result.ticket)
})

app.post("/api/tickets/:id/comments", (req, res) => {
  const result = addComment(req.params.id, req.body)
  if (!result.ok) {
    fail(res, result.status, result.error)
    return
  }
  res.status(result.status).json(result.ticket)
})

app.post("/api/reset", (_req, res) => {
  if (process.env.ALLOW_RESET !== "true") {
    fail(res, 404, "Not found")
    return
  }
  resetStore()
  res.json({ ok: true })
})

const jsonError: ErrorRequestHandler = (err, _req, res, next) => {
  if (err instanceof SyntaxError && "body" in err) {
    res.status(400).json({ error: "Request body must be JSON" })
    return
  }
  next(err)
}

app.use(jsonError)
