import { battle, step, battleTicks } from "./combat.js"
import { units, boons, odds, xp, sellValue, recipe } from "./public/units.js"

const rand = (n) => Math.floor(Math.random() * n)
const pick = (arr) => arr[rand(arr.length)]
function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = rand(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
const ids = units.map((u) => u.id)
const groups = odds[0].map((_, i) =>
  ids.filter((id) => units[id].cost === i + 1),
)
export const initialPool = units.map((u) => [26, 21, 17, 12, 10][u.cost - 1])
const active = (p) => p.rank === 0
const playing = (r) => r.players.filter(active)
const onBoard = (p) => p.board.filter((u) => u.pos < 21)
const byPos = (p, i) => p.board.find((u) => u.pos === i)
const valid = (i, max) => Number.isInteger(i) && i >= 0 && i < max
export const botNames = [
  "流萤班长",
  "晚钟同学",
  "星河学姐",
  "小橡果",
  "白塔来客",
  "雾港学长",
  "浅眠社长",
  "云上来信",
]
export function player(name, pet = 0, fx = 0, bot = false) {
  return {
    name,
    pet,
    fx,
    bot,
    hp: 40,
    rank: 0,
    board: [],
    shop: [],
    gold: 4,
    level: 3,
    exp: 0,
    streak: 0,
    bag: [rand(4)],
    boons: [],
    choices: [],
    ready: false,
    locked: false,
    free: false,
    history: [],
    outcome: null,
    vote: bot ? rand(3) : null,
  }
}
export function room(code, phase = "wait") {
  return {
    code,
    phase,
    players: [],
    pool: [...initialPool],
    round: 0,
    ticks: phase === "queue" ? 70 : 0,
    fights: [],
    order: [],
    draft: [],
    edict: null,
  }
}
function recycle(r, p) {
  for (const id of p.shop) if (id !== null) r.pool[id]++
  p.shop = []
}
function roll(r, p) {
  recycle(r, p)
  const weights = odds[p.level - 1]
  for (let i = 0; i < 5; i++) {
    const eligible = groups.map((g, j) =>
      g.some((id) => r.pool[id] > 0) ? weights[j] : 0,
    )
    let n = rand(eligible.reduce((a, b) => a + b, 0))
    const tier = eligible.findIndex((w) => (n -= w) < 0)
    if (tier < 0) {
      p.shop.push(null)
      continue
    }
    const g = groups[tier]
    n = rand(g.reduce((sum, id) => sum + r.pool[id], 0))
    const id = g.find((id) => (n -= r.pool[id]) < 0)
    r.pool[id]--
    p.shop.push(id)
  }
}
function gainExp(p, n) {
  p.exp += n
  while (p.level < 9 && p.exp >= xp[p.level]) {
    p.exp -= xp[p.level]
    p.level++
  }
  if (p.level === 9) p.exp = 0
}
function slot(p, id) {
  const positions = [3, 2, 4, 1, 5, 0, 6]
  if (onBoard(p).length < p.level) {
    for (const row of units[id].range > 1 ? [14, 7, 0] : [0, 7, 14]) {
      const pos = positions.map((x) => x + row).find((i) => !byPos(p, i))
      if (pos !== undefined) return pos
    }
  }
  return Array.from({ length: 9 }, (_, i) => 21 + i).find((i) => !byPos(p, i))
}
function merge(p, id) {
  for (let star = 1; star <= 2; star++) {
    const copies = p.board
      .filter((u) => u.id === id && u.star === star)
      .sort((a, b) => a.pos - b.pos)
    if (copies.length < 3) break
    const [first, b, c] = copies
    first.star++
    const gear = [...first.gear, ...b.gear, ...c.gear]
    first.gear = gear.slice(0, 2)
    p.bag.push(...gear.slice(2))
    p.board = p.board.filter((u) => u !== b && u !== c)
  }
}
export function buy(r, p, i) {
  if (!valid(i, 5)) return "无效位置"
  const id = p.shop[i]
  if (id == null) return "此棋子已售出"
  const { cost } = units[id]
  if (p.gold < cost) return "金币不足"
  const pos = slot(p, id)
  if (
    pos === undefined &&
    p.board.filter((u) => u.id === id && u.star === 1).length < 2
  )
    return "备战席已满"
  p.gold -= cost
  p.shop[i] = null
  p.board.push({ id, star: 1, pos: pos ?? 30, gear: [] })
  merge(p, id)
}
function sell(r, p, u) {
  p.gold += sellValue(u)
  r.pool[u.id] += 3 ** (u.star - 1)
  p.bag.push(...u.gear)
  p.board.splice(p.board.indexOf(u), 1)
}
function equip(p, u, i) {
  if (!u || !valid(i, p.bag.length)) return "请选择装备和棋子"
  const item = p.bag[i]
  const component = u.gear.findIndex((x) => x < 4)
  if (item < 4 && component !== -1)
    u.gear[component] = recipe(u.gear[component], item)
  else if (u.gear.length < 2) u.gear.push(item)
  else return "已有两件装备"
  p.bag.splice(i, 1)
}
function choose(p, i) {
  if (!valid(i, p.choices.length)) return "请选择课程"
  const id = p.choices[i]
  p.boons.push(id)
  p.choices = []
  const b = boons[id][2]
  if (b.gold) p.gold += b.gold
  if (b.exp) gainExp(p, b.exp)
  if (b.heart) p.hp = Math.min(40, p.hp + b.heart)
  if (b.loot) p.bag.push(0, 2)
  if (b.free) p.free = true
}
function score(p, u) {
  const b = units[u.id]
  return (
    b.cost +
    4 * (u.star - 1) +
    u.gear.length +
    Math.min(
      3,
      p.board.filter((v) => v.id !== u.id && units[v.id].clan === b.clan)
        .length,
    )
  )
}
function automate(r, p) {
  if (p.choices.length) choose(p, rand(p.choices.length))
  if (p.gold >= 8 && p.level < 9 && p.board.length >= p.level) {
    gainExp(p, 4)
    p.gold -= 4
  }
  const options = p.shop
    .map((id, i) => ({ id, i }))
    .filter((o) => o.id !== null)
  const priority = (id) =>
    units[id].cost +
    4 * p.board.filter((u) => u.id === id).length +
    Number(units[id].clan === p.pet)
  options.sort((a, b) => priority(b.id) - priority(a.id))
  for (const { i, id } of options) {
    if (p.board.length >= p.level + 4 && !p.board.some((u) => u.id === id))
      continue
    if (p.gold >= units[id].cost) buy(r, p, i)
  }
  const sorted = p.board
    .map((u) => ({ u, s: score(p, u) }))
    .sort((a, b) => b.s - a.s)
    .map((x) => x.u)
  while (sorted.length > p.level + 4) sell(r, p, sorted.pop())
  p.board = []
  for (const u of sorted) {
    u.pos = slot(p, u.id)
    p.board.push(u)
  }
  for (const u of onBoard(p)) {
    while (p.bag.length && !equip(p, u, 0)) {}
    if (!p.bag.length) break
  }
  p.ready = true
}
export function start(r, size = 8) {
  while (r.players.length < size) {
    const i = r.players.length
    r.players.push(player(botNames[i], i, i % 4, true))
  }
  r.players.forEach((p, i) => {
    p.seat = i
    p.watch = i
  })
  beginRound(r)
}
function beginRound(r) {
  r.round++
  r.fights = []
  r.pve = [1, 5, 9].includes(r.round)
  for (const p of playing(r)) {
    p.outcome = null
    p.ready = false
    p.income =
      6 +
      Math.min(5, Math.floor(p.gold / 10)) +
      Math.min(3, Math.floor(Math.abs(p.streak) / 2))
    const echoes = r.round >= 13 ? 2 : 1
    if (r.edict === 0) p.income += 2 * echoes
    if (r.edict === 2 && (r.round - 2) % 3 === 0)
      for (let n = 0; n < echoes; n++) p.bag.push(rand(4))
    p.gold += p.income
    if (r.round > 1) gainExp(p, 2 + (r.edict === 1 ? 2 * echoes : 0))
    if (!p.locked) roll(r, p)
    p.locked = false
    p.free = p.boons.includes(11)
    p.choices = [2, 6, 10].includes(r.round)
      ? shuffle(
          boons
            .map((_, i) => i)
            .filter((i) => !p.boons.includes(i) && (i !== 10 || p.hp < 40)),
        ).slice(0, 3)
      : []
  }
  if ([4, 8, 12, 16].includes(r.round)) {
    r.phase = "draft"
    r.draft = shuffle(Array.from({ length: 10 }, (_, i) => i + 4)).slice(
      0,
      playing(r).length + 1,
    )
    r.order = shuffle(playing(r))
      .sort((a, b) => a.hp - b.hp)
      .map((p) => p.seat)
    r.ticks = 10
    skipBots(r)
  } else prepare(r)
}
function draftPick(r, i) {
  const p = r.players[r.order.shift()]
  const [item] = r.draft.splice(i, 1)
  if (active(p)) p.bag.push(item)
  r.ticks = 10
}
function skipBots(r) {
  while (r.order.length) {
    const p = r.players[r.order[0]]
    if (!p.bot && active(p) && !p.offline) break
    draftPick(r, rand(r.draft.length))
  }
  if (!r.order.length) prepare(r)
}
function prepare(r) {
  r.phase = "prep"
  r.ticks = r.round === 1 || [2, 6, 10].includes(r.round) ? 80 : 60
  for (const p of playing(r)) if (p.bot || p.offline) automate(r, p)
}
export function encounter(round) {
  const count = round === 1 ? 2 : round === 5 ? 4 : 6
  return {
    name: { 1: "迷路的书灵", 5: "守门石像", 9: "钟楼幻影" }[round],
    seat: -1,
    pet: 3,
    fx: 2,
    board: [26, 7, 19, 34, 47, 53]
      .slice(0, count)
      .map((id, i) => ({
        id,
        pos: [2, 4, 3, 10, 15, 19][i],
        gear: [],
        star: 1,
      })),
    boons: [],
    scale: round === 1 ? 0.46 : round === 5 ? 0.82 : 1.12,
  }
}
function pair(r, a, b, ghost = false) {
  const f = battle(a, b)
  f.seats = [a.seat, b.seat]
  f.ghost = ghost
  f.opponent = b.name
  r.fights.push(f)
  if (!r.pve) {
    a.history.push(b.seat)
    if (!ghost) b.history.push(a.seat)
  }
}
export function portal(r) {
  if (r.round === 1) {
    const votes = [0, 0, 0]
    for (const p of playing(r)) if (p.vote !== null) votes[p.vote]++
    r.edict = pick([0, 1, 2].filter((i) => votes[i] === Math.max(...votes)))
  }
  r.phase = "portal"
  r.ticks = 4
  const list = shuffle(playing(r))
  for (const p of list) if (p.choices.length) choose(p, 0)
  if (r.pve) {
    for (const p of list) pair(r, p, encounter(r.round))
    return
  }
  while (list.length > 1) {
    const a = list.shift()
    // Prefer opponents not yet encountered, then the least recent one.
    list.sort(
      (b, c) => a.history.lastIndexOf(b.seat) - a.history.lastIndexOf(c.seat),
    )
    pair(r, a, list.shift())
  }
  if (list.length)
    pair(r, list[0], pick(playing(r).filter((b) => b !== list[0])), true)
}
function retire(r, p, rank) {
  p.rank = rank
  p.hp = 0
  recycle(r, p)
  for (const u of p.board) r.pool[u.id] += 3 ** (u.star - 1)
  p.board = []
}
function finish(r) {
  const survivors = playing(r)
  if (survivors.length > 1) return false
  r.phase = "end"
  r.ticks = 0
  if (survivors[0]) survivors[0].rank = 1
  return true
}
function settle(r) {
  const before = r.players.map((p) => p.hp)
  for (const f of r.fights) {
    f.seats.forEach((i, side) => {
      if (i === -1 || (side === 1 && f.ghost)) return
      const p = r.players[i]
      if (!active(p)) return
      const won = f.winner === side
      const left = f.fighters.filter((u) => u.side !== side && u.hp > 0).length
      const loss = won
        ? 0
        : r.pve
          ? 2
          : 4 + Math.floor(r.round * 0.7) + Math.min(3, left)
      p.hp -= loss
      p.outcome = { won, loss, draw: f.winner === -1 }
      if (r.pve) {
        p.bag.push(rand(4))
        if (won) p.gold += 2
      } else {
        p.streak = won ? Math.max(1, p.streak + 1) : Math.min(-1, p.streak - 1)
        if (won) p.gold++
      }
    })
  }
  const defeated = playing(r)
    .filter((p) => p.hp <= 0)
    .sort(
      (a, b) =>
        a.hp - b.hp || before[a.seat] - before[b.seat] || b.seat - a.seat,
    )
  for (const p of defeated) {
    const rank = playing(r).length
    if (rank === 1) {
      p.hp = 1
      break
    }
    retire(r, p, rank)
  }
  r.phase = "result"
  r.ticks = 7
}
export function surrender(r, p) {
  if (!active(p)) return
  retire(r, p, playing(r).length)
  if (!finish(r) && r.phase === "draft" && r.order[0] === p.seat) skipBots(r)
}
export function tick(r) {
  if (["wait", "end"].includes(r.phase)) return
  r.ticks--
  switch (r.phase) {
    case "queue":
      if (!r.ticks) start(r)
      break
    case "draft":
      if (!r.ticks) {
        draftPick(r, 0)
        skipBots(r)
      }
      break
    case "prep":
      if (!r.ticks || playing(r).every((p) => p.ready)) portal(r)
      break
    case "portal":
      if (!r.ticks) {
        r.phase = "battle"
        r.ticks = battleTicks
      }
      break
    case "battle":
      for (const f of r.fights) step(f)
      if (r.fights.every((f) => f.winner !== null)) settle(r)
      break
    case "result":
      if (!r.ticks && !finish(r)) beginRound(r)
      break
  }
}
export function act(r, p, { op, i, to }) {
  if (!active(p)) return "你正在观战"
  if (
    op === "draft" &&
    r.phase === "draft" &&
    r.order[0] === p.seat &&
    valid(i, r.draft.length)
  ) {
    draftPick(r, i)
    skipBots(r)
    return
  }
  if (r.phase !== "prep" || p.ready) return "当前无法操作"
  if (op === "vote" && r.round === 1 && valid(i, 3)) {
    p.vote = i
    return
  }
  if (op === "boon") return choose(p, i)
  if (op === "ready") {
    if (p.choices.length) return "请先选择课程"
    if (!onBoard(p).length) return "请至少上阵一名棋子"
    p.ready = true
    return
  }
  if (op === "buy") return buy(r, p, i)
  if (op === "roll") {
    if (!p.free && p.gold < 2) return "金币不足"
    if (!p.free) p.gold -= 2
    p.free = false
    roll(r, p)
    return
  }
  if (op === "lock") {
    p.locked = !p.locked
    return
  }
  if (op === "xp") {
    if (p.level >= 9) return "已满级"
    if (p.gold < 4) return "金币不足"
    p.gold -= 4
    gainExp(p, 4)
    return
  }
  if (op === "equip") return equip(p, byPos(p, to), i)
  const u = byPos(p, i)
  if (!u) return "请选择棋子"
  if (op === "sell") return sell(r, p, u)
  if (op === "move" && valid(to, 30)) {
    const v = byPos(p, to)
    if (i >= 21 && to < 21 && !v && onBoard(p).length >= p.level)
      return "上阵人数已满，请升级或交换位置"
    if (v) v.pos = i
    u.pos = to
    return
  }
  return "无效操作"
}
