import { units, benefits, items, synergies, boons } from "./public/units.js"

export const battleTicks = 44
function distance(a, b) {
  const r = Math.floor(a / 7),
    s = Math.floor(b / 7)
  const q = (a % 7) - Math.floor(r / 2) - ((b % 7) - Math.floor(s / 2))
  return Math.max(Math.abs(q), Math.abs(r - s), Math.abs(q + r - s))
}
const cells = Array.from({ length: 42 }, (_, i) => i)
const adjacent = cells.map((i) => cells.filter((j) => distance(i, j) === 1))
// Breadth first search around occupied hexes, stopping at the first attack hex.
function advance(u, enemy, alive) {
  const seen = new Set(alive.map((x) => x.pos))
  const todo = [{ pos: u.pos }]
  for (const { pos, first } of todo) {
    if (distance(pos, enemy.pos) <= u.range) return first
    const neighbors = adjacent[pos]
      .filter((x) => !seen.has(x))
      .sort((a, b) => distance(a, enemy.pos) - distance(b, enemy.pos))
    for (const next of neighbors) {
      seen.add(next)
      todo.push({ pos: next, first: first ?? next })
    }
  }
  return u.pos
}
function team(p, side) {
  const traits = synergies(p.board)
  return p.board
    .filter((x) => x.pos < 21)
    .map((u, i) => {
      const base = units[u.id],
        mod = {
          atk: 0,
          hp: 0,
          mana: 0,
          guard: 0,
          drain: 0,
          crit: 10,
          power: 0,
          regen: 0,
          armor: 0,
          aura: 0,
          inspire: 0,
        }
      function add(obj) {
        for (const [k, v] of Object.entries(obj)) if (k in mod) mod[k] += v
      }
      for (const { id, level } of traits) {
        const [k, n] = benefits[id]
        if (
          k === "aura" ||
          k === "inspire" ||
          id === base.clan ||
          id === 10 + base.role
        )
          add({ [k]: n * level })
      }
      for (const id of u.gear) add(items[id][3])
      for (const id of p.boons) add(boons[id][2])
      const scale = [0, 1, 1.75, 3.15][u.star] * (p.scale ?? 1)
      const max = Math.round(base.hp * scale * (1 + (mod.hp + mod.aura) / 100))
      return {
        ...u,
        key: side * 10 + i,
        side,
        pos: side ? 20 - u.pos : 21 + u.pos,
        hp: max,
        max,
        atk: Math.round(base.atk * scale * (1 + (mod.atk + mod.inspire) / 100)),
        mana: Math.min(base.mana, mod.mana),
        shield: Math.round((max * mod.armor) / 100),
        range: base.range,
        stun: 0,
        marked: false,
        attacks: 0,
        damage: 0,
        healing: 0,
        tanked: 0,
        mod,
      }
    })
}
export function battle(a, b) {
  return {
    fighters: [...team(a, 0), ...team(b, 1)],
    events: [],
    tick: 0,
    winner: null,
  }
}
function restore(f, u, ally, amount, cast) {
  const heal = Math.min(ally.max - ally.hp, Math.round(amount))
  ally.hp += heal
  u.healing += heal
  if (heal || cast)
    f.events.push({
      from: u.pos,
      to: ally.pos,
      source: u.key,
      target: ally.key,
      heal,
      cast,
    })
}
function basic(f, u, v, foes, allies, hit, rng) {
  const pattern = units[u.id].pattern
  const crit = rng() * 100 < u.mod.crit
  const power = u.atk * (crit ? 1.65 : 1)
  const strike = (target, n = 1, order = 0) =>
    hit(target, power * n, { crit, order })
  u.attacks++
  switch (pattern) {
    case "splash":
      strike(v, 0.85)
      for (const x of foes
        .filter((x) => distance(v.pos, x.pos) === 1)
        .slice(0, 2))
        strike(x, 0.3, 1)
      break
    case "shell":
      u.shield += Math.round(u.atk * 0.2)
      strike(v, 0.9)
      break
    case "sweep": {
      strike(v, 0.85)
      const next = foes.find((x) => x !== v && distance(u.pos, x.pos) === 1)
      if (next) strike(next, 0.45, 1)
      break
    }
    case "twin":
    case "scatter":
      for (let i = 0; i < (pattern === "twin" ? 2 : 3); i++)
        strike(v, pattern === "twin" ? 0.53 : 0.36, i)
      break
    case "spark":
      strike(v)
      if (u.attacks % 3 === 0) strike(v, 0.48, 1)
      break
    case "drain":
      strike(v, 0.95)
      break
    case "balm":
      restore(
        f,
        u,
        allies.sort((a, b) => a.hp / a.max - b.hp / b.max)[0],
        u.atk * 0.28,
        false,
      )
      strike(v, 0.85)
      break
    case "crush":
      strike(v, u.attacks % 3 === 0 ? 1.5 : 0.88)
      break
    case "seek":
      strike(
        foes
          .filter((x) => distance(u.pos, x.pos) <= u.range)
          .sort((a, b) => a.hp - b.hp)[0],
      )
      break
    case "fork":
      strike(v, 0.84)
      if (foes[1]) strike(foes[1], 0.38, 1)
      break
    case "focus":
      strike(v, 0.9)
      break
    case "hunt":
      strike(v, v.hp < v.max / 2 ? 1.28 : 1)
      break
    case "thrust": {
      strike(v)
      // Compare directions in doubled hex coordinates. An oblique shot
      // continues through the adjacent hex most closely aligned with its path.
      const x = (p) => (p % 7) * 2 + (Math.floor(p / 7) % 2)
      const y = (p) => Math.floor(p / 7)
      const dot = (p) =>
        (x(v.pos) - x(u.pos)) * (x(p) - x(v.pos)) +
        3 * (y(v.pos) - y(u.pos)) * (y(p) - y(v.pos))
      const best = Math.max(...adjacent[v.pos].map(dot))
      const rear = foes.find(
        (a) => distance(a.pos, v.pos) === 1 && dot(a.pos) === best && best > 0,
      )
      if (rear) strike(rear, 0.5, 1)
      break
    }
    case "tide":
      if (u.attacks % 3 === 0)
        for (const a of allies) a.shield += Math.round(0.12 * u.atk)
      strike(v, 0.92)
      break
    case "pulse":
      strike(v)
      if (u.attacks % 4 === 0) for (const a of foes.slice(1)) strike(a, 0.18, 1)
      break
    default:
      throw Error("Unknown attack pattern: " + pattern)
  }
  if (u.attacks % 3 !== 0) return
  const weakest = allies.reduce((a, b) =>
    a.hp / a.max <= b.hp / b.max ? a : b,
  )
  const mana = (a, n) => {
    a.mana = Math.min(units[a.id].mana, a.mana + n)
  }
  switch (units[u.id].clan) {
    case 0:
      strike(v, 0.36, 3)
      break
    case 1:
      restore(f, u, u, u.max * 0.03, false)
      break
    case 2:
      mana(u, 14)
      break
    case 3:
      u.shield += Math.round(u.atk * 0.45)
      break
    case 4:
      strike(foes.at(-1), 0.32, 3)
      break
    case 5:
      restore(f, u, weakest, u.atk * 0.4, false)
      break
    case 6:
      for (const a of allies) mana(a, 3)
      break
    case 7:
      weakest.shield += Math.round(u.atk * 0.5)
      break
    case 8:
      strike(
        foes.reduce((a, b) => (a.hp <= b.hp ? a : b)),
        0.3,
        3,
      )
      break
    case 9:
      for (const a of allies) a.shield += Math.round(u.atk * 0.09)
      break
  }
}

// Three-star spell bonuses scale by shop cost. Bonus hits never repeat control effects.
function ascend(u, v, foes, hit) {
  const extra = (target, n) =>
    hit(target, n * u.atk, { ascended: true, order: 2 })
  switch (units[u.id].cost) {
    case 1:
      extra(v, 0.65)
      break
    case 2:
      u.shield += Math.round(0.09 * u.max)
      break
    case 3:
      extra(foes.find((x) => x !== v) ?? v, 1.25)
      break
    case 4:
      for (const target of foes.slice(0, 3)) extra(target, 0.9)
      break
    case 5:
      for (const target of foes) extra(target, 1.65)
      break
  }
}

export function step(f, rng = Math.random) {
  if (f.winner !== null) return
  f.tick++
  f.events = []
  const alive = f.fighters.filter((x) => x.hp > 0)
  const hits = []
  // Both sides commit actions before damage resolves. Alternate movement priority.
  for (const u of f.tick % 2 ? alive : [...alive].reverse()) {
    const base = units[u.id]
    if (f.tick % 2 === 0)
      u.hp = Math.min(u.max, u.hp + Math.round((u.max * u.mod.regen) / 100))
    if (u.stun) {
      u.stun--
      continue
    }
    const foes = alive
      .filter((v) => v.side !== u.side)
      .sort((a, b) => distance(u.pos, a.pos) - distance(u.pos, b.pos))
    const v = foes[0]
    if (!v) continue
    if (distance(u.pos, v.pos) > u.range) {
      u.pos = advance(u, v, alive)
      continue
    }
    const cast = u.mana >= base.mana
    const hit = (target, value, meta = {}) =>
      hits.push({ u, target, value, cast, ...meta })
    const allies = alive.filter((x) => x.side === u.side)
    if (!cast) {
      u.mana = Math.min(
        base.mana,
        u.mana + (base.pattern === "focus" ? 31 : 25),
      )
      basic(f, u, v, foes, allies, hit, rng)
      continue
    }
    u.mana = 0
    const value = Math.round(
      ((u.atk * base.power) / 100) * (1 + u.mod.power / 100),
    )
    switch (base.effect) {
      case "heal": {
        const ally = allies.sort((x, y) => x.hp / x.max - y.hp / y.max)[0]
        restore(f, u, ally, value, true)
        hit(v, value / 2)
        break
      }
      case "arc":
        for (const x of foes.slice(0, 3)) hit(x, value)
        break
      case "nova":
        for (const x of foes) if (distance(v.pos, x.pos) <= 1) hit(x, value)
        break
      case "cleave":
        for (const x of foes) if (distance(u.pos, x.pos) <= 2) hit(x, value)
        break
      case "echo":
        for (const x of foes) hit(x, value)
        break
      case "bolt":
        hit(foes.sort((x, y) => x.hp - y.hp)[0], value)
        break
      case "ward":
        u.shield += value
        hit(v, value)
        break
      case "wave":
        for (const x of allies) x.shield += Math.round(value * 0.35)
        hit(v, value)
        break
      case "volley":
        for (let order = 0; order < 3; order++) hit(v, value, { order })
        break
      default:
        hit(v, value)
    }
    if (u.star === 3) ascend(u, v, foes, hit)
  }
  // Resolve life steal together so mutual knockouts do not depend on iteration order.
  const changes = new Map(alive.map((u) => [u, 0]))
  for (const {
    u,
    target: v,
    value,
    cast,
    order = 0,
    crit = false,
    ascended = false,
  } of hits) {
    const effect = cast && !ascended ? units[u.id].effect : null
    const amount = Math.max(
      1,
      Math.round(
        value * (1 - Math.min(65, v.mod.guard) / 100) * (v.marked ? 1.15 : 1),
      ),
    )
    const shield = Math.min(v.shield, amount)
    v.shield -= shield
    changes.set(v, changes.get(v) - (amount - shield))
    changes.set(
      u,
      changes.get(u) +
        Math.round(
          ((amount - shield) *
            (u.mod.drain +
              (effect === "siphon"
                ? 65
                : !cast && units[u.id].pattern === "drain"
                  ? 16
                  : 0))) /
            100,
        ),
    )
    u.damage += amount
    v.tanked += amount
    if (effect === "freeze") v.stun = 2
    if (effect === "mark") v.marked = true
    f.events.push({
      from: u.pos,
      to: v.pos,
      source: u.key,
      target: v.key,
      cast,
      amount,
      crit,
      order,
      ascended,
      absorbed: shield,
    })
  }
  for (const [u, n] of changes) u.hp = Math.min(u.max, Math.max(0, u.hp + n))
  const scores = [0, 1].map((i) =>
    alive.reduce((sum, u) => sum + (u.side === i ? u.hp : 0), 0),
  )
  if (!scores[0] || !scores[1] || f.tick >= battleTicks)
    f.winner = scores[0] === scores[1] ? -1 : Number(scores[1] > scores[0])
}
