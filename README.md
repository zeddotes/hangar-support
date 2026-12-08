# Hangar Dark support portal

Local proof of concept for submitting feedback, triaging tickets, and reading support metrics. Vue 3, Vuetify, and TypeScript on the client. Express keeps the supplied JSON in memory. Nothing is authenticated, stored, or deployed.

## Setup

Node 26 is pinned in `.nvmrc`.

```bash
nvm use
npm install
npx playwright install chromium
```

## Run

```bash
nvm use
npm run dev
```

The portal is at http://localhost:5173. The API is at http://localhost:3011. Vite proxies `/api` to the API. Restarting the API loads the seed again, and any tickets created in the session are dropped.

## Test

```bash
nvm use
npm test
```

`npm run test:unit` runs the API suite. `npm run test:e2e` starts both servers and runs Playwright. The API process for Playwright sets `ALLOW_RESET=true` so each test can call `POST /api/reset`. That route returns 404 otherwise.

## API

- `GET /api/meta` — assignee names from the seed file
- `GET /api/tickets` — full list
- `GET /api/tickets/:id`
- `POST /api/tickets` — `{ title, description, category, priority, reporter }`. The server assigns `HD-###`, `createdAt`, status `Submitted`, and no assignee
- `PATCH /api/tickets/:id` — any of `priority`, `assignee`, `status`, and `resolutionComment`. The resulting ticket is validated. An illegal result does not change the record
- `POST /api/tickets/:id/comments` — `{ body }`
- `GET /api/metrics` — totals, average resolution hours, and ordered status and category counts
- `POST /api/reset` — test-only, requires `ALLOW_RESET=true`

Status may only move `Submitted → In Review → In Progress → Resolved`. `In Progress` and `Resolved` require an assignee. Resolving requires a non-empty resolution comment, which is stored on the ticket, and sets `resolvedAt`. A resolved ticket rejects later edits and comments. Validation errors are HTTP 400 `{ error }`. Unknown ids are 404.

## Assumptions

- Search, status, category, priority filters, sorting, and pagination run in the browser. `GET /api/tickets` returns every ticket.
- Title, description, and reporter are required trimmed strings. Category and priority are the closed sets in `@hangar/shared`. Assignees are the names in the seed file, or empty.
- The UI offers only the next status. The server still rejects skipped, backward, and assignee-less transitions.
- Average resolution time is the mean of `resolvedAt - createdAt` in hours for resolved tickets. On this seed that is **50 hours**. The brief says 54. The file was not edited. The six durations are 30, 38, 46, 54, 62, and 70 hours.
- There is no database, authentication, or chart built into Vuetify. Status and category bars use vue-chartjs. Counts are also printed as text.

## AI usage

Cursor's coding agent (Grok) drafted this portal from the challenge brief and the seed file. The 50-hour average was calculated from the six resolved tickets and locked in with a server test. The lifecycle rules were checked with Vitest, and the submit-to-resolve path was run in a browser and with Playwright.
