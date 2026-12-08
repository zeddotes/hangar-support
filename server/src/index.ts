import { app } from "./app.ts"

const port = Number(process.env.PORT ?? 3011)
app.listen(port, () => {
  console.log(`API listening on http://localhost:${port}`)
})
