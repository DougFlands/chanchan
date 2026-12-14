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
    const hit = (target, value) => hits.push({ u, target, value, cast })
    if (!cast) {
      u.mana = Math.min(base.mana, u.mana + 25)
      hit(v, u.atk * (rng() * 100 < u.mod.crit ? 1.65 : 1))
      continue
    }
    u.mana = 0
    const allies = alive.filter((x) => x.side === u.side)
    const value = Math.round(
      ((u.atk * base.power) / 100) * (1 + u.mod.power / 100),
    )
    switch (base.effect) {
      case "heal": {
        const ally = allies.sort((x, y) => x.hp / x.max - y.hp / y.max)[0]
        const healed = Math.min(ally.max - ally.hp, value)
        ally.hp += healed
        u.healing += healed
        f.events.push({ from: u.pos, to: ally.pos, heal: healed, cast: true })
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
        hit(v, value * 3)
        break
      default:
        hit(v, value)
    }
  }
  // Resolve life steal together so mutual knockouts do not depend on iteration order.
  const changes = new Map(alive.map((u) => [u, 0]))
  for (const { u, target: v, value, cast } of hits) {
    const effect = cast ? units[u.id].effect : null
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
          ((amount - shield) * (u.mod.drain + (effect === "siphon" ? 65 : 0))) /
            100,
        ),
    )
    u.damage += amount
    v.tanked += amount
    if (effect === "freeze") v.stun = 2
    if (effect === "mark") v.marked = true
    f.events.push({ from: u.pos, to: v.pos, cast, amount })
  }
  for (const [u, n] of changes) u.hp = Math.min(u.max, Math.max(0, u.hp + n))
  const scores = [0, 1].map((i) =>
    alive.reduce((sum, u) => sum + (u.side === i ? u.hp : 0), 0),
  )
  if (!scores[0] || !scores[1] || f.tick >= battleTicks)
    f.winner = scores[0] === scores[1] ? -1 : Number(scores[1] > scores[0])
}
