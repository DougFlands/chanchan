import * as T from "three"
import {
  pi,
  tau,
  v,
  group,
  ball,
  rock,
  block,
  rod,
  band,
  drum,
  gem,
  plume,
  seal,
  unlit,
  mix,
  random,
  texture,
  glow,
  shadow,
} from "./mesh.js"

export const X = 1.53,
  Z = 1.16
export function cell(i) {
  const r = Math.floor(i / 7)
  return v(((i % 7) - 3 + (r % 2 ? 0.25 : -0.25)) * X, 0, (r - 2.5) * Z)
}
export function slot(i) {
  return i < 21 ? cell(i + 21) : v((i - 25) * 1.265, 0, 4.16)
}
const gold = 0xe6ae54,
  light = 0xffedaf,
  stone = 0x68769a,
  ink = 0x263357
// A painted inlay is generated once, at the actual dimensions of the terrace.
function floorTexture() {
  return texture(1536, (c, n) => {
    const rng = random(763)
    c.translate(n / 2, n / 2)
    c.scale(n / 12, n / 8)
    c.fillStyle = "#478982"
    c.fillRect(-6, -4, 12, 8)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 6.6)
    for (const [t, k] of [
      [0, "#93c29c"],
      [0.42, "#68ac92"],
      [0.78, "#337e7a"],
      [1, "#264b61"],
    ])
      g.addColorStop(t, k)
    c.fillStyle = g
    c.fillRect(-6, -4, 12, 8)
    for (let i = 0; i < 29000; i++) {
      const x = rng() * 12 - 6,
        y = rng() * 8 - 4,
        r = rng() ** 4 * 0.19 + 0.004
      c.fillStyle = rng() < 0.56 ? "#bddc7510" : "#0b384c0f"
      c.beginPath()
      c.ellipse(x, y, r, r * 0.55, rng() * 3, 0, tau)
      c.fill()
    }
    for (let i = 0; i < 14500; i++) {
      const x = rng() * 12 - 6,
        y = rng() * 8 - 4
      if (Math.abs(x) < 4.6 && Math.abs(y) < 2.9 && rng() < 0.85) continue
      c.fillStyle = ["#ccdf8050", "#12394842", "#1793846a", "#9cbf456b"][i % 4]
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + 0.028, y - 0.019)
      c.lineTo(x + 0.06 * rng(), y - 0.085 * rng())
      c.fill()
    }
    const path = (pts, fill, stroke, width = 0.02) => {
      c.beginPath()
      for (const [x, y] of pts) c.lineTo(x, y)
      c.closePath()
      if (fill) {
        c.fillStyle = fill
        c.fill()
      }
      if (stroke) {
        c.lineWidth = width
        c.strokeStyle = stroke
        c.stroke()
      }
    }
    function ring(r, col, w, from = 0, to = tau) {
      c.lineWidth = w
      c.strokeStyle = col
      c.beginPath()
      c.arc(0, 0, r, from, to)
      c.stroke()
    }
    c.globalAlpha = 0.57
    const deep = "#255265",
      b = "#f0d888"
    for (const [i, r] of [1.1, 1.67, 1.81, 2.32, 2.5, 3.31].entries()) {
      ring(r, deep, i === 3 ? 0.11 : 0.047)
      ring(r + 0.04, b, i === 2 ? 0.028 : 0.014)
    }
    for (let j = 0; j < 64; j++) {
      c.rotate(tau / 64)
      path(
        [
          [-0.019, 2.21],
          [0.019, 2.21],
          [0.014, j % 4 === 0 ? 2.04 : 2.13],
          [-0.014, j % 4 === 0 ? 2.04 : 2.13],
        ],
        deep,
      )
    }
    for (let j = 0; j < 8; j++) {
      c.rotate(pi / 4)
      const h = j % 2 === 0 ? 1.32 : 2.25
      path(
        [
          [0, 0.32],
          [-0.33, 0.61],
          [0, h],
          [0.33, 0.61],
        ],
        "#f7dd8e",
        deep,
        0.044,
      )
      path(
        [
          [0, 0.32],
          [0.33, 0.61],
          [0, h],
        ],
        "#396972",
      )
      path(
        [
          [0, 2.35],
          [0.14, 2.59],
          [0, 2.86],
          [-0.14, 2.59],
        ],
        deep,
        b,
      )
      ring(2.96, b, 0.025, 0.12, 0.66)
      ring(3.08, deep, 0.05, 0.24, 0.54)
    }
    ring(0.33, deep, 0.17)
    ring(0.34, b, 0.032)
    for (let j = 0; j < 2; j++) {
      c.rotate(pi)
      for (const sign of [-1, 1]) {
        c.save()
        c.scale(sign, 1)
        path(
          [
            [3.7, 3.4],
            [5, 3.4],
            [5.57, 2.84],
            [5.57, 1.3],
            [5.52, 2.78],
            [4.88, 3.34],
          ],
          b,
        )
        path(
          [
            [4.7, 3.14],
            [5.27, 2.55],
            [5.15, 2.99],
          ],
          deep,
          b,
        )
        c.restore()
      }
    }
    c.globalAlpha = 0.8
    for (let i = 0; i < 280; i++) {
      const x = (rng() > 0.5 ? 1 : -1) * (4.2 + rng() * 1.65),
        y = rng() * 7.4 - 3.7
      c.fillStyle = i % 3 ? "#ffd5cc" : "#ffe99a"
      c.beginPath()
      c.ellipse(x, y, 0.037, 0.018, rng() * pi, 0, tau)
      c.fill()
    }
  })
}
function terrace(parent) {
  const slab = group(parent)
  for (let i = 0; i < 4; i++) {
    const s = new T.Shape()
    const a = 6.16 - i * 0.07,
      b = 4.04 - i * 0.066,
      q = 0.93
    const points = [
      [-a + q, -b],
      [a - q, -b],
      [a, -b + q],
      [a, b - q],
      [a - q, b],
      [-a + q, b],
      [-a, b - q],
      [-a, -b + q],
    ]
    s.moveTo(...points[0])
    for (const [x, y] of points.slice(1)) s.lineTo(x, y)
    s.closePath()
    const geo = new T.ExtrudeGeometry(s, {
      depth: 0.24,
      bevelSegments: 1,
      bevelSize: 0.05,
      bevelThickness: 0.05,
    })
    geo.rotateX(-pi / 2)
    const part = new T.Mesh(
      geo,
      new T.MeshPhongMaterial({ color: [ink, gold, stone, 0x548079][i] }),
    )
    part.position.y = -1 + i * 0.22
    slab.add(part)
  }
  const points = [
    [-4.92, -3.72],
    [4.92, -3.72],
    [5.84, -2.8],
    [5.84, 2.8],
    [4.92, 3.72],
    [-4.92, 3.72],
    [-5.84, 2.8],
    [-5.84, -2.8],
  ].map(([x, y]) => new T.Vector2(x, y))
  const geo = new T.ShapeGeometry(new T.Shape(points))
  const { uv, position } = geo.attributes
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, 0.5 + position.getX(i) / 12, 0.5 + position.getY(i) / 8)
  const floor = new T.Mesh(geo, new T.MeshLambertMaterial({ map: floorTexture() }))
  floor.rotation.x = -pi / 2
  floor.receiveShadow = true
  slab.add(floor)
  const rng = random(104)
  for (const sign of [-1, 1]) {
    for (let j = -4; j < 5; j++) {
      const shade = [0x8f9db5, 0x8791ab, 0xb2b0b5][Math.floor(rng() * 3)]
      block(slab, shade, j * 1.14, -0.11, 3.729 * sign, 1.125, 0.34, 0.28)
      block(slab, gold, j * 1.14, 0.062, 3.65 * sign, 1.08, 0.014, 0.025)
    }
    for (let j = -3; j < 4; j++) {
      block(slab, stone, 5.89 * sign, -0.08, j * 0.85, 0.39, 0.28, 0.817)
      block(slab, gold, 5.72 * sign, 0.067, j * 0.85, 0.032, 0.01, 0.79)
    }
    for (const back of [-1, 1]) {
      block(slab, ink, sign * 5.45, -0.02, back * 3.32, 1.45, 0.38, 0.44, (sign * back * pi) / 4)
      block(slab, gold, sign * 5.45, 0.18, back * 3.32, 1.37, 0.025, 0.28, (sign * back * pi) / 4)
    }
    for (let i = 0; i < 15; i++) {
      const z = -4 + i * 0.56
      rock(
        slab,
        i % 2 ? 0x3e9283 : 0x80b789,
        sign * (6.06 + rng() * 0.26),
        -0.13,
        z,
        0.45 + rng() * 0.45,
        0.32 + rng() * 0.18,
        0.68,
      )
      rock(slab, i % 3 ? ink : stone, sign * 6, -0.81, z, 0.53 + rng() * 0.63, 1.18, 0.76)
    }
  }
  for (let i = -9; i <= 9; i++) {
    rock(
      slab,
      i % 3 === 1 ? 0x495075 : ink,
      i * 0.687,
      -1.52,
      4.25,
      0.77,
      0.89 + rng() * 1.18,
      0.69,
    )
  }
  block(slab, 0x1b2548, 0, -0.43, 4.16, 11.8, 0.65, 1.35)
  for (const z of [3.58, 4.74]) {
    block(slab, 0x344464, 0, -0.066, z, 11.7, 0.165, 0.11)
    block(slab, gold, 0, 0.024, z, 11.67, 0.018, 0.029)
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * 1.265
    block(slab, 0x596d89, x, -0.15, 4.16, 1.237, 0.258, 1.1)
    block(slab, 0x364965, x, -0.036, 4.16, 1.075, 0.055, 0.92)
    drum(slab, 0x4b6281, x, -0.014, 4.16, 0.438, 0.48, 0.036, 8)
    band(slab, 0xb5a376, x, 0.01, 4.16, 0.423, 0.016, pi / 2, 0, 0, tau, 8)
    gem(slab, 0x89d9dc, x, 0.015, 4.16, 0.085, 0.022, 0.18)
    gem(slab, gold, x, 0.09, 4.75, 0.075, 0.06, 0.075)
  }
  seal(slab)
}
function cherry(g, rng, x, z, scale) {
  const tree = group(g, x, -0.6, z)
  const c = 0x583954
  tree.scale.setScalar(scale)
  rod(tree, c, [0, 0, 0], [0.2, 1.38, 0], 0.44, 0.28)
  for (let s = 0; s < 6; s++) {
    const a = (tau * s) / 6,
      dx = Math.sin(a),
      dz = Math.cos(a)
    rod(tree, c, [0, 0.9, 0], [dx, 0.05, dz], 0.23, 0.06)
    const h = 1.99 + rng() * 0.72
    rod(tree, c, [0.2, 1.19, 0], [dx * 0.67, h, dz * 0.66], 0.256, 0.12)
    for (let j = 0; j < 3; j++) {
      const tx = dx * (1 + j * 0.22) + rng() * 0.58 - 0.28,
        tz = dz * 1.1 + rng() * 0.88 - 0.44
      rod(tree, c, [dx * 0.67, h, dz * 0.66], [tx, h + 0.48, tz], 0.105, 0.04)
      rock(tree, 0xad5186, tx, h + 0.4, tz, 0.85, 0.48, 0.87, 1)
      for (let a = 0; a < 6; a++) {
        const f = Math.cos((tau * a) / 6) * 0.585
        rock(
          tree,
          [0xee80af, 0xf690b2, 0xffb5cb, 0xe470ac, 0xf89bc5, 0xffcbcd][a],
          tx + f,
          h + 0.67 + rng() * 0.43,
          tz + Math.sin((tau * a) / 6) * 0.52,
          0.55,
          0.47,
          0.59,
          a % 2,
        )
      }
    }
  }
  seal(tree)
}
function spire(g, x, y, z, h, r) {
  drum(g, 0x8b92c4, x, y + h * 0.5, z, r * 0.88, r, h, 10)
  for (const k of [0.15, 0.77, 1]) drum(g, gold, x, y + h * k, z, r * 1.08, r, 0.1, 10)
  drum(g, 0x364683, x, y + h + r, z, 0.05, r * 1.27, 2 * r, 10)
  gem(g, light, x, y + h + r * 2, z, 0.08, 0.34)
  for (let j = 0; j < 5; j++) {
    const a = j * 1.256
    block(
      g,
      0xffdfa1,
      x + Math.sin(a) * r * 0.93,
      y + h * 0.67,
      z + Math.cos(a) * r * 0.93,
      r * 0.29,
      h * 0.17,
      0.05,
      a,
    )
  }
}
function lantern(g, x, z, s) {
  const base = group(g, x, 0, z)
  base.scale.setScalar(s)
  for (const [y, a, b, h, col] of [
    [0.22, 0.38, 0.49, 0.42, ink],
    [0.47, 0.38, 0.45, 0.11, gold],
    [0.81, 0.26, 0.32, 0.64, stone],
    [1.13, 0.42, 0.31, 0.19, ink],
    [1.27, 0.41, 0.41, 0.08, gold],
    [1.86, 0.09, 0.49, 0.36, ink],
  ]) {
    drum(base, col, 0, y, 0, a, b, h, 6)
  }
  for (let i = 0; i < 6; i++)
    rod(
      base,
      gold,
      [Math.cos((i * pi) / 3) * 0.34, 1.28, Math.sin((i * pi) / 3) * 0.34],
      [Math.cos((i * pi) / 3) * 0.3, 1.72, Math.sin((i * pi) / 3) * 0.3],
      0.028,
    )
  const lamp = group(base)
  drum(lamp, 0xffdb77, 0, 1.5, 0, 0.285, 0.295, 0.48, 6)
  gem(base, gold, 0, 2.05, 0, 0.117, 0.28)
  seal(base)
  seal(lamp, unlit)
  glow(base, 0xff932e, 0, 1.55, 0.18, 2.34, 0.92)
}
function garden(g) {
  const rng = random(876)
  const base = group(g)
  for (const s of [-1, 1]) {
    for (const z of [-3.18, 3.05]) lantern(g, s * 5.76, z, z > 0 ? 0.72 : 1.1)
    for (let j = 0; j < 3; j++) {
      const z = j * 1.3 - 0.94
      block(base, stone, 6.14 * s, 0.18, z, 0.25, 0.56, 0.3)
      gem(base, gold, 6.14 * s, 0.49, z, 0.18, 0.21)
      if (j < 2) rod(base, gold, [6.14 * s, 0.33, z], [6.14 * s, 0.33, z + 1.3], 0.042)
    }
    for (let i = 0; i < 235; i++) {
      const z = rng() * 9.2 - 4.8,
        x = (6.06 + rng() * 1.02) * s,
        y = rng() * 0.26
      const a = rng() * 0.48
      rock(
        base,
        [0x369379, 0x54ae79, 0x247875, 0x87b85d][i % 4],
        x,
        y - 0.2,
        z,
        0.29,
        a + 0.21,
        0.29,
      )
      if (i % 3 === 0)
        ball(
          base,
          [0xffbe7a, 0xf28fb4, 0xb299fb][(i % 3) + ~~(rng() * 3)],
          x,
          y + a,
          z,
          0.073,
          0.097,
          0.09,
          6,
        )
    }
    for (let i = 0; i < 5; i++) {
      const x = s * (6.18 + rng() * 0.92),
        z = 0.15 + i * 0.32
      gem(
        base,
        i % 2 ? 0x6effff : 0x519ad8,
        x,
        0.54,
        z,
        0.23,
        0.71 + rng() * 0.63,
        0.22,
        -s * rng() * 0.59,
      )
    }
    glow(g, 0x23f4ff, s * 6.63, 0.85, 0.8, 2.65)
    for (let j = 0; j < 5; j++) {
      const x = s * (3.56 + j * 2.4),
        z = -6 - j
      rock(base, ink, x, -3, z, 2.3, 3, 2.1, 1)
      rock(base, 0x428876, x, -0.37, z, 2.4, 0.56, 2.14)
      spire(base, x, 0, z, 1.5 + rng() * 2.2, 0.52)
      spire(base, x + 0.67, 0, z + 0.45, 1 + rng(), 0.28)
    }
    cherry(g, rng, s * 6.79, -3.82, s === 1 ? 1.13 : 0.98)
    cherry(g, rng, s * 8.4, 4.88, 0.86)
    for (let j = 0; j < 6; j++) {
      const x = (j + 1) * s * 1.02
      block(base, stone, x, -0.06, -4.3, 1.02, 0.55, 0.87)
      if (j % 2 === 0) {
        drum(base, ink, x, 0.39, -4.24, 0.19, 0.27, 0.8, 8)
        drum(base, gold, x, 0.81, -4.24, 0.32, 0.32, 0.1, 8)
        gem(base, light, x, 1.03, -4.24, 0.18, 0.33)
      }
    }
  }
  // An armillary sphere hanging from the academy's clock tower.
  for (let i = 0; i < 5; i++) {
    const w = 4.68 - i * 0.41
    block(base, i % 2 ? ink : stone, 0, 0.048 + i * 0.135, -4.3 - i * 0.25, w, 0.18, 1.53)
    block(base, gold, 0, 0.134 + i * 0.135, -3.55 - i * 0.25, w, 0.027, 0.04)
  }
  const clock = group(g, 0, 1.93, -5.1)
  for (const r of [1.25, 1.49]) band(base, gold, 0, 1.93, -5.15, r, 0.071, 0)
  band(clock, light, 0, 0, 0, 1.05, 0.041, 0.49, 0.32)
  band(clock, gold, 0, 0, 0, 1.18, 0.064, 1.12, -0.27)
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    gem(clock, light, Math.cos(a) * 1.36, Math.sin(a) * 1.36, 0, 0.07, 0.13, 0.07, a - pi / 2)
  }
  gem(clock, 0xffecaa, 0, 0, 0, 0.42, 0.93, 0.42)
  band(clock, gold, 0, 0, 0, 0.64, 0.035, 0)
  glow(clock, 0xffb938, 0, 0, 0.34, 3.29, 0.92)
  seal(clock)
  seal(base)
  return clock
}

export function island(scene, moving = scene) {
  const g = group(scene)
  terrace(g)
  const clock = garden(g)
  const rng = random(222)
  const petals = new T.InstancedMesh(
    new T.OctahedronGeometry(0.054),
    new T.MeshBasicMaterial({ color: 0xffbddb }),
    88,
  )
  const tr = new T.Object3D()
  const specs = Array.from({ length: 88 }, (_, i) => [
    rng() * 16 - 8,
    rng() * 7,
    rng() * 10 - 5,
    0.3 + rng() * 0.77,
  ])
  moving.add(petals)
  moving.add(clock)
  const floating = group(scene)
  for (let i = 0; i < 34; i++) {
    const x = (9 + rng() * 15) * (i % 2 ? -1 : 1),
      z = rng() * 26 - 18,
      y = -3 - rng() * 5,
      r = 0.83 + rng() * 1.6
    rock(floating, 0x574e9b, x, y, z, r, r * 1.24, r, 1)
    drum(floating, 0x7888b4, x, y + r * 0.62, z, r, r, 0.3, 9)
    spire(floating, x, y + r * 0.66, z, 1 + rng() * 3, r * 0.32)
  }
  seal(floating)
  return (t) => {
    clock.rotation.z = t * 0.18
    for (let i = 0; i < specs.length; i++) {
      const [x, y, z, s] = specs[i]
      tr.position.set(
        x + Math.sin(t * s * 0.87 + i) * 1.3,
        6 - ((y + t * 0.7 * s) % 7),
        z + Math.cos(i + t * 0.3) * 1.8,
      )
      tr.rotation.set(t * s * 4, i + t * 2, t * s)
      tr.scale.set(s * 1.56, s, 0.2)
      tr.updateMatrix()
      petals.setMatrixAt(i, tr.matrix)
    }
    petals.instanceMatrix.needsUpdate = true
  }
}
