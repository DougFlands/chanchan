import { describe, test, before, after } from "node:test"
import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { resolve } from "node:path"
import { WebSocket } from "ws"

describe("Node.js", () => {
  let proc, origin
  before(async () => {
    proc = spawn(process.execPath, ["server.js"], {
      env: { ...process.env, PORT: "0", GAME_TICK_MS: "20" },
      stdio: ["ignore", "pipe", "inherit"],
    })
    const [line] = await once(proc.stdout, "data")
    origin = "http://127.0.0.1:" + Number(String(line).split(" ")[1])
  })
  after(() => proc?.kill())
  lobbyTests(() => origin)
})

describe("Cloudflare Workers", () => {
  let worker
  before(async () => {
    // Keep local Workers tests independent of a developer's login and home directory.
    process.env.XDG_CONFIG_HOME = resolve(".wrangler/test-config")
    process.env.XDG_CACHE_HOME = resolve(".wrangler/test-cache")
    process.env.WRANGLER_WRITE_LOGS = "false"
    process.env.WRANGLER_SEND_METRICS = "false"
    const { unstable_dev } = await import("wrangler")
    worker = await unstable_dev("worker.js", {
      config: "wrangler.jsonc",
      ip: "127.0.0.1",
      port: 0,
      inspectorPort: 0,
      local: true,
      persist: false,
      logLevel: "error",
      vars: { GAME_TICK_MS: "20" },
      experimental: {
        disableExperimentalWarning: true,
        disableDevRegistry: true,
        watch: false,
        enableContainers: false,
      },
    })
  })
  after(() => worker?.stop())
  lobbyTests(() => "http://127.0.0.1:" + worker.port)
})

async function connect(t, origin) {
  const ws = new WebSocket(origin.replace(/^http/, "ws") + "/ws", { origin }),
    inbox = []
  t.after(() => ws.close())
  let wake
  const c = {
    ws,
    send: (op, fields) => ws.send(JSON.stringify({ op, ...fields })),
  }
  ws.on("message", (raw) => {
    const msg = JSON.parse(raw)
    if (msg.token) {
      c.token = msg.token
      return
    }
    inbox.push(msg)
    wake?.()
  })
  c.next = async (filter = () => true) => {
    const deadline = Date.now() + 6500
    for (;;) {
      if (!inbox.length)
        await new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(Error("Timed out waiting for " + filter)),
            deadline - Date.now(),
          )
          wake = () => {
            clearTimeout(timeout)
            wake = null
            resolve()
          }
        })
      const data = inbox.shift()
      if (typeof filter === "string" ? data.phase === filter : filter(data))
        return data
    }
  }
  await c.next("home")
  return c
}

function lobbyTests(getOrigin) {
  const client = (t) => connect(t, getOrigin())
  test("serves the game and health check, keeps server files private", async () => {
    const origin = getOrigin()
    const page = await fetch(origin + "/?room=123456")
    assert.equal(page.status, 200)
    assert.match(
      page.headers.get("content-security-policy"),
      /default-src 'self'/,
    )
    assert.match(await page.text(), /<title>星岛棋旅/)
    assert.equal(
      (await fetch(origin + "/academy.png", { method: "HEAD" })).status,
      200,
    )
    for (const file of ["realm.js", "scene.css"]) {
      const asset = await fetch(origin + "/" + file)
      assert.equal(asset.status, 200)
      assert.match(asset.headers.get("content-type"), /javascript|css/)
    }
    assert.equal(await (await fetch(origin + "/healthz")).text(), "ok")
    assert.equal((await fetch(origin + "/server.js")).status, 404)
  })
  test("rejects cross-origin WebSocket upgrades", async () => {
    const socket = new WebSocket(getOrigin().replace(/^http/, "ws") + "/ws", {
      origin: "https://outside.example",
    })
    const [error] = await once(socket, "error")
    assert.match(error.message, /403/)
  })
  test("private duels, shop, swaps, reserve, monster round, reconnection and surrender", async (t) => {
    const a = await client(t),
      b = await client(t)
    a.send("create")
    const { code } = await a.next("wait")
    assert.match(code, /^\d{6}$/)
    b.send("join", { code: "000000" })
    assert.ok((await b.next()).error)
    b.send("join", { code })
    await a.next((d) => d.players.length === 2)
    b.send("start")
    a.send("start")
    const [p, q] = await Promise.all([a.next("prep"), b.next("prep")])
    assert.equal(p.me, 0)
    assert.equal(q.me, 1)
    assert.equal(q.players.length, 2)
    assert.equal(p.preview.length, 2)
    assert.deepEqual(p.preview, q.preview)
    a.send("buy", { i: 0 })
    const u = await a.next((x) => x.board?.length)
    assert.ok(u.gold < 10)
    a.send("move", { i: u.board[0].pos, to: 21 })
    await a.next((x) => x.board?.[0]?.pos === 21)
    a.send("move", { i: 21, to: 4 })
    await a.next((x) => x.board?.[0]?.pos === 4)
    b.send("buy", { i: 0 })
    a.send("ready")
    b.send("ready")
    assert.equal((await b.next("battle")).opponent.seat, -1)
    const round2 = await a.next((d) => d.phase === "prep" && d.round === 2)
    assert.equal(round2.choices.length, 3)
    b.ws.close()
    await a.next((d) => d.players[1].offline)
    const c = await client(t)
    c.send("resume", { token: b.token })
    const resumed = await c.next("prep")
    assert.equal(resumed.board.length, 1)
    assert.equal(resumed.me, 1)
    for (const x of [a, c]) {
      x.send("boon", { i: 0 })
      x.send("ready")
    }
    const battles = await Promise.all([a.next("portal"), c.next("portal")])
    assert.deepEqual(battles[0].fight.fighters, battles[1].fight.fighters)
    const y = await a.next((d) => d.phase === "battle" && d.fight.events.length)
    assert.ok(y.fight.fighters.some((u) => u.hp < u.max || u.shield))
    const z = await c.next(
      (d) => d.phase === "battle" && d.fight.tick === y.fight.tick,
    )
    assert.deepEqual(z.fight.events, y.fight.events)
    for (const event of y.fight.events) {
      assert.ok(y.fight.fighters.some((u) => u.key === event.source))
      assert.ok(y.fight.fighters.some((u) => u.key === event.target))
    }
    c.send("leave")
    const end = await a.next("end")
    assert.deepEqual(
      end.players.map((x) => x.rank),
      [1, 2],
    )
  })
  test("eight independent clients match, fight four duels, synchronize and spectate", async (t) => {
    const all = await Promise.all(Array.from({ length: 8 }, () => client(t)))
    all.forEach((c, i) => c.send("queue", { name: "Player " + i, pet: i }))
    const preps = await Promise.all(all.map((c) => c.next("prep")))
    assert.equal(new Set(preps.map((p) => p.code)).size, 1)
    assert.ok(preps[0].players.every((p) => !p.bot))
    for (const c of all) {
      c.send("buy", { i: 0 })
      c.send("buy", { i: 1 })
      c.send("ready")
    }
    const second = await Promise.all(
      all.map((c) => c.next((d) => d.phase === "prep" && d.round === 2)),
    )
    assert.equal(second[0].players.length, 8)
    for (const c of all) {
      c.send("boon", { i: 1 })
      c.send("ready")
    }
    const fights = await Promise.all(
      all.map((c) => c.next((d) => d.phase === "battle" && d.round === 2)),
    )
    assert.equal(new Set(fights.map((f) => f.opponent.seat)).size, 8)
    for (const f of fights) {
      const rival = fights.find((x) => x.me === f.opponent.seat)
      assert.equal(rival.opponent.seat, f.me)
      assert.deepEqual(rival.fight.fighters, f.fight.fighters)
    }
    const results = await Promise.all(
      all.map((c) => c.next((d) => d.phase === "result" && d.round === 2)),
    )
    for (const f of results) assert.deepEqual(f.players, results[0].players)
    all.slice(0, 7).forEach((c) => c.send("leave"))
    const end = await all[7].next("end")
    assert.equal(end.players[end.me].rank, 1)
    assert.equal(new Set(end.players.map((p) => p.rank)).size, 8)
  })
  test("custom room migrates host and fills remaining slots only on request", async (t) => {
    const a = await client(t),
      b = await client(t)
    a.send("create")
    const { code } = await a.next("wait")
    b.send("join", { code })
    await b.next("wait")
    a.send("leave")
    assert.equal((await b.next((d) => d.players.length === 1)).me, 0)
    b.send("start", { fill: true })
    const match = await b.next("prep")
    assert.equal(match.players.filter((p) => p.bot).length, 7)
  })
}
