import { test } from "node:test"
import assert from "node:assert/strict"
import {
  room,
  player,
  initialPool,
  buy,
  start,
  tick,
  act,
  portal,
} from "../game.js"
import { battle, step } from "../combat.js"
import { units, synergies, recipe } from "../public/units.js"

const token = (id, pos = 3) => ({ id, pos, star: 1, gear: [] })
test("60 distinct recruits, every skill can be cast, mirrored placement and proper stats", () => {
  assert.equal(new Set(units.map((x) => x.name)).size, 60)
  assert.equal(new Set(units.map((x) => x.skill)).size, 60)
  for (const u of units) {
    const a = player("a"),
      b = player("b")
    a.board = [token(u.id)]
    b.board = [token(19)]
    const f = battle(a, b)
    assert.equal(f.fighters[0].pos + f.fighters[1].pos, 41)
    f.fighters[0].mana = u.mana
    step(f)
    assert.ok(f.events.some((x) => x.cast && x.amount > 0))
    assert.ok(f.fighters.every((x) => Number.isFinite(x.hp)))
  }
})
test("pool conservation during full matches including ghost rounds, draft and knockout", () => {
  let ghost = false,
    draft = false
  for (let j = 0; j < 8; j++) {
    const r = room("test")
    start(r)
    for (let i = 0; i < 4000 && r.phase !== "end"; i++) {
      tick(r)
      if (r.phase === "portal" && r.ticks === 4) {
        if (r.fights.some((x) => x.ghost)) ghost = true
        const counts = [...r.pool]
        for (const p of r.players) {
          assert.ok(p.board.filter((u) => u.pos < 21).length <= p.level)
          assert.equal(new Set(p.board.map((u) => u.pos)).size, p.board.length)
          for (const x of p.board) counts[x.id] += 3 ** (x.star - 1)
          for (const id of p.shop) if (id !== null) counts[id]++
          if (r.round === 4 && p.board.some((x) => x.gear.some((v) => v >= 4)))
            draft = true
        }
        assert.deepEqual(counts, initialPool)
      }
    }
    assert.equal(r.phase, "end")
    assert.equal(new Set(r.players.map((p) => p.rank)).size, 8)
  }
  if (!ghost) {
    const r = room("odd")
    start(r, 3)
    r.pve = false
    portal(r)
    ghost = r.fights.some((f) => f.ghost)
  }
  assert.ok(ghost && draft)
})
test("three-star merge, item crafting, sale, leveling, locking, unique trait count", () => {
  const p = player("a"),
    r = room("merge", "prep")
  p.gold = 50
  for (let i = 0; i < 9; i++) {
    p.shop = [0]
    buy(r, p, 0)
  }
  assert.equal(p.board.length, 1)
  assert.equal(p.board[0].star, 3)
  const u = p.board[0]
  p.bag = [0, 1]
  for (let i = 0; i < 2; i++) act(r, p, { op: "equip", i: 0, to: u.pos })
  assert.deepEqual(u.gear, [recipe(0, 1)])
  assert.equal(synergies([u, token(0, 1)])[0].n, 1)
  act(r, p, { op: "sell", i: u.pos })
  assert.equal(p.bag[0], 5)
  assert.equal(p.gold, 50)
  act(r, p, { op: "lock" })
  assert.equal(p.locked, true)
  act(r, p, { op: "xp" })
  act(r, p, { op: "xp" })
  assert.equal(p.level, 4)
})
test("ballot changes round income and draft respects order and grants exactly one item", () => {
  const r = room("vote")
  const a = player("A"),
    b = player("B")
  r.players.push(a, b)
  start(r, 2)
  for (const p of r.players) {
    act(r, p, { op: "vote", i: 0 })
    p.board.push(token(0))
    p.ready = true
  }
  tick(r)
  assert.equal(r.edict, 0)
  for (let i = 0; i < 500 && r.round < 2; i++) tick(r)
  assert.ok(a.income >= 8)
  for (let i = 0; i < 1000 && r.round < 4; i++) tick(r)
  assert.equal(r.phase, "draft")
  const first = r.players[r.order[0]],
    last = r.players[r.order[1]]
  const n = last.bag.length
  assert.ok(act(r, last, { op: "draft", i: 0 }))
  assert.equal(last.bag.length, n)
  const item = r.draft[0]
  act(r, first, { op: "draft", i: 0 })
  assert.equal(first.bag.at(-1), item)
  for (let i = 0; i < 10; i++) tick(r)
  assert.equal(last.bag.length, n + 1)
  assert.equal(r.phase, "prep")
})
