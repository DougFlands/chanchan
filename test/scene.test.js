import test from "node:test"
import assert from "node:assert/strict"
import { character, pose, look } from "../scene/cast.js"
import { glyphShape } from "../scene/magic.js"
import { battle, step } from "../combat.js"
import { units, pets, patterns, thirdHit } from "../public/units.js"

const team = (...board) => ({ board, boons: [] })
const piece = (id, pos, star = 1) => ({ id, pos, star, gear: [] })

function sample(unit, star, cast, attacks = 0) {
  const match = battle(
    team(piece(unit.id, 3, star)),
    team(...[3, 2, 4, 9].map((pos) => piece(14, pos))),
  )
  const [attacker, ...foes] = match.fighters
  attacker.attacks = attacks
  attacker.hp = Math.floor(attacker.max / 2)
  attacker.mana = cast ? unit.mana : 0
  for (const target of foes) {
    target.stun = 1
    target.hp = target.max = 20000
  }
  step(match, () => 0.99)
  const damage = match.events.filter((e) => e.amount)
  assert.ok(damage.length, unit.name)
  for (const event of damage) {
    assert.equal(event.source, attacker.key)
    assert.equal(event.cast, cast)
    assert.ok(foes.some((f) => event.target === f.key && event.to === f.pos))
  }
  assert.equal(
    attacker.damage,
    damage.reduce((sum, e) => sum + e.amount, 0),
  )
  return { attacker, damage, foes }
}

test("every recruit has unique combat and visual signatures and can perform all basic triggers", () => {
  for (const signature of [
    (u) => u.attack,
    (u) => u.motion + "-" + u.glyph,
    (u) => u.clan + "-" + u.pattern,
  ])
    assert.equal(new Set(units.map(signature)).size, 60)
  for (const u of units) {
    assert.ok(patterns[u.pattern] && thirdHit[u.clan])
    for (let i = 0; i < 4; i++) {
      const { attacker } = sample(u, 1, false, i)
      assert.equal(attacker.attacks, i + 1)
    }
  }
})

test("all 60 three-star skills apply the correct tier bonus to actual combat", () => {
  for (const u of units) {
    const before = sample(u, 2, true)
    assert.ok(before.damage.every((e) => !e.ascended))
    const { attacker, damage, foes } = sample(u, 3, true)
    const extra = damage.filter((e) => e.ascended)
    assert.equal(extra.length, [0, 1, 0, 1, 3, 4][u.cost], u.name)
    if (u.cost === 2) {
      const base = damage.find((e) => !e.ascended).amount
      const ordinaryShield =
        u.effect === "wave" ? Math.round(base * 0.35) : u.effect === "ward" ? base : 0
      assert.equal(attacker.shield, ordinaryShield + Math.round(attacker.max * 0.09), u.name)
    }
    if (u.cost === 3) assert.notEqual(extra[0].target, foes[0].key)
    if (u.cost === 5) assert.equal(new Set(extra.map((e) => e.target)).size, foes.length)
    for (const e of extra) {
      const target = foes.find((x) => x.key === e.target)
      const multiplier = target.marked ? 1.15 : 1
      assert.equal(
        e.amount,
        Math.round(attacker.atk * [0, 0.65, 0, 1.25, 0.9, 1.65][u.cost] * multiplier),
        u.name,
      )
    }
  }
})

function verifyGeometry(geo) {
  geo.computeBoundingBox()
  assert.ok(geo.attributes.position.count > 0)
  assert.ok(
    geo.boundingBox.min.toArray().concat(geo.boundingBox.max.toArray()).every(Number.isFinite),
  )
}

test("all heroes and companions have valid animated mesh geometry including every three-star form and attack motif", () => {
  assert.equal(pets.length, 8)
  for (let id = 0; id < units.length + pets.length; id++) {
    const u = units[id]
    if (u) verifyGeometry(glyphShape(u.glyph, look(id).color))
    for (const star of u ? [1, 2, 3] : [1]) {
      const model = character(id, star)
      if (star > 1) assert.ok(model.halo)
      assert.ok(model.body && model.head)
      pose(model, 2, 0.7, { cast: true, progress: 0.57 }, 0.4)
      model.root.updateMatrixWorld(true)
      let meshes = 0
      model.root.traverse((o) => {
        assert.ok(o.matrixWorld.elements.every(Number.isFinite))
        if (o.isMesh) {
          verifyGeometry(o.geometry)
          meshes++
        }
      })
      assert.ok(meshes >= 2)
    }
  }
})

test("the offline adapter plays through the same lobby without opening a network connection", async (t) => {
  const { createPracticeSocket } = await import("../practice.js")
  const packets = []
  const socket = createPracticeSocket((d) => packets.push(d))
  const send = async (msg) => {
    socket.send(JSON.stringify(msg))
    await Promise.resolve()
  }
  t.after(() => send({ op: "leave" }))
  await send({ op: "bot", name: "离线学员" })
  assert.equal(packets[0].phase, "home")
  const prep = packets.at(-1)
  assert.equal(prep.phase, "prep")
  assert.equal(prep.players.filter((p) => p.bot).length, 7)
  await send({ op: "buy", i: 0 })
  assert.equal(packets.at(-1).board[0].id, prep.shop[0])
})
