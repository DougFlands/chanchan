import { createServer } from "node:http"
import { readFileSync } from "node:fs"
import { randomInt, randomUUID } from "node:crypto"
import { WebSocketServer } from "ws"
import { room, player, start, tick, surrender, act } from "./game.js"
import { pets, styles } from "./public/units.js"

const files = new Map()
for (const path of [
  "index.html",
  "style.css",
  "client.js",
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
  verifyClient: ({ origin, req }) => {
    if (sockets.clients.size >= 512 || req.url !== "/") return false
    if (!origin) return true
    try {
      return new URL(origin).host === req.headers.host
    } catch {
      return false
    }
  },
})
const rooms = new Map(),
  sessions = new Map()
const waiting = (r) => ["wait", "queue"].includes(r.phase)
const phaseSeconds = (r) => Math.ceil(r.ticks / 2)
function send(ws, value) {
  if (ws?.readyState !== 1) return
  if (ws.bufferedAmount > 1_000_000) return ws.terminate()
  ws.send(JSON.stringify(value))
}
function view(r, p) {
  const me = r.players.indexOf(p)
  const players = r.players.map((x) => ({
    name: x.name,
    hp: x.hp,
    rank: x.rank,
    level: x.level,
    bot: x.bot,
    pet: x.pet,
    fx: x.fx,
    ready: x.ready,
    offline: x.offline,
    emote: x.emoteUntil > Date.now() ? x.emote : null,
    outcome: x.outcome,
  }))
  const head = {
    players,
    edict: r.edict,
    vote: p.vote,
    phase: r.phase,
    code: r.code,
    me,
    round: r.round,
    seconds: phaseSeconds(r),
  }
  if (waiting(r)) return head
  const watch =
    p.rank && r.phase !== "end" && !r.players[p.watch]?.rank ? p.watch : me
  const who = r.players[watch]
  const f = r.fights.find(
    (x) => x.seats[0] === watch || (!x.ghost && x.seats[1] === watch),
  )
  const side = f?.seats[0] === watch ? 0 : 1
  const opp = f?.seats[1 - side]
  const scout =
    r.phase === "prep" && !p.rank && p.watch !== me && !r.players[p.watch]?.rank
      ? r.players[p.watch]
      : null
  return {
    ...head,
    pve: r.pve,
    watch,
    board: who.board,
    bag: who.bag,
    boons: who.boons,
    exp: who.exp,
    gold: who.gold,
    streak: who.streak,
    income: who.income,
    shop: p.rank ? [] : p.shop,
    locked: p.locked,
    free: p.free,
    choices: p.choices,
    draft: r.draft,
    order: r.order,
    scout: scout
      ? { name: scout.name, board: scout.board.filter((u) => u.pos < 21) }
      : null,
    opponent: f
      ? {
          name: opp === -1 ? f.opponent : r.players[opp].name,
          seat: opp,
          ghost: f.ghost,
        }
      : null,
    fight: f
      ? {
          side,
          winner: f.winner,
          tick: f.tick,
          events: f.events,
          fighters: f.fighters.map(({ mod, ...u }) => u),
        }
      : null,
  }
}
function broadcast(r) {
  for (const p of r.players) if (p.ws) send(p.ws, view(r, p))
}
function bind(ws, p, r) {
  ws.player = p
  p.ws = ws
  p.offline = false
  p.room = r
  p.token = randomUUID()
  sessions.set(p.token, p)
  send(ws, { token: p.token })
}
function unlink(p) {
  sessions.delete(p.token)
  if (p.ws) p.ws.player = null
  p.ws = null
  p.offline = true
}
function destroy(r) {
  rooms.delete(r.code)
  for (const p of r.players) {
    if (p.ws) send(p.ws, { phase: "home" })
    unlink(p)
  }
}
function leave(p, disconnected = false) {
  const r = p.room
  if (disconnected && !waiting(r) && r.phase !== "end") {
    p.offline = true
    p.ws = null
    p.expiry = Date.now() + 60000
  } else {
    unlink(p)
    if (waiting(r)) r.players.splice(r.players.indexOf(p), 1)
    else if (!p.rank) surrender(r, p)
  }
  if (!r.players.some((x) => x.ws || sessions.has(x.token))) destroy(r)
  else broadcast(r)
}
function index(i, size) {
  return Number.isInteger(i) && i >= 0 && i < size ? i : 0
}
function open(ws, { op, code, name, pet, fx, token }) {
  if (op === "resume") {
    const p = sessions.get(token)
    if (!p || p.ws || Date.now() > p.expiry)
      return send(ws, {
        phase: "home",
        notice: "上次对局已结束或仍在其他窗口打开",
      })
    sessions.delete(token)
    bind(ws, p, p.room)
    broadcast(p.room)
    return
  }
  if (!["create", "join", "queue", "bot"].includes(op)) return
  let r
  if (op === "join") {
    r = rooms.get(code)
    if (r?.phase !== "wait" || r.players.length >= 8)
      return send(ws, { error: "房间不存在、已满或已开局" })
  } else if (op === "queue")
    r = [...rooms.values()].find(
      (x) => x.phase === "queue" && x.players.length < 8,
    )
  if (!r) {
    if (rooms.size >= 128) return send(ws, { error: "房间已满，请稍后再试" })
    do {
      code = String(randomInt(100000, 1000000))
    } while (rooms.has(code))
    r = room(code, op === "queue" ? "queue" : "wait")
    r.created = Date.now()
    rooms.set(code, r)
  }
  const nick =
    typeof name === "string"
      ? name
          .replace(/[\p{Cc}\p{Cf}]/gu, "")
          .trim()
          .slice(0, 12)
      : ""
  const p = player(
    nick || "见习生",
    index(pet, pets.length),
    index(fx, styles.length),
  )
  bind(ws, p, r)
  r.players.push(p)
  if (op === "bot" || (op === "queue" && r.players.length === 8)) start(r)
  broadcast(r)
}
function action(ws, msg) {
  const p = ws.player
  if (
    typeof msg.op !== "string" ||
    (msg.i !== undefined && msg.i !== null && !Number.isInteger(msg.i)) ||
    (msg.to !== undefined && !Number.isInteger(msg.to))
  )
    return
  if (!p) return open(ws, msg)
  const { op, i } = msg,
    r = p.room
  if (op === "leave") {
    leave(p)
    return send(ws, { phase: "home" })
  }
  if (r.phase === "wait" && r.players[0] === p && op === "start") {
    if (!msg.fill && r.players.length < 2)
      return send(ws, { error: "至少需要两位玩家，也可以用电脑补齐" })
    start(r, msg.fill ? 8 : r.players.length)
    return broadcast(r)
  }
  if (waiting(r) || r.phase === "end") return
  if (
    op === "watch" &&
    Number.isInteger(i) &&
    r.players[i] &&
    !r.players[i].rank &&
    (p.rank || r.phase === "prep")
  ) {
    p.watch = i
    return send(ws, view(r, p))
  }
  if (
    op === "emote" &&
    Number.isInteger(i) &&
    i >= 0 &&
    i < 4 &&
    !(p.emoteUntil > Date.now())
  ) {
    p.emote = i
    p.emoteUntil = Date.now() + 2800
    return broadcast(r)
  }
  const error = act(r, p, msg)
  if (error) return send(ws, { error })
  if (op === "ready" || op === "draft") broadcast(r)
  else send(ws, view(r, p))
}
const interval = Number(process.env.GAME_TICK_MS) || 500
setInterval(() => {
  const now = Date.now()
  for (const r of rooms.values()) {
    for (const p of r.players)
      if (p.offline && p.token && sessions.has(p.token) && now >= p.expiry)
        leave(p)
    if (!rooms.has(r.code)) continue
    if (r.phase === "wait") {
      if (now - r.created > 30 * 60 * 1000) destroy(r)
      continue
    }
    if (r.phase === "end") {
      r.endedAt ??= now
      if (now - r.endedAt > 10 * 60 * 1000) destroy(r)
      continue
    }
    const previous = r.phase
    tick(r)
    if (previous !== r.phase) {
      for (const p of r.players) if (!p.rank) p.watch = p.seat
    }
    if (previous !== r.phase || r.phase === "battle" || r.ticks % 2 === 0)
      broadcast(r)
  }
}, interval)
sockets.on("connection", (ws) => {
  send(ws, { phase: "home" })
  let count = 0,
    alive = true
  const heartbeat = setInterval(() => {
    if (!alive) return ws.terminate()
    alive = false
    ws.ping()
  }, 15000)
  ws.on("pong", () => (alive = true))
  const limit = setInterval(() => (count = 0), 1000)
  ws.on("message", (raw) => {
    if (++count > 24) return
    let msg
    try {
      msg = JSON.parse(raw)
    } catch {
      return
    }
    if (msg && typeof msg === "object" && !Array.isArray(msg)) action(ws, msg)
  })
  ws.on("close", () => {
    clearInterval(heartbeat)
    clearInterval(limit)
    if (ws.player) leave(ws.player, true)
  })
  ws.on("error", () => ws.terminate())
})
server.listen(Number(process.env.PORT ?? 3000), "0.0.0.0", () =>
  console.log("Listening", server.address().port),
)
