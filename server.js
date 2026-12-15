import "./build.mjs"
import { createServer } from "node:http"
import { readFileSync } from "node:fs"
import { WebSocketServer } from "ws"
import { createLobby, validOrigin } from "./lobby.js"

const files = new Map()
for (const path of [
  "index.html",
  "style.css",
  "client.js",
  "realm.js",
  "scene.css",
  "art.js",
  "units.js",
  "academy.png",
  "class-a.png",
  "class-b.png",
  "familiars.png",
]) {
  const type = {
    html: "text/html",
    js: "text/javascript",
    css: "text/css",
    png: "image/png",
  }[path.split(".").at(-1)]
  files.set("/" + path, {
    type,
    data: readFileSync(new URL("./public/" + path, import.meta.url)),
  })
}
const server = createServer((req, res) => {
  const path = req.url.split("?")[0]
  if (path === "/healthz")
    return res.writeHead(200, { "Content-Type": "text/plain" }).end("ok")
  const file = files.get(path === "/" ? "/index.html" : path)
  if (!file || !["GET", "HEAD"].includes(req.method))
    return res.writeHead(404).end()
  res
    .writeHead(200, {
      "Content-Type": file.type,
      "Cache-Control":
        file.type === "image/png" ? "public, max-age=86400" : "no-cache",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Content-Security-Policy":
        "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; object-src 'none'; base-uri 'none'",
    })
    .end(file.data)
})
const sockets = new WebSocketServer({
  server,
  maxPayload: 1024,
  perMessageDeflate: false,
  verifyClient: ({ origin, req }, done) => {
    if (!["/", "/ws"].includes(req.url)) return done(false, 404)
    if (!validOrigin(origin, req.headers.host)) return done(false, 403)
    if (sockets.clients.size >= 512) return done(false, 503)
    done(true)
  },
})
const lobby = createLobby(Number(process.env.GAME_TICK_MS) || 500)
sockets.on("connection", (ws) => {
  lobby.connect(ws)
  let alive = true
  const heartbeat = setInterval(() => {
    if (!alive) return ws.terminate()
    alive = false
    ws.ping()
  }, 15000)
  ws.on("pong", () => (alive = true))
  ws.on("message", (raw, binary) => {
    if (binary) return ws.close(1003, "Text messages only")
    lobby.message(ws, raw.toString())
  })
  ws.on("close", () => {
    clearInterval(heartbeat)
    lobby.disconnect(ws)
  })
  ws.on("error", () => ws.terminate())
})
server.listen(Number(process.env.PORT ?? 3000), "0.0.0.0", () =>
  console.log("Listening", server.address().port),
)
