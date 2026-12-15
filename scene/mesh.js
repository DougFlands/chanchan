import * as T from "three"

export const pi = Math.PI,
  tau = 2 * pi,
  v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const mix = (a, b, k) => new T.Color(a).lerp(new T.Color(b), k)
export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  if (parent) parent.add(g)
  g.position.set(x, y, z)
  return g
}
const cache = new Map()
function geom(key, factory) {
  if (!cache.has(key)) cache.set(key, factory())
  return cache.get(key)
}
export const painted = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 16,
  specular: 0x26243d,
  side: T.DoubleSide,
})
export const unlit = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
// Build vertex-coloured batches per moving joint. Each piece of the sculpture
// contributes vertices here, without a draw call or a material of its own.
export function shape(
  g,
  geo,
  color,
  x = 0,
  y = 0,
  z = 0,
  sx = 1,
  sy = 1,
  sz = 1,
  rz = 0,
  rx = 0,
  ry = 0,
) {
  const part = {
    geo,
    color: new T.Color(color),
    p: v(x, y, z),
    s: v(sx, sy, sz),
    r: new T.Euler(rx, ry, rz, "YXZ"),
  }
  ;(g.parts ??= []).push(part)
  return part
}
export function ball(g, c, x, y, z, a, b = a, d = a, n = 12) {
  return shape(
    g,
    geom("s" + n, () => new T.SphereGeometry(1, n, Math.max(5, ~~(n * 0.7)))),
    c,
    x,
    y,
    z,
    a,
    b,
    d,
  )
}
export function rock(g, c, x, y, z, a, b = a, d = a, n = 0) {
  return shape(
    g,
    geom("i" + n, () => new T.IcosahedronGeometry(1, n)),
    c,
    x,
    y,
    z,
    a,
    b,
    d,
  )
}
export function block(g, c, x, y, z, a, b, d, ry = 0) {
  return shape(
    g,
    geom("b", () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    a,
    b,
    d,
    0,
    0,
    ry,
  )
}
export function drum(g, c, x, y, z, a, b, h, n = 16) {
  const ratio = +(a / b).toFixed(3)
  return shape(
    g,
    geom("c" + ratio + ":" + n, () => new T.CylinderGeometry(ratio, 1, 1, n)),
    c,
    x,
    y,
    z,
    b,
    h,
    b,
  )
}
export function rod(g, c, a, b, r1, r2 = r1, n = 8) {
  const p = v(...a),
    q = v(...b),
    m = p.clone().lerp(q, 0.5)
  const part = drum(g, c, m.x, m.y, m.z, r2, r1, p.distanceTo(q), n)
  part.r.setFromQuaternion(new T.Quaternion().setFromUnitVectors(v(0, 1, 0), q.sub(p).normalize()))
  return part
}
export function band(g, c, x, y, z, r, t, rx = pi / 2, ry = 0, rz = 0, arc = tau, n = 32) {
  const ratio = +(t / r).toFixed(3)
  return shape(
    g,
    geom("t" + [ratio, arc, n], () => new T.TorusGeometry(1, ratio, 6, n, arc)),
    c,
    x,
    y,
    z,
    r,
    r,
    r,
    rz,
    rx,
    ry,
  )
}
export function gem(g, c, x, y, z, r, h = r, d = r, rz = 0) {
  return shape(
    g,
    geom("o", () => new T.OctahedronGeometry(1)),
    c,
    x,
    y,
    z,
    r,
    h,
    d,
    rz,
  )
}
// Curved tapered strands for locks of hair, tails, petals, spires and feathers.
export function plume(g, c, a, mid, b, r, w = 0.72, n = 7) {
  const path = new T.QuadraticBezierCurve3(v(...a), v(...mid), v(...b))
  const pts = [],
    idx = []
  let cross = Math.abs(path.getTangent(0).z) > 0.92 ? v(0, 1, 0) : v(0, 0, 1)
  for (let i = 0; i <= 6; i++) {
    const k = i / 6,
      center = path.getPoint(k),
      axis = path.getTangent(k)
    const u = v().crossVectors(axis, cross).normalize()
    cross = v().crossVectors(u, axis).normalize()
    const size = r * (i === 6 ? 0.001 : Math.pow(Math.sin(0.61 + k * (pi - 0.61)), 0.74))
    for (let j = 0; j < n; j++) {
      const point = center
        .clone()
        .addScaledVector(u, Math.cos((tau * j) / n) * size)
        .addScaledVector(cross, Math.sin((tau * j) / n) * size * w)
      pts.push(...point.toArray())
      const a = i * n + j,
        b = i * n + ((j + 1) % n)
      if (i < 6) idx.push(a, b + n, b, a, a + n, b + n)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(idx)
  geo.setAttribute("position", new T.Float32BufferAttribute(pts, 3))
  geo.computeVertexNormals()
  return shape(g, geo, c)
}
export function seal(g, mat = painted) {
  if (!g.parts?.length) return
  const geo = new T.BufferGeometry()
  const n = g.parts.reduce((a, o) => a + o.geo.attributes.position.count, 0)
  const pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    cols = new Float32Array(n * 3)
  const idx = [],
    matrix = new T.Matrix4(),
    nm = new T.Matrix3(),
    pt = v(),
    quat = new T.Quaternion()
  let offset = 0
  for (const part of g.parts) {
    matrix.compose(part.p, quat.setFromEuler(part.r), part.s)
    nm.getNormalMatrix(matrix)
    const {
      attributes: { position, normal },
      index,
    } = part.geo
    const { r, g, b } = part.color
    for (let i = 0; i < position.count; i++) {
      const j = 3 * (offset + i)
      pt.fromBufferAttribute(position, i).applyMatrix4(matrix).toArray(pos, j)
      pt.fromBufferAttribute(normal, i).applyNormalMatrix(nm).toArray(nor, j)
      cols[j] = r
      cols[j + 1] = g
      cols[j + 2] = b
    }
    if (index) for (const i of index.array) idx.push(i + offset)
    else for (let i = 0; i < position.count; i++) idx.push(i + offset)
    offset += position.count
  }
  geo.setAttribute("position", new T.BufferAttribute(pos, 3))
  geo.setAttribute("normal", new T.BufferAttribute(nor, 3))
  geo.setAttribute("color", new T.BufferAttribute(cols, 3))
  geo.setIndex(idx)
  const m = new T.Mesh(geo, mat)
  m.castShadow = m.receiveShadow = mat === painted
  g.add(m)
  delete g.parts
  return m
}
export function texture(size, draw) {
  const el = document.createElement("canvas")
  el.width = el.height = size
  draw(el.getContext("2d"), size)
  const map = new T.CanvasTexture(el)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
export function glowMap() {
  return geom("glow", () =>
    texture(128, (ctx) => {
      const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [x, c] of [
        [0, "#fff"],
        [0.14, "#ffffffa0"],
        [0.4, "#ffffff38"],
        [1, "#ffffff00"],
      ])
        gradient.addColorStop(x, c)
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 128, 128)
    }),
  )
}
export function glow(g, color, x, y, z, size, alpha = 0.7) {
  const m = new T.SpriteMaterial({
    color,
    map: glowMap(),
    opacity: alpha,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const s = new T.Sprite(m)
  g.add(s)
  s.position.set(x, y, z)
  s.scale.setScalar(size)
  return s
}
export function shadow(g, x, z, size, stretch = 0.8) {
  const map = geom("shadow", () =>
    texture(96, (ctx) => {
      const grad = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
      grad.addColorStop(0, "#070819d9")
      grad.addColorStop(0.44, "#130f30a4")
      grad.addColorStop(1, "#07183400")
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 96, 96)
    }),
  )
  const m = new T.Mesh(
    geom("plane", () => new T.PlaneGeometry(1, 1)),
    geom("shade", () => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })),
  )
  m.rotation.x = -pi / 2
  m.scale.set(size, size * stretch, 1)
  m.position.set(x, 0.024, z)
  g.add(m)
  return m
}
