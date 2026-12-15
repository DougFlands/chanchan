import {
  icon,
  face,
  pet,
  rarity,
  sound,
  attackSound,
  ceremony,
  animateFight,
} from "./art.js"
import {
  patterns,
  ascension,
  awakening,
  thirdHit,
  edicts,
  units,
  clans,
  roles,
  traits,
  colors,
  synergies,
  benefit,
  tiers,
  spells,
  pets,
  styles,
  fxColors,
  xp,
  odds,
  chapters,
  chapterAt,
  items,
  boons,
  recipe,
  sellValue,
} from "./units.js"
import { Realm } from "./realm.js"
const $ = (sel) => document.querySelector(sel)
const main = $("main"),
  dialog = $("dialog")
const safe = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
const initial = (key, len) =>
  Number.isInteger(+localStorage[key]) &&
  +localStorage[key] >= 0 &&
  +localStorage[key] < len
    ? +localStorage[key]
    : 0
let avatar = initial("avatar", 8),
  style = initial("style", 4),
  music = localStorage.music !== "off"
let nickname =
  localStorage.nickname || "见习生" + Math.floor(100 + Math.random() * 900)
let state = {},
  selected = null,
  gear = null,
  ws,
  timer,
  attempts = 0,
  archiveFilter = "all",
  costFilter = 0
let world,
  trialId = 17,
  trialStar = 1,
  multiTarget = false
try {
  world = new Realm(
    (op, i, to) => {
      if (op === "inspect") {
        if (state.phase === "home") return trial(i)
        const u = units[i]
        return popup(
          u.name,
          "<article>" + face(u.id) + "<p>" + description(u) + "</p></article>",
        )
      }
      if (!canPlay()) return
      if (op === "place") return place(i)
      if (op === "move") {
        selected = gear = null
        send({ op, i, to })
        render()
      }
    },
    (cues) => attackSound(cues, music),
  )
  document.body.classList.add("three")
  world.home()
} catch (error) {
  console.warn("无法启动 WebGL 2，使用兼容棋盘", error)
  document.body.classList.add("compat")
}
const emotions = ["✦ 加油！", "♡ 幸会", "好棋！", "再来！"]
// Injected only when bundling the standalone, file:// practice edition.
const offline = typeof createPracticeSocket === "function"
const invite = !offline && new URLSearchParams(location.search).get("room")
let offered = false
const iButton = (id, label, svg = id) =>
  `<button data-op="${id}" class="plain" title="${label}" aria-label="${label}">${icon(svg)}<span>${label}</span></button>`
function header() {
  const game = state.round > 0
  document.body.classList.toggle("gaming", game)
  $("header").innerHTML =
    `<div class="brand">${icon("compass", 31)}<div>${game ? "星岛棋旅" : "星钟学院"}<small>${game ? "STAR ISLES" : "SEASON 01"}</small></div></div>
 <div class="tools">
 ${world ? iButton("resetView", "复位视角", "compass") : ""}
 ${game ? iButton("atlas", "图鉴", "cards") : ""}
 ${iButton("music", music ? "关闭音效" : "打开音效", music ? "sound" : "mute")}
 ${iButton("help", "玩法说明")}
 ${game ? iButton("exit", "退出", "leave") : '<small class="online"><i></i> ' + (offline ? "离线试玩" : "在线") + "</small>"}
 </div>`
}
function toast(msg) {
  $("aside").textContent = msg
  clearTimeout(timer)
  timer = setTimeout(() => ($("aside").textContent = ""), 2500)
}
function popup(title, content, wide = false) {
  delete dialog.dataset.report
  dialog.className = wide ? "wide" : ""
  dialog.innerHTML = `<div class="modal-title"><h2>${icon("star")} ${title}</h2><button class="plain" data-op="close" aria-label="关闭">${icon("close")}</button></div><div class="content">${content}</div>`
  if (!dialog.open) dialog.showModal()
}
function home() {
  world?.home()
  document.body.classList.remove("trying")
  if (!world) toast("当前设备无法启动 WebGL 2，已启用兼容棋盘")
  main.innerHTML = `<div class="home">
 ${world ? '<div class="live-tag"><i></i> 实战演示 <span>拖动旋转 · 滚轮缩放</span></div>' : ""}
 <div class="entry">
 <div class="wordmark"><div class="eyebrow">✦　 S T A R　 I S L E S　 ✦</div>
 <h1>星岛棋旅</h1><div class="sub">失落的第十三响</div></div>
 <section class="panel joinbox">
 <div class="profile">
 <button class="avatar" aria-label="更换小小英雄" data-op="wardrobe">${pet(avatar)}<i>${icon("edit", 13)}</i></button>
 <label><small>见习生昵称</small><input id="name" maxlength="12" value="${safe(nickname)}" placeholder="输入昵称" autocomplete="off"></label>
 <button class="pencil" aria-label="修改昵称" data-op="edit">${icon("edit", 16)}</button></div>
 ${
   offline
     ? `<button class="gold major" data-op="bot">${icon("duel", 22)} 单人练习</button><small>离线试玩 · 对战七名电脑学员</small>`
     : `
 <button class="gold major" data-op="queue">${icon("duel", 22)} 快速匹配<small>8 人</small></button>
 <div class="halves"><button data-op="create">${icon("plus")} 创建房间</button><button data-op="joinBox">${icon("join")} 加入房间</button></div>
 <button class="plain solo" data-op="bot">✧　单人练习　${icon("arrow", 15)}</button>`
 }
 </section></div>
 <nav>${world ? iButton("trial", "棋子试演", "duel") : ""}${iButton("atlas", "棋子图鉴", "cards")}${iButton("story", "赛季故事", "book")}${iButton("wardrobe", "小小英雄", "star")}${iButton("records", "对局记录", "trophy")}</nav></div>`
  if (invite && !offered && /^\d{6}$/.test(invite)) {
    offered = true
    joinBox(invite)
  }
}
function trial(id = trialId, star = trialStar) {
  if (!world || state.phase !== "home") return
  remember()
  dialog.close()
  trialId = id
  trialStar = star
  world.trial(id, star, multiTarget)
  document.body.classList.add("trying")
  const u = units[id]
  main.innerHTML = `<div class="tryout">
  <section class="trial-panel" style="--quality:${rarity[u.cost]}">
    <div class="trial-top"><button class="plain" data-op="return">‹　大厅</button><button class="plain target-count" data-op="targets">${multiTarget ? "切换单靶" : "切换多靶"}</button><button class="plain" data-op="atlas">${icon("cards", 16)} 全部棋子</button></div>
    <div class="trial-title">${face(id)}<div><small>${clans[u.clan]}　·　${roles[u.role]}</small>
    <h2>${u.name} <span>${icon("coin", 16)} ${u.cost}</span></h2></div></div>
    <div class="star-select">${[1, 2, 3].map((i) => `<button data-star="${i}" class="${star === i ? "chosen" : ""}">${"★".repeat(i)}</button>`).join("")}</div>
    <p class="stats">生命 ${Math.round(u.hp * [0, 1, 1.75, 3.15][star])}　攻击 ${Math.round(u.atk * [0, 1, 1.75, 3.15][star])}　射程 ${u.range}</p>
    <h3>普攻 · ${u.attack}</h3><p>${patterns[u.pattern]}<br>每三次普攻 · ${thirdHit[u.clan]}</p>
    <h3>技能 · ${u.skill}</h3><p>${spells[u.effect]} · ${u.power}%</p>
    <p class="ascend">${star === 3 ? "✦ 三星觉醒 · " : "三星解锁 · "}${ascension[u.cost]}　${awakening[u.cost]}</p>
    <div class="halves"><button data-show="normal">演示普攻</button><button class="gold" data-show="cast">释放技能</button></div>
  </section><div class="switcher"><button aria-label="上一个棋子" data-delta="-1">‹</button><span>棋子试演　${id + 1} / 60</span><button aria-label="下一个棋子" data-delta="1">›</button></div>
  </div>`
}
function joinBox(code = "") {
  popup(
    "加入房间",
    `<form id="joinform"><label>六位房间码<input id="code" inputmode="numeric" required pattern="[0-9]{6}" maxlength="6" placeholder="000000" value="${code}"></label><button class="gold" type="submit">加入房间</button></form>`,
  )
  $("#code").focus()
}
function roomScreen() {
  world?.home()
  const { code, phase, seconds, me, players } = state
  const queue = phase === "queue"
  main.innerHTML = `<section class="panel room">
 <small class="eyebrow">${queue ? "MATCHMAKING" : "PRIVATE ROOM"}</small>
 <h2>${queue ? "正在寻找对手…" : "自定义房间"}</h2>
 ${queue ? `<p>满 8 人即开局，<b id="time">${seconds}</b> 秒后由电脑补位</p>` : `<button data-op="copy" class="copy" title="复制邀请链接">房间码 <b>${code}</b>${icon("copy")}</button>`}
 <div class="seats">${Array.from({ length: 8 }, (_, i) => {
   const p = players[i]
   return p
     ? `<div class="${me === i ? "mine" : ""}">${pet(p.pet)}<b>${safe(p.name)}</b><small>${i === 0 && !queue ? "房主" : me === i ? "我" : "已加入"}</small></div>`
     : '<div class="empty">✧<small>等待加入</small></div>'
 }).join("")}</div>
 ${queue ? "" : me === 0 ? `<div class="halves"><button data-op="start" ${players.length < 2 ? "disabled" : ""}>${players.length} 人开局</button><button data-op="fill" class="gold">${players.length === 8 ? "开始对局" : "补齐电脑开局"}</button></div>` : "<p>等待房主开始</p>"}
 <button data-op="leave" class="plain">${queue ? "取消匹配" : "离开房间"}</button></section>`
}
function wardrobe() {
  popup(
    "小小英雄",
    `<div class="petgrid">${pets.map((name, i) => `<button data-avatar="${i}" class="${i === avatar ? "chosen" : ""}">${pet(i)}${name}</button>`).join("")}</div>
 <h3>传送与击败特效</h3><div class="effects">${styles.map((s, i) => `<button data-fx="${i}" style="color:${fxColors[i]}" class="${i === style ? "chosen" : ""}">✦ ${s}</button>`).join("")}</div>
 <div class="halves"><button data-demo="portal">预览传送</button><button data-demo="ko">预览击败</button></div>`,
  )
}
function description(u) {
  return `${clans[u.clan]} · ${roles[u.role]} ｜ ${u.cost} 金<br>生命 ${u.hp} · 攻击 ${u.atk} · 距离 ${u.range}<br>${u.skill}（${u.mana} 法力）· ${spells[u.effect]}，基础倍率 ${u.power}%<br>${u.attack} · ${patterns[u.pattern]}<br>每三次普攻 · ${thirdHit[u.clan]}<br>三星 · ${ascension[u.cost]}，${awakening[u.cost]}`
}
function atlas() {
  const list = units
    .filter(
      (u) =>
        (!costFilter || u.cost === costFilter) &&
        (archiveFilter === "all" ||
          [u.clan, 10 + u.role].includes(+archiveFilter)),
    )
    .sort((a, b) => a.cost - b.cost)
  const top = $(".content")?.scrollTop || 0
  popup(
    "赛季图鉴 · 60 名棋子",
    `<div class="filters"><select id="trait" aria-label="学社与职业"><option value="all">全部学社与职业</option>${traits.map((t, i) => `<option value="${i}" ${String(i) === archiveFilter ? "selected" : ""}>${t}</option>`).join("")}</select>
 <select id="cost" aria-label="费用">${[0, 1, 2, 3, 4, 5].map((i) => `<option value="${i}" ${i === costFilter ? "selected" : ""}>${i ? i + " 费" : "全部费用"}</option>`).join("")}</select><small>${list.length} 名</small></div>
 ${archiveFilter !== "all" ? traitInfo(+archiveFilter) : ""}
 <div class="catalog">${list.map((u) => `<article style="--quality:${rarity[u.cost]}"><div>${face(u.id)}${world && state.phase === "home" ? '<button class="try-link" data-try="' + u.id + '">试演</button>' : ""}</div><div><b>${u.name}</b><p>${description(u)}</p></div></article>`).join("") || "<p>没有符合条件的棋子</p>"}</div>`,
    true,
  )
  $(".content").scrollTop = top
}
function traitInfo(i) {
  return `<p>${traits[i]} · ${tiers(i)
    .map((n, k) => n + " 人 " + benefit(i, k + 1))
    .join(" / ")}</p>`
}
function story() {
  popup(
    "失落的第十三响",
    `<div class="story">${chapters.map(([title, text], i) => `<article>${face([0, 7, 17, 23][i])}<div><small>第 ${i + 1} 章　·　第 ${i * 4 + 1} 回合</small><h3>${title}</h3><p>${text}</p></div></article>`).join("")}</div>`,
  )
}
function guide() {
  popup(
    "学院手册",
    `<h3>第一局怎么玩</h3><p>${offline ? "点击单人练习，与七名电脑学员同场。刷新或关闭页面将结束当前对局。" : "选单人练习，或与最多七人同场。快速匹配最多等 35 秒，空位由电脑补齐。好友房可按实际人数开局或补满八人。"}</p>
 <p>点击商店棋子招募。阵容未满会自动上阵，之后进入下方备战席。点棋子再点格子换位，也能拖动。前排放守卫、斗士，后排放远程。准备好会锁定阵容。</p>
 <h3>升星、羁绊和经济</h3><p>三个同名同星棋子自动合成，最高三星。出售返还所有购入金币与装备。不同名字的同学社或职业棋子在场达到 2 / 4（学社还可到 6）时激活增益。图鉴可按羁绊筛选。</p>
 <p>每轮收入 6 金，存款每满 10 金多得 1 金，最多 5 金。每连续胜或负两轮再加 1 金，最多 3 金。每轮增长 2 经验，升级可上阵更多棋子。锁定商店只保留一轮。所有玩家共享卡池。</p>
 <h3>学院日程</h3><p>入学时全员投票决定本局钟声，得票最多的规则从第 2 轮起生效，平票随机。第 13 轮起奖励翻倍。第 1、5、9 轮是试炼，获得装备材料。点击材料再点棋子穿戴，两个材料自动合成，每人最多两件。第 2、6、10 轮选强化课。第 4、8、12、16 轮按低血量优先顺序选成装，每人 5 秒。</p>
 <h3>战斗与排名</h3><p>每次普攻通常积累 25 法力，专注型积累 31 法力，满后下次施法。战斗至多 22 秒，超时按剩余总生命分胜负，平局双方扣血。单数玩家时会迎战一支镜像队，镜像的本尊不受影响。40 点生命耗尽即淘汰，可继续观战。${offline ? "" : "断线后同一标签页可在 60 秒内重连。"}</p>
 <h3>试演和镜头</h3><p>在大厅的棋子试演里，可切换星级和靶子数量，慢速观察普攻和技能。三维战场中，用滚轮缩放，拖动场景旋转，备战中可按右键拖动。点击顶部罗盘恢复视角。三星施法时，一费追击目标，二费获得护盾，三费追击另一名敌人，四费扩散到三人，五费对所有敌人追加伤害。</p>
 <h3>装备合成</h3>${items
   .slice(0, 4)
   .map(([name, s], i) =>
     items
       .slice(i, 4)
       .map(([name2], j) => {
         const [n, , desc] = items[recipe(i, i + j)]
         return `<p>${s} ${name} ＋ ${name2} → <b>${n}</b> · ${desc}</p>`
       })
       .join(""),
   )
   .join("")}`,
  )
}
function records() {
  const list = JSON.parse(localStorage.records || "[]")
  popup(
    "对局记录",
    `<small>此浏览器最近 20 场</small>${list.map((m) => `<article>${pet(m.pet)}<div><b>第 ${m.rank} 名 / ${m.count} 人</b><p>${safe(m.date)} · ${m.round} 回合</p></div></article>`).join("") || "<p>打完第一场对局，在这里查看排名。</p>"}`,
  )
}
const field = (p) => p.board.filter((u) => u.pos < 21)
const me = () => state.players?.[state.me]
const canPlay = () => state.phase === "prep" && !me().rank && !me().ready
function choicePanels() {
  const s = state
  if (s.phase === "prep" && s.round === 1) return ballot()
  if (s.phase === "draft") {
    const mine = s.order[0] === s.me
    return `<div class="choice"><small>星桥选秀 · 生命较低者先选</small><h2>${mine ? "轮到你选择装备" : "等待 " + safe(s.players[s.order[0]].name) + " 选择"}</h2>
  <div class="draft">${s.draft.map((id, i) => `<button data-draft="${i}" ${mine ? "" : "disabled"}><strong>${items[id][1]}</strong>${items[id][0]}<small>${items[id][2]}</small></button>`).join("")}</div></div>`
  }
  if (s.choices.length && canPlay())
    return `<div class="choice"><small>本局永久生效</small><h2>选一门强化课</h2><div class="courses">${s.choices.map((id, i) => `<button data-boon="${i}">${icon(["book", "compass", "trophy"][i], 32)}<b>${boons[id][0]}</b><small>${boons[id][1]}</small></button>`).join("")}</div></div>`
  return ""
}
function piece(u, combat = false) {
  const b = units[u.id],
    opponent = combat ? u.side !== state.fight.side : u.enemy
  const tip = [
    b.name,
    "★".repeat(u.star),
    b.skill,
    ...u.gear.map((i) => items[i][0]),
  ].join(" ")
  return `<div class="piece ${opponent ? "foe" : ""} ${u.stun ? "frozen" : ""}" ${combat ? 'data-key="' + u.key + '"' : ""} title="${tip}" style="--quality:${rarity[b.cost]}">
 ${face(b.id)}<em>${"★".repeat(u.star)}</em>
 <small>${u.gear.map((i) => items[i][1]).join("")}</small>
 ${combat ? `<div class="hp"><i style="width:${(100 * u.hp) / u.max}%"></i><i style="width:${Math.min(100, (u.shield * 100) / u.max)}%"></i><i style="width:${(u.mana * 100) / b.mana}%"></i></div>` : ""}</div>`
}
function grid() {
  const { fight, board, scout } = state
  const list = fight
    ? fight.fighters
        .filter((u) => u.hp > 0)
        .map((u) => ({ ...u, pos: fight.side ? 41 - u.pos : u.pos }))
    : [
        ...field(state).map((u) => ({ ...u, pos: 21 + u.pos })),
        ...(scout?.board.map((u) => ({ ...u, pos: 20 - u.pos, enemy: true })) ||
          []),
      ]
  return `<div class="grid ${fight ? "combat" : ""}">${Array.from(
    { length: 42 },
    (_, i) => {
      const u = list.find((u) => u.pos === i)
      return `<button class="tile ${i < 21 ? "away" : ""} ${i - 21 === selected ? "selected" : ""}" aria-label="${u ? units[u.id].name : "棋格 " + (i + 1)}" data-pos="${i - 21}" ${canPlay() && i >= 21 ? "" : "disabled"} draggable="${!!u && i >= 21 && canPlay()}">${u ? piece(u, !!fight) : ""}</button>`
    },
  ).join("")}</div>`
}
function bench() {
  return `<div class="bench">${Array.from({ length: 9 }, (_, i) => {
    const pos = 21 + i,
      u = state.board.find((x) => x.pos === pos)
    return `<button aria-label="备战席 ${i + 1}" class="${selected === pos ? "selected" : ""}" data-pos="${pos}" draggable="${!!u && canPlay()}" ${canPlay() ? "" : "disabled"}>${u ? piece(u) : ""}</button>`
  }).join("")}</div>`
}
function leaderboard() {
  const { players, watch, me: my, phase } = state
  return players
    .map((p, i) => ({ ...p, i }))
    .sort((a, b) => (a.rank || 0) - (b.rank || 0) || b.hp - a.hp)
    .map(
      (
        p,
      ) => `<button class="rank ${p.i === my ? "mine" : ""} ${p.rank > 1 ? "out" : ""} ${watch === p.i && watch !== my ? "chosen" : ""}" data-watch="${p.i}" title="${safe(p.name)} · ${p.hp} 生命" ${p.rank || phase === "end" ? "disabled" : ""}>
 ${pet(p.pet)}<span><b>${safe(p.name)}</b><small>${p.offline ? "离线" : p.bot ? "电脑" : p.i === my ? "自己" : "玩家"} · Lv.${p.level} ${p.ready && phase === "prep" ? "✓" : ""}</small></span>
 <strong>${p.rank ? "#" + p.rank : p.hp}</strong><i style="width:${(100 * p.hp) / 40}%"></i>${p.emote == null ? "" : "<em>" + emotions[p.emote] + "</em>"}</button>`,
    )
    .join("")
}
function inventory() {
  return `<div class="bag">${state.bag.map((id, i) => `<button data-gear="${i}" class="${gear === i ? "chosen" : ""}" title="${items[id][0]} · ${items[id][2]}" aria-label="${items[id][0]}" ${!canPlay() ? "disabled" : ""}>${items[id][1]}</button>`).join("") || "<small>暂无装备</small>"}</div>`
}
function bonuses() {
  const rows = synergies(state.board)
  return `<div class="traitlist">${rows.map(({ id, n, level }) => `<button class="${level ? "on" : ""}" data-trait="${id}" title="${benefit(id, level || 1)}"><b>${n}</b> ${traits[id]}<small>${tiers(id).join(" / ")}</small></button>`).join("") || "<small>招募棋子激活羁绊</small>"}</div>
 ${state.boons.length ? '<div class="boonlist">' + state.boons.map((i) => `<span title="${boons[i][1]}">✦ ${boons[i][0]}</span>`).join("") + "</div>" : ""}`
}
function shop() {
  const p = me()
  return `<div class="shop"><div class="storetools">
 <button data-op="xp" title="购买 4 经验" ${p.level === 9 ? "disabled" : ""}>升级 <small>${p.level === 9 ? "满级" : icon("coin", 13) + " 4"}</small></button>
 <button data-op="roll" title="刷新商店">刷新 <small>${icon("coin", 13)} ${state.free ? 0 : 2}</small></button>
 <button data-op="lock" class="${state.locked ? "chosen" : ""}">${icon("lock", 14)}${state.locked ? "已锁" : "锁定"}</button></div>
 ${state.shop
   .map((id, i) => {
     if (id === null) return '<div class="sold">✦</div>'
     const u = units[id],
       owned = state.board.filter((x) => x.id === id)
     const merge = owned.filter((v) => v.star === 1).length >= 2
     return `<button class="offer ${merge ? "merge" : ""}" data-buy="${i}" style="--quality:${rarity[u.cost]}" title="${u.skill} · ${spells[u.effect]} · 距离 ${u.range}">
  ${face(id)}<small class="price">${icon("coin", 13)} ${u.cost}</small>
  ${owned.length ? '<small class="owned">' + (merge ? "可升星" : "已拥有") + "</small>" : ""}
  <div><b>${u.name}</b><small>${clans[u.clan]} · ${roles[u.role]}</small></div></button>`
   })
   .join("")}</div>`
}
function context() {
  const unit = state.board.find((x) => x.pos === selected)
  if (unit) {
    const b = units[unit.id]
    return `<div class="detail"><button data-unit="${unit.id}">${b.name} · ${b.skill} ⓘ</button><span>距离 ${b.range}　${unit.gear.map((id) => items[id][0]).join(" ")}</span><button data-op="sell">出售 +${sellValue(unit)} 金</button></div>`
  }
  if (gear !== null && state.bag[gear] !== undefined) {
    const [title, , effect] = items[state.bag[gear]]
    return `<div class="detail">${title} · ${effect} · 选择棋子穿戴</div>`
  }
  if (state.phase === "prep" && canPlay())
    return `<span class="hint">${state.round === 1 ? "在下方招募棋子 · 点击棋子再点格子换位" : state.scout ? "正在查看 " + safe(state.scout.name) + " 的阵容" : "存款每满 10 金获得 1 金利息 · 最高 5 金"}</span>`
  if (state.fight) {
    const f = state.fight
    const top = [...f.fighters].sort((a, b) => b.damage - a.damage)[0]
    const cast = f.events.find((e) => e.cast)
    const actor = cast && f.fighters.find((u) => u.key === cast.source)
    return `<span class="hint">${actor ? units[actor.id].name + " · " + units[actor.id].skill + "　" : ""}${top ? "最高伤害 " + units[top.id].name + " " + top.damage : ""}</span>`
  }
  return ""
}
function endscreen() {
  const p = me(),
    win = state.players.find((x) => x.rank === 1)
  return `<section class="panel finish">${pet(win.pet)}<div class="eyebrow">★　星钟学院冠军　★</div>
 <h2>${safe(win.name)}</h2><p>你的名次　<b>第 ${p.rank} 名</b>　·　第 ${state.round} 回合</p>
 <div class="podium">${leaderboard()}</div>
 <button data-op="leave" class="gold">返回大厅</button></section>`
}
function battleDock(p, s) {
  if (!s.fight || !world)
    return `<div class="interlude">${p.rank ? "已淘汰 · 选择其他玩家继续观战" : s.phase === "prep" ? "等待其他玩家准备" : chapters[chapterAt(s.round)][1]}</div>`
  const f = s.fight
  const team = f.fighters
    .filter((v) => v.side === f.side)
    .sort((a, b) => b.damage - a.damage)
  const max = Math.max(1, ...team.map((v) => v.damage))
  return `<div class="damage-dock"><button data-op="report">${icon("duel", 18)} 战斗统计</button><div>${team
    .slice(0, 5)
    .map(
      (u) =>
        `<div class="dmg-row">${face(u.id)}<div>${units[u.id].name} <b>${u.damage}</b><div><i style="width:${(u.damage * 100) / max}%"></i></div></div></div>`,
    )
    .join(
      "",
    )}</div><span>${s.phase === "portal" ? "星门开启" : s.phase === "result" ? "本轮结算" : f.winner !== null ? "等待其他棋盘" : "自动战斗中"}</span></div>`
}
function game() {
  const s = state,
    p = me(),
    who = s.players[s.watch],
    phase = s.phase
  const opp = s.opponent
  const title = {
    draft: "选秀",
    prep: "备战",
    portal: "传送",
    battle: "战斗",
    result: "结算",
  }[phase]
  const chapter = chapterAt(s.round)
  const status = who.outcome
  const enemy = opp
    ? (opp.ghost ? "镜像 · " : "") + safe(opp.name)
    : s.pve
      ? "学院试炼"
      : s.scout
        ? safe(s.scout.name)
        : "学社联赛"
  return `<div class="match">
 <div class="stage"><div><small>第 ${s.round} 回合　·　${s.pve ? "试炼" : "联赛"}</small><b>${title} <strong id="time">${s.seconds}</strong>s</b></div>
 <button class="chapter" data-op="story">${icon("book", 16)} ${chapters[chapter][0]}</button>
 ${p.rank ? `<small>第 ${p.rank} 名 · 观战中</small>` : phase === "prep" ? `<button data-op="ready" class="gold" ${!canPlay() ? "disabled" : ""}>${p.ready ? "已准备 ✓" : "准备好了"}</button>` : `<b>${phase === "result" && status ? (status.won ? "胜利 +" : "失去 ") + (status.won ? (s.pve ? "2 金" : "1 金") : status.loss + " 生命") : s.players.filter((x) => !x.rank).length + " 人存活"}</b>`}</div>
 <div class="battle-layout">
 <section class="side left"><h3>羁绊</h3>${bonuses()}<h3>装备</h3>${inventory()}</section>
 <div class="center">
 <div class="duel"><span>${pet(who.pet)} ${safe(who.name)} <b>♥ ${who.hp}</b></span><small>VS</small><span>${enemy} ${opp && opp.seat !== -1 ? pet(s.players[opp.seat].pet) : ""}</span></div>
 <div class="arena">${world ? "" : grid()}${choicePanels()}</div>
 <div class="reserve">${world ? "" : bench()}</div>
 <div class="ledger"><button data-op="rates" title="查看刷新概率">Lv.${who.level} <small>${who.level === 9 ? "满级" : s.exp + "/" + xp[who.level]}</small></button><b>${icon("coin", 17)}${s.gold}</b><small>上阵 ${field(s).length}/${who.level}</small>
 <span>${s.streak >= 0 ? "连胜" : "连败"} ${Math.abs(s.streak)}</span>${s.fight ? '<button data-op="report">战报</button>' : s.edict !== null ? '<button data-op="edict">' + edicts[s.edict][0] + "</button>" : ""}<button data-op="emotes">表情</button></div>
 <div class="details">${world && s.fight ? "" : context()}</div>
 </div>
 <section class="side right"><h3>排名 <small>· ${s.players.filter((x) => !x.rank).length} 人存活</small></h3><div class="ranking">${leaderboard()}</div>
 <small>${p.rank ? "点击头像观战" : "备战时可查看对手"}</small></section>
 </div>
 ${canPlay() ? shop() : battleDock(p, s)}
 </div>`
}
function render() {
  if (state.phase === "home") return home()
  if (["wait", "queue"].includes(state.phase)) return roomScreen()
  if (state.phase === "end") {
    world?.home()
    main.innerHTML = endscreen()
    return
  }
  world?.match(state, selected)
  document.body.dataset.phase = state.phase
  const view = game()
  if (!main.querySelector(".match")) {
    main.innerHTML = view
    return
  }
  // Other players' actions must not replace a control during a tap or drag.
  const parsed = document.createElement("template")
  parsed.innerHTML = view
  syncChildren(main, parsed.content)
}
function syncChildren(current, next) {
  const existing = Array.from(current.childNodes)
  const incoming = Array.from(next.childNodes)
  for (let i = 0; i < Math.max(existing.length, incoming.length); i++) {
    const node = existing[i],
      update = incoming[i]
    if (!node) {
      current.append(update)
      continue
    }
    if (!update) {
      node.remove()
      continue
    }
    if (node.isEqualNode(update)) continue
    if (node.nodeName !== update.nodeName || node.nodeType !== 1) {
      node.replaceWith(update)
      continue
    }
    for (const attr of node.getAttributeNames()) {
      if (!update.hasAttribute(attr)) node.removeAttribute(attr)
    }
    for (const attr of update.getAttributeNames()) {
      if (node.getAttribute(attr) !== update.getAttribute(attr))
        node.setAttribute(attr, update.getAttribute(attr))
    }
    syncChildren(node, update)
  }
}
function send(msg) {
  if (ws.readyState !== WebSocket.OPEN) return toast("连接暂时中断")
  ws.send(JSON.stringify(msg))
}
function receive(data) {
  if (data.error) return toast(data.error)
  if (data.token) {
    sessionStorage.match = data.token
    return
  }
  const old = state,
    changed = old.phase !== data.phase
  if (!changed && data.phase === "home") return
  const prev = new Map(
    [...main.querySelectorAll("[data-key]")].map((e) => [
      e.dataset.key,
      e.getBoundingClientRect(),
    ]),
  )
  if (changed) {
    $("#effects").replaceChildren()
    selected = gear = null
    if (["home", "wait", "queue", "end", "portal"].includes(data.phase))
      dialog.close()
  }
  if (
    !changed &&
    $("#time") &&
    data.phase !== "battle" &&
    JSON.stringify({ ...old, seconds: 0 }) ===
      JSON.stringify({ ...data, seconds: 0 })
  ) {
    state = data
    $("#time").textContent = data.seconds
    return
  }
  state = data
  if (data.phase === "home") delete sessionStorage.match
  if (data.notice) toast(data.notice)
  if (changed) header()
  render()
  if (dialog.open && dialog.dataset.report) {
    if (data.fight) {
      const scroll = $(".content").scrollTop
      report()
      $(".content").scrollTop = scroll
    } else dialog.close()
  }
  if (!data.round) return
  const p = me()
  if (p.rank && !sessionStorage.recorded) {
    const log = JSON.parse(localStorage.records || "[]")
    log.unshift({
      date: new Date().toLocaleDateString("zh-CN"),
      rank: p.rank,
      pet: p.pet,
      count: data.players.length,
      round: data.round,
    })
    localStorage.records = JSON.stringify(log.slice(0, 20))
    sessionStorage.recorded = "1"
  }
  if (changed && data.phase === "portal" && data.fight) {
    const who = data.players[data.watch]
    if (!world)
      ceremony(
        "portal",
        who.pet,
        who.fx,
        "星门开启",
        "前往 " + safe(data.opponent.name),
      )
    sound([262, 392, 523, 784], music)
  }
  if (
    data.phase === "battle" &&
    data.fight &&
    data.fight.tick !== old.fight?.tick
  ) {
    if (!world) animateFight(data.fight, prev)
    if (!world && data.fight.events.some((e) => e.cast))
      sound([622, 932], music)
  }
  if (changed && data.phase === "result" && data.fight) {
    const f = data.fight,
      won = f.winner === f.side
    const rival = data.players[data.opponent.seat],
      who = data.players[data.watch]
    const winner = won ? who : rival
    const defeated = won ? rival : who
    const knocked = defeated?.rank > 1 && (!won || !data.opponent.ghost)
    const label =
      f.winner === -1
        ? "双方平局"
        : knocked
          ? won
            ? "击败对手"
            : "第 " + defeated.rank + " 名"
          : won
            ? "回合胜利"
            : "回合落败"
    if (world)
      toast(label + (knocked ? " · " + defeated.name + " 离开赛场" : ""))
    else
      ceremony(
        won || knocked ? "ko" : "loss",
        winner?.pet ?? 3,
        winner?.fx ?? 2,
        label,
        knocked
          ? safe(defeated.name) + " 离开赛场"
          : won
            ? "星光为你闪耀"
            : "下一次，重新布阵",
      )
    sound(won ? [330, 440, 554, 659, 880] : [392, 330, 247], music)
  }
  if (changed && data.phase === "end")
    sound(p.rank === 1 ? [392, 494, 587, 784, 988] : [392, 330, 294], music)
  if (changed && data.phase === "prep" && [5, 9, 13].includes(data.round))
    toast(chapters[chapterAt(data.round)][1])
  if (changed && data.phase === "prep" && data.round === 2)
    toast("投票结果 · " + edicts[data.edict][0] + "：" + edicts[data.edict][1])
}
function connect() {
  if (offline) {
    ws = createPracticeSocket(receive)
    return
  }
  ws = new WebSocket(location.origin.replace(/^http/, "ws") + "/ws")
  const token = sessionStorage.match
  let first = true
  ws.onopen = () => {
    if (token) send({ op: "resume", token })
  }
  ws.onmessage = (e) => {
    const data = JSON.parse(e.data)
    if (first && token && data.phase === "home") {
      first = false
      return
    }
    first = false
    attempts = 0
    receive(data)
  }
  ws.onclose = () => {
    state = {}
    dialog.close()
    $("header").innerHTML = ""
    main.innerHTML =
      '<div class="waiting">连接中断，正在重连… <button data-op="retry">刷新页面</button></div>'
    setTimeout(connect, Math.min(4500, 750 * ++attempts))
  }
}
function remember() {
  if (!$("#name")) return
  nickname = $("#name").value.trim() || "见习生"
  localStorage.nickname = nickname
}
function enter(op, code) {
  remember()
  delete sessionStorage.recorded
  send({ op, code, name: nickname, pet: avatar, fx: style })
}
function place(pos) {
  if (gear !== null) {
    send({ op: "equip", i: gear, to: pos })
    gear = null
  } else if (selected !== null && selected !== pos) {
    send({ op: "move", i: selected, to: pos })
    selected = null
  } else
    selected =
      selected !== pos && state.board.some((x) => x.pos === pos) ? pos : null
  render()
}
document.addEventListener("submit", (e) => {
  e.preventDefault()
  if (e.target.id === "joinform") {
    enter("join", $("#code").value)
    dialog.close()
  }
})
document.addEventListener("change", (e) => {
  if (e.target.matches("#trait,#cost")) {
    archiveFilter = $("#trait").value
    costFilter = +$("#cost").value
    atlas()
  }
})
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button")
  if (!b || b.disabled) return
  const d = b.dataset,
    op = d.op
  if (op !== "music" && !d.show) sound([d.buy != null ? 740 : 494], music)
  if (op === "revote") {
    popup(
      "钟声投票",
      '<div class="revote">' +
        edicts
          .map(
            ([n, d], i) =>
              '<button data-vote="' + i + '">' + n + " · " + d + "</button>",
          )
          .join("") +
        "</div>",
    )
    return
  }
  if (op === "trial" || d.try != null)
    return trial(d.try != null ? +d.try : trialId)
  if (op === "return") return home()
  if (op === "targets") {
    multiTarget = !multiTarget
    return trial()
  }
  if (d.star) return trial(trialId, +d.star)
  if (d.delta) return trial((trialId + 60 + Number(d.delta)) % 60)
  if (d.show) return world.perform(d.show === "cast")
  if (op === "resetView") return world?.resetCamera()
  if (op === "edit") {
    $("#name").select()
    return
  }
  if (op === "retry") return location.reload()
  if (op === "close") return dialog.close()
  if (op === "story") return story()
  if (op === "records") return records()
  if (op === "help") return guide()
  if (op === "music") {
    music = !music
    localStorage.music = music ? "on" : "off"
    sound([523, 659, 784], music)
    return header()
  }
  if (op === "atlas" || d.trait != null) {
    archiveFilter = d.trait ?? "all"
    costFilter = 0
    return atlas()
  }
  if (op === "wardrobe") {
    remember()
    return wardrobe()
  }
  if (d.avatar != null || d.fx != null) {
    if (d.avatar != null) localStorage.avatar = avatar = +d.avatar
    if (d.fx != null) localStorage.style = style = +d.fx
    home()
    return wardrobe()
  }
  if (d.demo) {
    dialog.close()
    if (world) {
      world.audition(d.demo, avatar, style)
      return toast(styles[style] + (d.demo === "ko" ? " · 击败" : " · 传送"))
    }
    return ceremony(
      d.demo,
      avatar,
      style,
      d.demo === "ko" ? "击败对手" : "星门开启",
      styles[style],
    )
  }
  if (op === "joinBox") return joinBox()
  if (["queue", "create", "bot"].includes(op)) return enter(op)
  if (op === "copy") {
    const link = location.origin + "/?room=" + state.code
    try {
      await navigator.clipboard.writeText(link)
      toast("邀请链接已复制")
    } catch {
      popup(
        "邀请好友",
        '<p>分享以下地址</p><input readonly value="' + safe(link) + '">',
      )
    }
    return
  }
  if (op === "exit")
    return me().rank
      ? send({ op: "leave" })
      : popup(
          "离开对局",
          '<p>离开会立即认输，其他玩家将继续比赛。</p><button data-op="leave" class="gold">确认离开</button>',
        )
  if (op === "report") return report()
  if (op === "edict")
    return popup(
      edicts[state.edict][0],
      "<p>" +
        edicts[state.edict][1] +
        "。每位见习生均可获得。第 13 回合起奖励翻倍。</p>",
    )
  if (op === "emotes")
    return popup(
      "向大家打招呼",
      `<div class="halves">${emotions.map((v, i) => `<button data-emote="${i}">${v}</button>`).join("")}</div>`,
    )
  if (op === "rates")
    return popup(
      "商店概率",
      odds
        .slice(2)
        .map(
          (row, i) =>
            `<p>Lv.${i + 3}　${row.map((v, j) => `<span style="color:${rarity[j + 1]}">${j + 1}费 ${v}%</span>`).join("　")}</p>`,
        )
        .join(""),
    )
  if (d.unit != null) {
    const u = units[+d.unit]
    return popup(
      u.name,
      `<article>${face(u.id)}<p>${description(u)}</p></article>${traitInfo(u.clan)}${traitInfo(10 + u.role)}`,
    )
  }
  if (d.pos != null && canPlay()) return place(+d.pos)
  if (d.gear != null) {
    gear = gear === +d.gear ? null : +d.gear
    selected = null
    return render()
  }
  for (const action of ["buy", "boon", "draft", "watch", "emote", "vote"]) {
    if (d[action] != null) {
      if (action === "emote" || action === "vote") dialog.close()
      selected = gear = null
      return send({ op: action, i: +d[action] })
    }
  }
  if (op) {
    send({ op: op === "fill" ? "start" : op, i: selected, fill: op === "fill" })
    selected = gear = null
  }
})
main.ondragstart = (e) => {
  const tile = e.target.closest("[data-pos]")
  if (!tile || !canPlay()) return
  e.dataTransfer.setData("text/plain", tile.dataset.pos)
}
main.ondragover = (e) => {
  if (e.target.closest("[data-pos]")) e.preventDefault()
}
main.ondrop = (e) => {
  const tile = e.target.closest("[data-pos]")
  if (!tile || !canPlay() || +tile.dataset.pos < 0) return
  e.preventDefault()
  const i = +e.dataTransfer.getData("text/plain")
  if (Number.isInteger(i)) send({ op: "move", i, to: +tile.dataset.pos })
  selected = gear = null
}
connect()

function ballot() {
  if (world && state.vote != null)
    return `<button class="voted" data-op="revote">${icon("star", 15)} ${edicts[state.vote][0]} · 改票</button>`
  return `<div class="ballot"><b>第十三响 · 投票选择本局钟声</b><div>${edicts.map(([name, desc], i) => `<button data-vote="${i}" class="${state.vote === i ? "chosen" : ""}" ${canPlay() ? "" : "disabled"}>${state.vote === i ? "✓ " : ""}${name}<small>${desc}</small></button>`).join("")}</div></div>`
}
function report() {
  const f = state.fight
  if (!f) return
  const max = Math.max(1, ...f.fighters.map((u) => u.damage))
  const rows = [f.side, 1 - f.side]
    .map((side, i) => {
      const group = f.fighters
        .filter((u) => u.side === side)
        .sort((a, b) => b.damage - a.damage)
      return `<h3>${safe(i ? state.opponent.name : state.players[state.watch].name)} · ${group.reduce((s, x) => s + x.damage, 0)} 伤害</h3>${group.map((u) => `<div class="report">${face(u.id)}<div><b>${units[u.id].name} ${"★".repeat(u.star)}</b><small>承伤 ${u.tanked} · 治疗 ${u.healing}</small><i style="width:${(100 * u.damage) / max}%"></i></div><b>${u.damage}</b></div>`).join("")}`
    })
    .join("")
  if (dialog.open && dialog.dataset.report)
    dialog.querySelector(".content").innerHTML = rows
  else popup("战斗统计 · 第 " + state.round + " 回合", rows)
  dialog.dataset.report = "1"
}
