import * as T from "three"
import { character, pose } from "./cast.js"
import { island, cell, slot } from "./island.js"
import { v, pi, tau, random, texture, group } from "./mesh.js"
import { Magic } from "./magic.js"
import { battle, step } from "../combat.js"
import { units, fxColors } from "../public/units.js"

const clamp = (x, low = 0, high = 1) => Math.max(low, Math.min(high, x))
const smooth = (x) => x * x * (3 - 2 * x)
const clock = () => performance.now() * 0.001
const trialSpeed = 0.58
const starScale = [1, 0.8, 0.885, 0.985]
const xyz = (point, y) => point.clone().add(v(0, y, 0))

function sky() {
  return texture(1024, (c, n) => {
    const rng = random(8798)
    const grad = c.createLinearGradient(0, 0, 0, n)
    for (const [p, s] of [
      [0, "#314082"],
      [0.25, "#7c82d6"],
      [0.48, "#efa9c0"],
      [0.65, "#8477c5"],
      [1, "#172957"],
    ])
      grad.addColorStop(p, s)
    c.fillStyle = grad
    c.fillRect(0, 0, n, n)
    for (let j = 0; j < 70; j++) {
      const x = rng() * n,
        y = n * (0.26 + rng() * 0.65)
      const g = c.createRadialGradient(x, y, 0, x, y, 161)
      g.addColorStop(0, "#d5e1ff3a")
      g.addColorStop(1, "#c5aff200")
      c.fillStyle = g
      c.fillRect(x - 162, y - 162, 324, 324)
    }
    for (let j = 0; j < 480; j++) {
      c.fillStyle = j % 2 ? "#fffff9b4" : "#e2eaf677"
      c.beginPath()
      c.arc(rng() * n, rng() * n, rng() ** 4 * 1.22 + 0.3, 0, tau)
      c.fill()
    }
  })
}
function lights(scene, renderer, fancy) {
  const sun = new T.DirectionalLight(0xffe9c1, 2.08)
  sun.position.set(-6, 10, 5)
  const rim = new T.DirectionalLight(0xffcdde, 1.54)
  rim.position.set(3, 3, -8)
  scene.add(new T.HemisphereLight(0xe9f2ff, 0xb796ed, 1.79), sun, rim)
  if (fancy) {
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    sun.castShadow = true
    Object.assign(sun.shadow.camera, {
      top: 7,
      bottom: -7,
      left: -9,
      right: 9,
      near: 0.2,
      far: 32,
    })
    sun.shadow.mapSize.set(1536, 1536)
    sun.shadow.normalBias = 0.031
    sun.shadow.bias = -0.00065
    sun.shadow.radius = 2
    sun.shadow.intensity = 0.6
  }
}
function guide(scene) {
  const tiles = []
  const hex = new T.CircleGeometry(0.85, 6, pi / 6)
  const outline = new T.RingGeometry(0.82, 0.848, 6, 1, pi / 6)
  const mat = (color, opacity) =>
    new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: T.DoubleSide,
    })
  for (let i = 0; i < 30; i++) {
    const g = group(scene)
    g.position.copy(slot(i))
    g.position.y = 0.034
    g.rotation.x = -pi / 2
    g.scale.y = 0.878
    if (i >= 21) g.scale.setScalar(0.69)
    const border = new T.Mesh(outline, mat(0xd7fff9, 0.52)),
      fill = new T.Mesh(hex, mat(0x74ebfc, 0.08))
    g.add(border, fill)
    tiles.push({ g, border, fill })
  }
  return (prep, pick, over, drag) => {
    for (const [i, { g, border, fill }] of tiles.entries()) {
      const hot = over === i,
        selected = pick === i
      g.visible = prep && (i < 21 || selected || drag || hot)
      const col = selected ? 0xffce58 : hot ? 0xcaffee : 0x94faff
      border.material.color.setHex(col)
      fill.material.color.setHex(col)
      border.material.opacity = selected || hot ? 1 : drag || pick != null ? 0.79 : 0.32
      fill.material.opacity = selected ? 0.56 : hot ? 0.38 : drag ? 0.17 : 0.044
    }
  }
}

function team(ids, stars, positions) {
  return {
    boons: [],
    board: ids.map((id, i) => ({ id, pos: positions[i], star: stars[i] || 1, gear: [] })),
  }
}
// The menu also runs actual pathfinding and skills locally, without occupying a room.
function exhibition(which) {
  const rows = [
    [
      [2, 6, 35, 17, 56],
      [38, 21, 45, 53, 58],
    ],
    [
      [7, 1, 37, 59, 12],
      [55, 13, 16, 5, 40],
    ],
    [
      [19, 28, 32, 3, 11],
      [42, 14, 41, 23, 50],
    ],
  ][which % 3]
  const f = battle(
    team(rows[0], [2, 2, 1, 1, 1], [2, 8, 11, 17, 4]),
    team(rows[1], [2, 1, 2, 1, 1], [4, 10, 2, 8, 12]),
  )
  for (const u of f.fighters) {
    u.mana = (u.key * 23 + 33) % units[u.id].mana
    u.hp = u.max = Math.ceil(u.max * 1.27)
  }
  f.side = 0
  return f
}
export class Realm {
  constructor(input, audio) {
    this.audio = audio
    this.input = input
    this.view = document.querySelector("#view")
    this.overlay = document.querySelector("#labels")
    this.ctx = this.overlay.getContext("2d")
    const gl = this.view.getContext("webgl2", {
      alpha: false,
      antialias: false,
      powerPreference: "high-performance",
    })
    if (!gl) throw Error("WebGL 2 unavailable")
    const driver = gl.getExtension("WEBGL_debug_renderer_info")
    const software =
      driver && /swiftshader|llvmpipe/i.test(gl.getParameter(driver.UNMASKED_RENDERER_WEBGL))
    this.renderer = new T.WebGLRenderer({
      canvas: this.view,
      context: gl,
      alpha: false,
      antialias: false,
    })
    this.view.dataset.engine = "Three.js " + T.REVISION
    this.software = software
    this.maxRatio = software ? 0.82 : 1.72
    this.camera = new T.PerspectiveCamera(31, 1, 0.15, 98)
    this.scene = new T.Scene()
    this.scene.background = sky()
    this.scene.fog = new T.FogExp2(0xa5b6ff, 0.018)
    lights(this.scene, this.renderer, !software)
    if (software) {
      this.landscape = new T.Scene()
      this.landscape.background = this.scene.background
      this.landscape.fog = this.scene.fog
      lights(this.landscape, this.renderer, false)
      this.plate = new T.WebGLRenderTarget(1, 1, { colorSpace: T.SRGBColorSpace })
      this.scene.background = this.plate.texture
    }
    this.garden = island(this.landscape || this.scene, this.scene)
    this.guide = guide(this.scene)
    this.actors = new Map()
    this.text = []
    this.magic = new Magic(this.scene, (p, text, color, type, dt) =>
      this.text.push({
        p,
        text,
        color,
        type,
        start: this.magic.now + dt,
        x: (Math.random() - 0.5) * 0.56,
      }),
    )
    this.magic.now = clock()
    this.mode = "idle"
    this.serial = 0
    this.angle = 0
    this.zoom = 1
    this.elev = 0
    this.hover = null
    this.pointerEvents()
    this.resize()
    window.addEventListener("resize", () => this.resize())
    this.view.addEventListener("webglcontextlost", (e) => {
      e.preventDefault()
      this.lost = true
    })
    this.view.addEventListener("webglcontextrestored", () => {
      this.lost = false
      this.resize()
    })
    this.last = clock()
    this.loop = () => {
      requestAnimationFrame(this.loop)
      const t = clock()
      if (this.lost || document.hidden || t - this.last < 0.014) return
      const dt = Math.min(0.16, t - this.last)
      this.last = t
      const speed = this.mode === "trial" ? trialSpeed : 1
      this.frame(t * speed, dt * speed)
    }
    requestAnimationFrame(this.loop)
  }
  resize() {
    this.w = this.view.clientWidth || innerWidth
    this.h = this.view.clientHeight || innerHeight
    this.ratio = Math.min(devicePixelRatio, 2)
    this.renderer.setPixelRatio(
      Math.min(
        devicePixelRatio,
        this.maxRatio,
        Math.sqrt((this.software ? 514000 : 2550000) / (this.w * this.h)),
      ),
    )
    this.renderer.setSize(this.w, this.h, false)
    this.plate?.setSize(this.view.width, this.view.height)
    this.plateKey = null
    this.overlay.width = this.w * this.ratio
    this.overlay.height = this.h * this.ratio
    this.ctx.setTransform(this.ratio, 0, 0, this.ratio, 0, 0)
    this.positionCamera(clock())
  }
  positionCamera(t) {
    const { camera, w, h, mode } = this
    const tall = w / h < 0.92
    let theta = this.angle,
      tilt = 0.901 + this.elev,
      cx = w / 2,
      cy = h * 0.48,
      per,
      aim = v()
    if (mode === "demo" || mode === "idle") {
      theta += -0.43 + (this.software ? 0 : Math.sin(t * 0.158) * 0.09)
      tilt = 0.61 + this.elev
      per = tall ? Math.min(w / 9.6, (h * 0.4) / 6.4) : Math.min((w * 0.71) / 10.9, h / 7.88)
      cx = tall ? w * 0.5 : w * 0.347
      cy = tall ? h * 0.278 : h * 0.493
      aim.y = 0.42
    } else if (mode === "trial") {
      theta += -0.207
      tilt = 0.389 + this.elev
      cx = tall ? w * 0.49 : w * 0.36
      cy = tall ? h * 0.31 : h * 0.484
      per = tall ? Math.min(w / 5.69, h / 9.6) : Math.min((w * 0.7) / 5.82, h / 4.88)
      aim.y = 0.98
    } else {
      const small = h < 550
      const top = tall ? h * 0.205 : small ? 44 : Math.min(88, h * 0.11)
      const bottom = tall ? h * 0.325 : small ? h * 0.263 : clamp(h * 0.222, 128, 204)
      const usable = h - top - bottom
      per = Math.min((w * (tall ? 0.985 : small ? 0.8 : 0.769)) / 12.76, usable / 7.99)
      cy = top + usable * 0.421
      tilt = (tall ? 1.06 : small ? 0.831 : 0.936) + this.elev
    }
    tilt = clamp(tilt, 0.23, 1.32)
    const dist = h / (2 * per * this.zoom * Math.tan((camera.fov * pi) / 360))
    this.scene.fog.density = 0.184 / dist
    this.per = per * this.zoom
    const shake = this.magic.motion && !this.software ? Math.min(3, this.magic.flash * 2) : 0
    camera.position
      .set(
        dist * Math.cos(tilt) * Math.sin(theta),
        dist * Math.sin(tilt),
        dist * Math.cos(tilt) * Math.cos(theta),
      )
      .add(aim)
    camera.aspect = w / h
    camera.lookAt(aim)
    camera.setViewOffset(
      w,
      h,
      w / 2 - cx + shake * Math.cos(t * 62),
      h / 2 - cy + shake * Math.sin(t * 43),
      w,
      h,
    )
    camera.updateMatrixWorld()
  }
  home() {
    if (this.mode === "demo") return
    this.mode = "demo"
    this.resetCamera()
    this.reset()
    this.showTime = 0
    this.demo = null
  }
  resetCamera() {
    this.angle = 0
    this.elev = 0
    this.zoom = 1
    this.positionCamera(clock())
  }
  reset() {
    this.magic.clear()
    this.text = []
    for (const rig of this.actors.values()) this.remove(rig)
    this.actors.clear()
    this.select = this.hover = this.drag = null
    this.stamp = null
    this.state = null
    this.draggable = false
  }
  remove(r) {
    r.shield?.material.dispose()
    r.root.removeFromParent()
  }
  actor(key, id, star, point, enemy, bench = false, pet = false) {
    let r = this.actors.get(key)
    if (r && (r.id !== id || r.star !== star)) {
      this.remove(r)
      r = null
    }
    const now = this.magic.now
    if (!r) {
      r = character(id, star)
      this.actors.set(key, r)
      this.scene.add(r.root)
      r.root.position.copy(point)
      r.spawn = now
      r.destination = point.clone()
      r.from = point.clone()
      r.direction = enemy ? -0.21 : 0.16
      r.root.rotation.y = r.direction
      r.moveTime = -2
      r.hurt = -2
      if (this.mode === "game" && !pet && !enemy && !this.state?.fight) {
        this.magic.circle(xyz(point, 0.05), star > 1 ? 0xffd542 : r.color, 0.94, 0, 0.51)
        this.magic.burst(point, r.color, star > 1 ? 24 : 10, 0.71)
      }
    }
    r.enemy = enemy
    r.bench = bench
    r.pet = pet
    r.size = pet ? 0.77 : bench ? 0.632 : starScale[star] * (this.mode === "demo" ? 1.09 : 1)
    if (!point.equals(r.destination)) {
      r.from.copy(r.root.position)
      r.moveTime = now
      r.destination.copy(point)
      r.direction = Math.atan2(point.x - r.from.x, point.z - r.from.z)
    }
    return r
  }
  prune(active) {
    for (const [key, r] of this.actors)
      if (!active.has(key)) {
        this.remove(r)
        this.actors.delete(key)
      }
  }
  demoStep(t) {
    if (t < this.showTime) return
    if (
      !this.demo ||
      this.demo.winner !== null ||
      this.demo.tick >= 17 ||
      this.demo.fighters.filter((u) => u.hp > 0).length <= 5
    ) {
      this.reset()
      this.demo = exhibition(this.serial++)
      this.showTime = t + 0.97
    } else {
      step(this.demo)
      this.showTime = t + 0.755
    }
    this.sync({ fight: this.demo, phase: "battle", round: this.serial, watch: 0, board: [] })
  }
  match(data, selection) {
    if (this.mode !== "game") {
      this.mode = "game"
      this.reset()
      this.resetCamera()
    }
    this.select = selection
    this.sync(data)
  }
  sync(s) {
    const f = s.fight,
      old = this.state
    const now = (this.magic.now = clock())
    const active = new Set()
    const add = (key, ...args) => {
      active.add(key)
      return this.actor(key, ...args)
    }
    const mirror = (p) => (f?.side ? 41 - p : p)
    const flip = s.round !== old?.round || s.watch !== old?.watch
    if (flip && old) this.reset()
    this.state = s
    const member = s.players?.[s.watch]
    this.draggable = !!(
      member &&
      s.phase === "prep" &&
      !member.ready &&
      s.watch === s.me &&
      !member.rank
    )
    if (!this.draggable) this.drag = null
    if (f) {
      for (const u of f.fighters) {
        const enemy = u.side !== f.side
        const r = add(u.key, u.id, u.star, cell(mirror(u.pos)), enemy)
        this.status(r, u)
        if (!r.aimed) {
          r.direction = enemy ? 0.14 : pi - 0.14
          r.aimed = true
        }
        if (!u.hp && !r.death) {
          r.death = now + 0.28
          this.magic.burst(xyz(r.destination, 0.7), enemy ? 0xff8a8a : 0x91dfff, 19, 0.96, 0.31)
          this.magic.ray(r.destination, xyz(r.destination, 2.36), r.color, 0.11, 0.28, 0.5)
        }
      }
      const tag = [s.round, s.watch, f.tick].join(":")
      if (this.stamp !== tag) {
        this.stamp = tag
        this.attack(f)
      }
    } else {
      for (const u of s.scout?.board || s.preview || []) {
        const r = add("e" + u.pos, u.id, u.star, cell(20 - u.pos), true)
        this.status(r, u)
      }
    }
    for (const u of s.board) {
      if (f && u.pos < 21) continue
      const r = add("p" + u.pos, u.id, u.star, slot(u.pos), false, u.pos >= 21)
      this.status(r, u)
      r.direction = 0.12 * Math.sin(u.pos * 7)
    }
    if (member) {
      const pet = add("localPet", 60 + member.pet, 1, v(-5.18, 0, 1.31), false, false, true)
      pet.direction = 0.84
      pet.name = member.name
      const opponent = s.players[s.opponent?.seat]
      if (opponent) {
        const other = add("otherPet", 60 + opponent.pet, 1, v(5.1, 0, -1.39), true, false, true)
        other.direction = -0.99
        other.name = opponent.name
      }
      if (old?.phase !== s.phase && s.phase === "portal") {
        this.magic.gate(member.fx, v())
        for (const u of f?.fighters || []) {
          const r = this.actors.get(u.key)
          r.arrival = now + 0.24 + (u.key % 6) * 0.072
          this.magic.circle(xyz(r.destination, 0.077), fxColors[member.fx], 0.76, 0.65, 0.71)
        }
      }
      if (old?.phase !== s.phase && s.phase === "result" && f) {
        const won = f.winner === f.side
        const winner = won ? member : opponent
        const target = won ? this.actors.get("otherPet") : pet
        this.magic.gate(winner?.fx ?? 2, target?.destination ?? v(0, 0, -1.75), true)
        if (target && f.winner !== -1) target.hurt = now + 0.29
      }
    }
    this.prune(active)
    this.view.dataset.phase = s.phase
    this.view.dataset.fighters =
      f?.fighters.filter((u) => u.hp > 0).length ?? s.board.filter((u) => u.pos < 21).length
  }
  status(r, u) {
    r.data = u
    const protectedBy = u.stun ? 0x77faff : u.shield ? 0x64caff : 0
    if (protectedBy) {
      if (!r.shield) r.shield = this.magic.shield(r.root, protectedBy)
      r.shield.material.color.setHex(protectedBy)
      r.shield.material.opacity = u.stun ? 0.51 : 0.232
    }
    if (r.shield) r.shield.visible = !!protectedBy
  }
  attack(f) {
    const attackers = new Set(),
      cues = []
    for (const e of f.events) {
      const h = this.actors.get(e.source),
        r = this.actors.get(e.target)
      if (!r || !h) continue
      const first = e.heal == null && !attackers.has(e.source)
      if (first) {
        attackers.add(e.source)
        h.action = { start: this.magic.now, cast: e.cast }
      }
      const a = h.destination,
        b = r.destination
      if (first && h !== r) h.direction = Math.atan2(b.x - a.x, b.z - a.z)
      const hit = this.magic.strike(e, h, a, b, first)
      if (e.heal == null) r.hurt = this.magic.now + hit
      if (first && this.mode !== "demo") {
        cues.push({
          id: h.id,
          star: h.star,
          cast: e.cast,
          crit: e.crit,
          hit: this.mode === "trial" ? hit / trialSpeed : hit,
        })
      }
    }
    if (cues.length) this.audio(cues)
  }
  trial(id, star, multi = false) {
    if (this.mode !== "trial") this.resetCamera()
    this.mode = "trial"
    this.reset()
    this.magic.now = clock() * trialSpeed
    this.trialId = id
    this.trialStar = star
    const hero = this.actor(0, id, star, v(-1.12, 0, 0.21), false)
    hero.size = 1.285 + 0.055 * star
    hero.direction = 0.12
    const points = multi
      ? [v(0.78, 0, -0.15), v(1.56, 0, 1.13), v(1.74, 0, -1.43)]
      : [v(1.42, 0, -0.34)]
    this.trialPositions = multi ? [3, 2, 11] : [3]
    points.forEach((p, i) => {
      const target = this.actor(10 + i, 14, 1, p, true)
      target.size = multi ? 0.708 : 0.91
      target.direction = -0.97
      target.root.rotation.y = target.direction
    })
    this.nextTrial = this.magic.now + 1.1
    this.trialCount = 0
    this.basicCount = 0
    this.view.dataset.phase = "trial"
    this.view.dataset.unit = id
    this.view.dataset.star = star
  }
  perform(cast) {
    if (this.mode !== "trial") return
    const t = (this.magic.now = clock() * trialSpeed)
    const id = this.trialId
    const f = battle(
      team([id], [this.trialStar], [3]),
      team(
        this.trialPositions.map(() => 14),
        [],
        this.trialPositions,
      ),
    )
    const [a, ...foes] = f.fighters
    for (const b of foes) {
      b.hp = b.max = 15000
      b.stun = 1
    }
    a.mana = cast ? units[id].mana : 0
    this.trialCount++
    a.attacks = this.basicCount
    if (!cast) this.basicCount++
    if (units[id].pattern === "balm" || units[id].effect === "heal")
      a.hp = Math.round(a.max * 0.69)
    step(f, () => 0.7)
    for (const u of f.fighters) {
      const rig = this.actors.get(u.key)
      this.status(rig, u)
      // The target is reset for each demonstration. Keep temporary shields visible.
      rig.data = null
    }
    this.attack(f)
    this.nextTrial = t + 2.1
  }
  audition(kind, id, fx) {
    this.home()
    this.reset()
    this.demo = null
    this.showTime = clock() + 2.24
    const pet = this.actor("pet", 60 + id, 1, v(), false, false, true)
    pet.size = 1.67
    this.magic.gate(fx, v(), kind === "ko")
  }
  frame(t, dt) {
    if (this.mode === "demo") this.demoStep(t)
    if (this.mode === "trial" && t > this.nextTrial) this.perform(this.trialCount % 2 === 0)
    this.positionCamera(t)
    this.garden(t)
    this.guide(this.draggable, this.select, this.hover, this.drag?.moving)
    this.magic.tick(t)
    this.ctx.clearRect(0, 0, this.w, this.h)
    for (const r of this.actors.values()) {
      const { root, data } = r
      const walk = clamp((t - r.moveTime) / 0.362)
      root.position.lerpVectors(r.from, r.destination, smooth(walk))
      const flinch = clamp(1 - Math.abs(t - r.hurt - 0.062) * 9)
      const action =
        r.action && t - r.action.start < 0.477
          ? { cast: r.action.cast, progress: clamp((t - r.action.start) / 0.477) }
          : null
      if (this.mode === "trial" && r.id === this.trialId && !r.enemy && !action)
        r.direction = 0.09 + Math.sin(t * 0.63) * 0.18
      const delta = r.direction - root.rotation.y
      root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 16))
      pose(r, t, 1 - walk, action, flinch, data?.stun)
      let scale = r.size
      if (this.magic.motion && t - r.spawn < 0.3)
        scale *= Math.min(1, (t - r.spawn) * 5) + 0.16 * Math.sin(((t - r.spawn) * pi) / 0.3)
      if (r.arrival && this.magic.motion) {
        const k = clamp((t - r.arrival) / 0.77)
        if (k < 1) {
          root.position.multiplyScalar(smooth(k))
          root.position.y += Math.sin(k * pi) * 1.41
          scale *= k
        }
      }
      if (r.death) {
        const k = clamp((t - r.death) / 0.41)
        root.position.y += k * 0.73
        r.body.rotation.x -= 1.85 * k
        scale *= 1 - k
      }
      if (this.drag?.moving && r === this.drag.rig) {
        root.position.copy(this.drag.pos)
        root.position.y = 0.47
        scale *= 1.19
      } else if (this.select != null && this.actors.get("p" + this.select) === r) {
        root.position.y += 0.085 + Math.sin(t * 5) * 0.034
        scale *= 1.09
      }
      root.scale.setScalar(Math.max(0.0001, scale))
      root.visible = scale > 0.015
      if (r.pet) r.body.position.y += 0.056 + 0.036 * Math.sin(t * 3)
      if (data && root.visible && !r.bench && scale > 0.46 && (!r.death || r.death > t))
        this.health(r)
    }
    this.floatText(t)
    // Cache the static pass on CPU WebGL. Reproject the whole island on every camera change.
    if (this.landscape) {
      const key = [this.mode, this.angle, this.elev, this.zoom].join(":")
      if (key !== this.plateKey) {
        this.renderer.setRenderTarget(this.plate)
        this.renderer.render(this.landscape, this.camera)
        this.renderer.setRenderTarget(null)
        this.plateKey = key
      }
    }
    this.renderer.render(this.scene, this.camera)
  }
  project(p) {
    const a = p.clone().project(this.camera)
    return [(a.x + 1) * this.w * 0.5, (1 - a.y) * this.h * 0.5]
  }
  health(r) {
    const u = r.data,
      c = this.ctx
    const [x, y] = this.project(
      xyz(r.root.position, r.size * (r.ornament === "hat" ? 2.47 : 2.22)),
    )
    const w = clamp(this.per * 0.85, 25, 74),
      h = clamp(w * 0.096, 3, 6)
    c.save()
    c.translate(Math.round(x), Math.round(y))
    c.fillStyle = "#10142b"
    c.fillRect(-w / 2 - 1, -1, w + 2, h + 4.6)
    const hp = u.max ? clamp(u.hp / u.max) : 1
    c.fillStyle = r.enemy ? "#ff5664" : "#56eeaa"
    c.fillRect(-w / 2, 0, w * hp, h)
    c.fillStyle = r.enemy ? "#ffcbc6" : "#c9ffbd"
    c.fillRect(-w / 2, 0, w * hp, 1)
    c.fillStyle = "#1d2449aa"
    for (let j = 1; j < 5; j++) c.fillRect(-w / 2 + (w * j) / 5, 0, 1, h)
    c.fillStyle = "#45b6ff"
    c.fillRect(-w / 2, h + 1, (w * (u.mana || 0)) / units[u.id].mana, 1.8)
    if (u.shield) {
      c.fillStyle = "#f4f5ff"
      c.fillRect(-w / 2, -2, w * clamp(u.shield / u.max), 2)
    }
    c.textAlign = "center"
    const size = clamp(w * 0.21, 9, 14)
    c.font = "bold " + size + "px sans-serif"
    c.lineWidth = 2.6
    c.strokeStyle = "#13152d"
    const txt = (u.stun ? "❄ " : u.marked ? "◆ " : "") + "★".repeat(u.star)
    const left = -w / 2 - size * 0.69
    c.strokeText(txt, u.star === 1 ? left : 0, u.star === 1 ? h + 1 : -2)
    c.fillStyle = ["", "#ffefbe", "#d5faff", "#ffda43"][u.star]
    c.fillText(txt, u.star === 1 ? left : 0, u.star === 1 ? h + 1 : -2)
    if (u.gear?.length) {
      c.fillStyle = "#ffe093"
      c.fillText("◆".repeat(u.gear.length), 0, size + h + 2)
    }
    c.restore()
  }
  floatText(t) {
    const c = this.ctx
    c.textAlign = "center"
    c.lineJoin = "round"
    const placed = []
    this.text = this.text.filter(({ p, text, color, type, start, x }) => {
      const skill = type === "skill",
        a = (t - start) / (skill ? 0.88 : 0.592)
      if (a >= 1) return false
      if (a < 0) return true
      let [left, top] = this.project(
        p.clone().add(v(x + Math.sin(a * 2) * x, a * 0.92 + (skill ? 1.14 : 0.32), 0)),
      )
      const size =
        clamp(
          this.per * (skill ? 0.21 : type === "hit" ? 0.245 : 0.33),
          skill ? 11 : 13,
          skill ? 19 : 29,
        ) *
        (1 + 0.19 * Math.sin(pi * Math.min(1, a * 4)))
      c.globalAlpha = clamp((1 - a) * 3)
      c.font = "900 " + size + "px system-ui,sans-serif"
      const width = c.measureText(text).width * 0.5 + 3
      left = clamp(left, width, this.w - width)
      for (
        let j = 0;
        j < 5 &&
        placed.some(
          (box) => Math.abs(box.x - left) < box.w + width && Math.abs(box.y - top) < size * 0.88,
        );
        j++
      )
        top -= size
      placed.push({ x: left, y: top, w: width })
      c.lineWidth = skill ? 4 : 3.3
      c.strokeStyle = "#201326"
      c.strokeText(text, left, top)
      c.fillStyle = color
      c.fillText(text, left, top)
      c.globalAlpha = 1
      return true
    })
  }
  pointerEvents() {
    const el = this.view,
      ray = new T.Raycaster(),
      ground = new T.Plane(v(0, 1, 0), 0)
    const point = (e) => {
      ray.setFromCamera(
        new T.Vector2((e.clientX / this.w) * 2 - 1, 1 - (e.clientY / this.h) * 2),
        this.camera,
      )
      return ray.ray.intersectPlane(ground, v())
    }
    const tile = (p, useModels = false) => {
      if (!this.draggable || !p) return null
      if (useModels) {
        const pickable = []
        for (const [key, rig] of this.actors) {
          if (!String(key).startsWith("p")) continue
          const sphere = new T.Sphere(xyz(rig.root.position, rig.size * 0.92), rig.size * 0.51)
          const hit = ray.ray.intersectSphere(sphere, v())
          if (hit) pickable.push([hit.distanceTo(this.camera.position), +key.substring(1)])
        }
        if (pickable.length) return pickable.sort((a, b) => a[0] - b[0])[0][1]
      }
      let d = 0.9,
        closest = null
      for (let i = 0; i < 30; i++) {
        const r = p.distanceTo(slot(i))
        if (r < d) {
          d = r
          closest = i
        }
      }
      return closest
    }
    el.addEventListener("contextmenu", (e) => e.preventDefault())
    el.addEventListener("pointerdown", (e) => {
      if (this.drag) return
      const pos = point(e)
      const idx = tile(pos, true)
      el.setPointerCapture(e.pointerId)
      const rig = this.actors.get("p" + idx)
      this.drag = {
        ptr: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        idx,
        pos,
        rig,
        moving: false,
        orbit: e.button === 2 || !this.draggable || idx == null,
        angle: this.angle,
        elev: this.elev,
      }
    })
    el.addEventListener("pointermove", (e) => {
      const d = this.drag,
        p = point(e)
      if (!d) {
        this.hover = tile(p, true)
        return
      }
      if (d.ptr !== e.pointerId || !p) return
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (Math.abs(dx) + Math.abs(dy) > 6) d.moving = true
      if (d.orbit && d.moving) {
        this.angle = d.angle - (dx / this.w) * 3.72
        this.elev = clamp(d.elev + (dy / this.h) * 1.21, -0.58, 0.57)
      } else if (d.rig && d.moving) {
        d.pos = p
        this.hover = tile(p)
      }
    })
    el.addEventListener("pointerup", (e) => {
      const d = this.drag
      if (!d || d.ptr !== e.pointerId) return
      const to = tile(point(e))
      this.drag = null
      this.hover = null
      if (d.orbit) {
        if (!d.moving && e.button === 0) {
          const hit = [...this.actors.values()]
            .filter(
              (r) =>
                r.root.visible &&
                r.id < 60 &&
                ray.ray.intersectsSphere(
                  new T.Sphere(xyz(r.root.position, r.size * 0.89), r.size * 0.61),
                ),
            )
            .sort(
              (a, b) =>
                a.root.position.distanceTo(this.camera.position) -
                b.root.position.distanceTo(this.camera.position),
            )[0]
          if (hit && this.mode !== "trial") this.input("inspect", hit.id)
        }
        return
      }
      if (!this.draggable) return
      if (d.moving && d.rig && to != null && to !== d.idx) this.input("move", d.idx, to)
      else if (!d.moving && d.idx != null) this.input("place", d.idx)
    })
    el.addEventListener("pointercancel", () => {
      this.drag = null
      this.hover = null
    })
    el.addEventListener("pointerleave", () => {
      this.hover = null
    })
    el.addEventListener(
      "wheel",
      (e) => {
        e.preventDefault()
        this.zoom = clamp(this.zoom * Math.exp(-e.deltaY * 0.00089), 0.81, 1.69)
      },
      { passive: false },
    )
    el.addEventListener("dblclick", () => this.resetCamera())
  }
}
