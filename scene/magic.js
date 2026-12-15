import * as T from "three"
import {
  pi,
  tau,
  v,
  group,
  ball,
  block,
  rod,
  band,
  gem,
  plume,
  seal,
  unlit,
  glowMap,
  mix,
} from "./mesh.js"
import { units, ascension, fxColors } from "../public/units.js"
import { look } from "./cast.js"

const white = 0xfffbde,
  gold = 0xffbb32,
  mint = 0x5cffb5
const shapes = new Map()
const flat = new T.PlaneGeometry(1, 1)
const dot = new T.OctahedronGeometry(1)
const ringGeometry = new T.RingGeometry(0.957, 1, 56)
const shellGeometry = new T.SphereGeometry(1, 18, 12)
const strokeGeometry = new T.CylinderGeometry(1, 1, 1, 6)
const axis = v(0, 1, 0)
const clamp = (x) => Math.max(0, Math.min(1, x))
const pulse = (k) => Math.sin(k * pi)
const ease = (k) => 1 - (1 - k) ** 3

// Solid, coloured silhouettes. The same motif is repeated on the summoning seal.
export function glyphShape(key, element) {
  const index = key + element
  if (shapes.has(index)) return shapes.get(index)
  const g = group(),
    c = element,
    d = mix(c, white, 0.45)
  const around = (n, fn) => {
    for (let i = 0; i < n; i++)
      fn(Math.sin((tau * i) / n), Math.cos((tau * i) / n), (tau * i) / n, i)
  }
  switch (key) {
    case "page":
      block(g, white, 0, 0, 0, 1.64, 1.2, 0.16)
      for (const s of [-1, 1]) rod(g, c, [s * 0.81, 0.56, 0.09], [0, -0.11, 0.1], 0.068)
      gem(g, c, 0, -0.09, 0.1, 0.23, 0.27, 0.15)
      break
    case "crest":
      gem(g, c, 0, 0, 0, 0.85, 1.22, 0.34)
      gem(g, white, 0, 0.02, 0.21, 0.47, 0.89, 0.16)
      for (const s of [-1, 1]) gem(g, gold, 0.53 * s, 0.23, 0.04, 0.33, 0.67, 0.21, -0.48 * s)
      break
    case "claw":
    case "fang":
      for (let j = -1; j < 2; j++)
        plume(
          g,
          j ? c : white,
          [j * 0.4, -1, 0],
          [j * 0.4 + 0.6, 0.4, 0],
          [j * 0.4 + 0.18, 1.36, 0],
          key === "fang" ? 0.23 : 0.13,
        )
      break
    case "drop":
    case "leaf":
    case "feather":
    case "branch":
      plume(
        g,
        c,
        [-0.33, -0.89, 0],
        [-0.21, 0.27, 0],
        [0.79, 1.13, 0],
        key === "feather" ? 0.27 : 0.52,
      )
      if (key === "drop") ball(g, d, -0.19, -0.5, 0, 0.43)
      else rod(g, white, [-0.45, -1, 0.11], [0.52, 0.78, 0.13], 0.081, 0.017)
      if (key !== "leaf" && key !== "drop")
        for (let j = 0; j < 4; j++)
          plume(
            g,
            d,
            [-0.26 + j * 0.13, -0.66 + j * 0.27, 0],
            [-0.38, 0.25 * j, 0],
            [-0.73 + 0.26 * j, 0.21 + j * 0.31, 0],
            0.13,
          )
      break
    case "flower":
      around(6, (x, y, a, i) => {
        ball(g, i % 2 ? c : d, 0.56 * x, 0.56 * y, 0, 0.31, 0.59, 0.21, 8).r.z = -a
      })
      ball(g, gold, 0, 0, 0.2, 0.32)
      break
    case "ring":
    case "moon":
    case "wave":
    case "lens":
      band(
        g,
        d,
        0,
        0,
        0,
        0.85,
        key === "moon" ? 0.22 : 0.133,
        0,
        0,
        0.62,
        key === "moon" ? 4.38 : tau,
      )
      if (key === "lens") rod(g, gold, [0.49, -0.49, 0], [1.08, -1.08, 0], 0.118)
      else if (key === "wave") band(g, white, 0.25, 0.04, 0, 0.52, 0.13, 0, 0, 0, 4.82)
      else gem(g, c, 0.15, 0.1, 0, 0.27, 0.51)
      break
    case "snow":
      around(6, (x, y, a) => {
        gem(g, c, x * 0.53, y * 0.53, 0, 0.14, 0.62, 0.13, -a)
        gem(g, white, x * 0.74, y * 0.74, 0, 0.27, 0.166, 0.12, -a)
      })
      break
    case "cog":
    case "dial":
    case "sun":
      band(g, c, 0, 0, 0, 0.72, 0.144, 0)
      around(10, (x, y, a) => {
        if (key === "sun") gem(g, gold, x * 0.92, y * 0.92, 0, 0.16, 0.36, 0.14, -a)
        else block(g, d, x * 0.8, y * 0.8, 0, 0.223, 0.391, 0.24).r.z = -a
      })
      if (key === "dial") {
        rod(g, white, [0, 0, 0], [0.41, 0.26, 0], 0.066)
        rod(g, white, [0, 0, 0], [0, 0.55, 0], 0.071)
      }
      if (key === "sun") ball(g, white, 0, 0, 0, 0.56)
      break
    case "cube":
      block(g, c, 0, 0, 0, 1.34, 1.34, 1.34, 0.4)
      gem(g, white, 0, 0, 0, 1, 1, 1)
      break
    case "cloud":
    case "bubble":
      for (let j = -1; j <= 1; j++) {
        ball(g, j ? d : c, j * 0.55, Math.abs(j) * -0.26, 0, j ? 0.48 : 0.69)
        ball(g, white, j * 0.55 - 0.147, 0.192 - Math.abs(j) * 0.28, 0.47, 0.116)
      }
      break
    case "fan":
    case "crown":
      for (let j = -3; j <= 3; j++)
        gem(
          g,
          j % 2 ? c : white,
          j * 0.244,
          0,
          0,
          0.22,
          key === "fan" ? 1.04 : 1 - 0.22 * Math.abs(j % 2),
          0.115,
          -j * 0.26,
        )
      rod(g, gold, [-0.6, -0.68, 0], [0.6, -0.68, 0], 0.12)
      break
    case "note":
      for (const s of [-1, 1]) {
        rod(g, d, [s * 0.51, -0.52, 0], [s * 0.51, 0.79, 0], 0.076)
        ball(g, c, s * 0.51 - 0.17, -0.54, 0, 0.37, 0.28, 0.27)
      }
      rod(g, white, [-0.51, 0.73, 0], [0.51, 0.73, 0], 0.163)
      break
    case "scale":
    case "crystal":
      for (let j = -1; j <= 1; j++)
        gem(g, j === 0 ? d : c, j * 0.44, 0, 0, 0.352, 1.23 - 0.35 * Math.abs(j), 0.34, -j * 0.39)
      break
    case "star":
    case "spark":
      gem(g, c, 0, 0, 0, 1.16, 0.31, 0.22)
      gem(g, white, 0, 0, 0, 0.34, 1.16, 0.25)
      if (key === "star") for (const s of [-1, 1]) gem(g, d, 0, 0, 0, 0.17, 0.92, 0.12, s * 0.785)
      break
    default:
      throw Error("Missing magic form " + key)
  }
  const mesh = seal(g, unlit)
  shapes.set(index, mesh.geometry)
  return mesh.geometry
}

export class Magic {
  constructor(scene, labels) {
    this.root = group(scene)
    this.frames = []
    this.labels = labels
    this.flash = 0
    this.now = 0
    this.motion = !matchMedia("(prefers-reduced-motion: reduce)").matches
    this.spark = new T.InstancedMesh(
      dot,
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false }),
      650,
    )
    this.spark.frustumCulled = false
    this.spark.count = 0
    scene.add(this.spark)
    this.temp = new T.Object3D()
    this.particles = []
  }
  timeline(object, delay, duration, animate, dispose) {
    if (object) {
      object.visible = false
      this.root.add(object)
    }
    this.frames.push({ object, start: this.now + delay, duration, animate, dispose })
    return object
  }
  tick(t) {
    this.now = t
    this.flash = Math.max(0, this.flash - 0.12)
    const current = this.frames
    this.frames = []
    for (const f of current) {
      const k = (t - f.start) / f.duration
      if (k >= 1) {
        f.object?.removeFromParent()
        f.dispose?.()
        continue
      }
      if (k >= 0) {
        if (f.object) f.object.visible = true
        f.animate(k, f.object)
      }
      this.frames.push(f)
    }
    let n = 0
    this.particles = this.particles.filter((p) => {
      const k = (t - p.start) / p.life
      if (k < 0) return true
      if (k >= 1 || n >= 650) return false
      const tr = this.temp
      tr.position.copy(p.p).addScaledVector(p.speed, k)
      tr.position.y -= p.gravity * k * k
      if (tr.position.y < 0.01) return false
      tr.scale.setScalar(p.r * (1 - k))
      tr.scale.y *= p.long
      tr.rotation.set(k * 5, p.spin, k * 3 + p.spin)
      tr.updateMatrix()
      this.spark.setMatrixAt(n, tr.matrix)
      this.spark.setColorAt(n++, p.c)
      return true
    })
    this.spark.count = n
    if (n) {
      this.spark.instanceMatrix.needsUpdate = true
      this.spark.instanceColor.needsUpdate = true
    }
  }
  clear() {
    for (const f of this.frames) f.dispose?.()
    this.root.clear()
    this.frames = []
    this.particles = []
    this.spark.count = 0
    this.flash = 0
  }
  burst(pos, c, count = 10, radius = 0.84, delay = 0, fall = 1) {
    for (let j = 0; j < Math.min(count, this.motion ? 60 : 3); j++) {
      const a = j * 2.39996,
        d = radius * (0.36 + 0.68 * Math.random())
      this.particles.push({
        p: pos.clone(),
        start: this.now + delay,
        life: 0.25 + Math.random() * 0.38,
        r: 0.028 + Math.random() * 0.044,
        speed: v(d * Math.cos(a), (0.41 + 1.5 * Math.random()) * radius, d * Math.sin(a)),
        gravity: fall * radius * 1.4,
        c: new T.Color(j % 3 ? c : white),
        spin: a,
        long: j % 3 ? 1.9 : 4.1,
      })
    }
  }
  mesh(geo, color, duration, delay, animate, extra = {}) {
    const m = new T.MeshBasicMaterial({
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      ...extra,
    })
    return this.timeline(new T.Mesh(geo, m), delay, duration, animate, () => m.dispose())
  }
  light(p, c, size, delay = 0, life = 0.34) {
    const mat = new T.SpriteMaterial({
      color: c,
      transparent: true,
      depthWrite: false,
      map: glowMap(),
      blending: T.AdditiveBlending,
    })
    this.timeline(
      new T.Sprite(mat),
      delay,
      life,
      (k, o) => {
        o.position.copy(p)
        o.scale.setScalar(size * (0.33 + 0.84 * ease(k)))
        mat.opacity = 0.72 * Math.pow(1 - k, 0.81)
      },
      () => mat.dispose(),
    )
  }
  circle(p, c, r, delay = 0, life = 0.46, tilt = 0) {
    this.mesh(ringGeometry, c, life, delay, (k, o) => {
      o.position.copy(p)
      o.rotation.x = pi / 2 + tilt
      o.scale.setScalar(r * (0.22 + 0.78 * ease(k)))
      o.material.opacity = 1 - k * k
    })
  }
  ray(a, b, c, w, delay = 0, life = 0.31) {
    const d = b.clone().sub(a),
      l = d.length()
    this.mesh(strokeGeometry, c, life, delay, (k, o) => {
      const t = clamp(k * 4)
      o.position.copy(a).addScaledVector(d, t * 0.5)
      o.quaternion.setFromUnitVectors(axis, d.clone().normalize())
      o.scale.set(w * (1 - k), l * t, w * (1 - k))
      o.material.opacity = 1 - k * 0.67
    })
  }
  // A lit tapered ribbon, rebuilt from positions on a moving space curve.
  ribbon(at, c, width, delay, life, tail = 0.35) {
    const n = 16,
      verts = new Float32Array(n * 6),
      idx = []
    for (let j = 0; j < n - 1; j++) {
      const i = j * 2
      idx.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute("position", new T.BufferAttribute(verts, 3))
    geo.setIndex(idx)
    const o = this.mesh(geo, c, life * (1 + tail), delay, (k, obj) => {
      const end = k * (1 + tail)
      for (let i = 0; i < n; i++) {
        const f = i / (n - 1),
          a = at(clamp(end - tail * (1 - f)))
        const w = width * f * (1 - k * 0.36)
        verts.set(
          [a.x - w * 0.22, a.y + w, a.z - w * 0.53, a.x + w * 0.22, a.y - w, a.z + w * 0.53],
          i * 6,
        )
      }
      geo.attributes.position.needsUpdate = true
      obj.material.opacity = 0.93 * (1 - k * 0.62)
    })
    o.frustumCulled = false
    const cleanup = this.frames.at(-1).dispose
    this.frames.at(-1).dispose = () => {
      cleanup()
      geo.dispose()
    }
  }
  glyph(name, col, at, r, delay, life, spin = 1) {
    const g = glyphShape(name, col)
    this.timeline(new T.Mesh(g, unlit), delay, life, (k, o) => {
      o.position.copy(at(k))
      o.scale.setScalar(r * Math.min(1, 0.33 + k * 8, 10 * (1 - k)))
      o.rotation.set(-0.83 + Math.sin(k * tau) * 0.26, Math.cos(k * pi) * 0.28, k * spin * tau)
    })
  }
  charge(p, c, glyph, cost, star) {
    const at = p.clone()
    at.y = 0.07
    const r = 0.62 + cost * 0.077 + star * 0.07
    this.circle(at, c, r, 0, 0.43)
    this.light(p, c, 2.5 + cost * 0.25, 0, 0.38)
    if (cost >= 2 || star >= 2) this.burst(at, c, 5 + cost, r, 0, 0.06)
    if (cost >= 3 || star === 3) this.circle(at, white, r * 0.8, 0.066, 0.42)
    if (cost >= 4 || star === 3) {
      for (let j = 0; j < cost + star; j++) {
        const a = (j * tau) / (cost + star)
        this.glyph(
          glyph,
          c,
          (k) =>
            p.clone().add(v(Math.sin(a + k * 1.7) * r, 0.63 * k - 0.4, Math.cos(a + k * 1.7) * r)),
          0.13,
          0,
          0.43,
          -0.55,
        )
      }
    }
    if (cost === 5) this.ray(p.clone().add(v(0, 3.3, 0)), at, c, 0.105, 0, 0.31)
  }
  strike(evt, hero, from, to, first) {
    const u = units[hero.id],
      star = hero.star
    const { motion, glyph, cost, effect } = u
    const heal = evt.heal != null,
      big = evt.cast,
      ultimate = big && star === 3
    const c = heal ? mint : evt.ascended ? gold : look(u.id).color
    const radius = (0.132 + cost * 0.017 + 0.021 * star) * (big ? 1.59 : 1)
    const delay = 0.067 + (evt.order || 0) * 0.074
    const life = motion === "beam" ? 0.112 : big ? 0.213 : 0.158
    const hit = delay + life
    const a = from.clone(),
      b = to.clone()
    a.y += 0.76
    b.y += 0.72
    const vector = b.clone().sub(a),
      side = v(vector.z, 0, -vector.x).normalize()
    const sign = (hero.id % 2 === 0 ? 1 : -1) * (evt.order === 1 ? -1 : 1)
    const at = (k) => {
      const f = clamp(k),
        sin = pulse(f),
        p = a.clone().lerp(b, f)
      const bend = (x, y) => {
        p.addScaledVector(side, x * sin * sign)
        p.y += sin * y
      }
      if (evt.ascended && cost >= 4)
        return b.clone().add(v(1.53 * sign, 3.86, 0.6).multiplyScalar(1 - f))
      if (heal) {
        bend(0.41, 0.89)
        return p
      }
      switch (motion) {
        case "lob":
          bend(0.23, 1.2)
          break
        case "fan":
          bend(0.95, 0.43)
          break
        case "orbit":
          bend(1.15, 0.62 * Math.cos(tau * f))
          break
        case "draw":
          bend((evt.order || 0) * 0.34, 0.09)
          break
        case "whirl":
          bend(1.28, 0.17)
          break
        case "wing":
          bend(0.65, 1.28)
          break
        case "weave":
          bend(0.53 * Math.sin(tau * f), 0.53)
          break
        case "slam":
          bend(0.06, 0.94)
          break
        case "leap":
          bend(-0.21, 0.68)
          break
        case "ram":
          bend(0.06, -0.25)
          break
        case "lunge":
          bend(-0.169, 0.19)
          break
        case "rake":
          bend(0.54, 0.31)
          break
        case "fall":
          return b.clone().add(v(0, 3.21 * (1 - f * f), 0))
        case "spin": {
          const arc = (1 - f) * pi * 1.58 * sign
          return a.clone().add(
            vector
              .clone()
              .applyAxisAngle(axis, arc)
              .multiplyScalar(0.42 + 0.58 * f),
          )
        }
      }
      return p
    }
    if (first && big && this.motion) {
      this.charge(a, c, glyph, cost, star)
      this.labels(
        a,
        ultimate ? ascension[cost] + " · " + u.skill : u.skill,
        ultimate ? "#ffe275" : "#fff1be",
        "skill",
        0.035,
      )
      if (effect === "echo" || effect === "cleave")
        this.circle(from.clone().add(v(0, 0.14, 0)), c, effect === "echo" ? 5 : 2.58, 0.03, 0.54)
      if (effect === "ward" || effect === "wave")
        this.circle(a, mint, effect === "wave" ? 3.6 : 1, 0.07, 0.54)
    }
    if (!this.motion) {
      this.light(b, c, 1.66, 0.01, 0.13)
      return 0.03
    }
    if (motion === "beam" || (big && effect === "bolt")) {
      this.ray(a, b, c, big ? 0.157 : 0.071, delay, 0.31)
      this.ray(a, b, white, 0.031, delay + 0.022, 0.21)
    } else {
      this.ribbon(at, c, radius * 0.72, delay, life, big ? 0.78 : 0.51)
      if (cost >= 3 || big)
        this.ribbon(
          (k) => at(k).addScaledVector(side, 0.12 * sign * pulse(k) * Math.sin(k * tau * 2)),
          white,
          0.034,
          delay,
          life,
          0.46,
        )
    }
    this.glyph(
      glyph,
      c,
      at,
      radius,
      delay,
      life,
      ["draw", "lunge", "beam"].includes(motion) ? 0.1 : sign * (cost * 0.16 + 0.65),
    )
    // Higher-cost attacks build up from one trail to a pair of orbiting
    // fragments and a travelling comet. Only ornament the primary projectile.
    if (first && cost >= 2) {
      for (const s of cost >= 4 ? [-1, 1] : [1]) {
        const orbit = (k) =>
          at(k)
            .addScaledVector(side, s * 0.31 * pulse(k) * Math.cos(tau * k))
            .add(v(0, s * 0.31 * pulse(k) * Math.sin(tau * k), 0))
        this.glyph(glyph, c, orbit, radius * 0.51, delay + 0.018, life, sign * -1.65)
        if (cost === 5) this.ribbon(orbit, gold, 0.053, delay + 0.018, life, 0.88)
      }
    }
    if (first && ["rake", "lunge", "spin", "leap"].includes(motion)) {
      // Sweeping cuts curve around the target, independent of the flight trail.
      const n = motion === "rake" ? 3 : big ? 2 : 1
      const front = vector.clone().normalize()
      for (let i = 0; i < n; i++) {
        const arc = (k) => {
          const angle = (k - 0.5) * pi * 1.35
          const point = b
            .clone()
            .addScaledVector(side, sign * Math.sin(angle) * 0.793)
            .addScaledVector(front, -0.56 * Math.cos(angle))
          point.y += (k - 0.5) * 0.71 + (i - (n - 1) * 0.5) * 0.24
          return point
        }
        this.ribbon(arc, i === 1 ? white : c, 0.073, hit - 0.058 + i * 0.016, 0.139, 0.83)
      }
    }
    if (big && !heal && effect === "arc") {
      let start = a
      for (let i = 1; i <= 6; i++) {
        const z = a
          .clone()
          .lerp(b, i / 6)
          .addScaledVector(side, i === 6 ? 0 : i % 2 ? 0.217 : -0.217)
        this.ray(start, z, 0x99efff, 0.049, delay + i * 0.013, 0.24)
        start = z
      }
    }
    if (!heal && (u.pattern === "drain" || (big && effect === "siphon"))) {
      this.ribbon((k) => at(1 - k).add(v(0, pulse(k) * 0.45, 0)), mint, 0.063, hit, 0.211)
    }
    this.impact(b, c, hit, big, star, cost, evt)
    if (big && !heal) {
      if (effect === "freeze" || effect === "nova")
        for (let i = 0; i < 6; i++) {
          const ang = (i * pi) / 3
          const pos = v(b.x + Math.cos(ang) * 0.55, 0, b.z + Math.sin(ang) * 0.55)
          this.mesh(dot, effect === "freeze" ? 0x45efff : c, 0.54, hit + 0.033 * i, (k, o) => {
            o.position.copy(pos)
            o.scale.set(0.21, (effect === "freeze" ? 1.8 : 1.03) * pulse(k), 0.24)
            o.rotation.z = 0.26 * Math.cos(ang)
            o.material.opacity = 0.86 * (1 - k)
          })
        }
      if (effect === "mark")
        this.glyph("crest", c, (k) => b.clone().add(v(0, k + 0.08, 0)), 0.26, hit, 0.73, 0.37)
      if (ultimate && first) this.ascend(cost === 2 ? a : b, cost, glyph, hit)
    }
    return hit
  }
  impact(b, c, hit, big, star, cost, evt) {
    this.light(b, c, big ? 2.61 + cost * 0.21 : 1.82, hit, 0.28)
    this.burst(b, c, big ? 11 + 2 * cost : 5 + star, big ? 1.04 : 0.56, hit)
    if (big || evt.crit || cost > 3 || star === 3)
      this.circle(v(b.x, 0.052, b.z), c, big ? 1.18 : 0.71, hit, 0.33)
    if (big || evt.crit) this.circle(b, white, big ? 0.71 : 0.32, hit, 0.21, 0.86)
    if (evt.crit || evt.ascended) this.flash = 0.63
    if (evt.heal !== 0) {
      const text =
        evt.heal != null
          ? "+" + evt.heal
          : evt.absorbed === evt.amount
            ? "抵挡"
            : String(evt.amount)
      this.labels(
        b,
        text,
        evt.heal != null
          ? "#60ffc3"
          : evt.crit
            ? "#ff9743"
            : evt.ascended
              ? "#fff947"
              : big
                ? "#ffda64"
                : "#ffedcc",
        big || evt.crit ? "crit" : "hit",
        hit,
      )
    }
  }
  ascend(b, cost, glyph, delay) {
    const p = b.clone()
    p.y = 0.08
    this.burst(b, gold, 20 + cost * 4, 1.65, delay)
    this.light(b, gold, 3.55, delay, 0.63)
    if (cost === 2) {
      for (let j = 0; j < 4; j++) {
        this.glyph(
          "crest",
          gold,
          (k) =>
            b
              .clone()
              .add(
                v(
                  Math.sin((j * pi) / 2 + k * 2) * 0.86,
                  k * 0.55,
                  Math.cos((j * pi) / 2 + k * 2) * 0.86,
                ),
              ),
          0.31,
          delay,
          0.75,
          0.11,
        )
      }
    }
    for (let j = 0; j < cost; j++)
      this.circle(p, j % 2 ? white : gold, 1.33 + cost * 0.45, delay + 0.065 * j, 0.6)
    if (cost === 5) {
      for (let j = 0; j < 9; j++) {
        const ang = j * 2.4
        const end = p.clone().add(v(Math.cos(ang) * 2.14, 0, Math.sin(ang) * 2.14))
        this.glyph(
          glyph,
          gold,
          (k) => end.clone().add(v(1.22, 4, 0).multiplyScalar(1 - k)),
          0.31,
          delay + 0.04 * j,
          0.32,
          1.2,
        )
        this.ray(end.clone().add(v(1.22, 4, 0)), end, gold, 0.062, delay + 0.04 * j, 0.47)
        this.burst(end, white, 8, 0.68, delay + 0.04 * j + 0.32)
      }
    }
  }
  gate(fx, center, exit = false) {
    const c = fxColors[fx],
      r = exit ? 1.57 : 2.06
    const p = center.clone()
    p.y = 0.076
    const t = exit ? 1.35 : 1.76
    for (let j = 0; j < 3; j++) {
      this.mesh(ringGeometry, j === 1 ? white : c, t, 0, (k, o) => {
        o.position.copy(p)
        o.position.y += 0.19 * j + 0.17 * pulse(k)
        o.rotation.x = pi / 2 + (j === 1 ? 0.231 : 0) * Math.sin(k * tau * 2)
        o.scale.setScalar((r - j * 0.176) * Math.pow(pulse(k), 0.36))
      })
    }
    const kind = ["star", "crystal", "wave", "snow"][fx]
    for (let j = 0; j < 12; j++) {
      const angle = (j * tau) / 12
      this.glyph(
        kind,
        c,
        (k) => {
          const a = angle + k * tau * (fx % 2 ? 1 : -1),
            d = Math.pow(pulse(k), 0.62) * r
          return p
            .clone()
            .add(
              v(
                Math.cos(a) * d,
                0.24 + pulse(k) * (0.41 + 0.36 * Math.sin(a * 3)),
                Math.sin(a) * d,
              ),
            )
        },
        0.19,
        0,
        t,
        2,
      )
    }
    this.light(p, c, 6.7, 0.2, t)
    this.burst(p, c, 55, 2.33, 0.43, 0.47)
    if (exit) {
      this.ray(p.clone().add(v(0, 5.7, 0)), p, c, 0.42, 0.19, 0.65)
      this.burst(p, white, 31, 1.55, 0.52)
    } else {
      for (let j = 0; j < 4; j++) this.circle(p, c, r * 1.4, 0.19 * j, 0.82)
    }
  }
  shield(root, c) {
    const material = new T.MeshBasicMaterial({
      color: c,
      transparent: true,
      opacity: 0.16,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    const obj = new T.Mesh(shellGeometry, material)
    obj.position.y = 0.86
    obj.scale.set(0.84, 1.05, 0.84)
    root.add(obj)
    return obj
  }
}
