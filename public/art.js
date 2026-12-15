import { fxColors, units, pets } from "./units.js"
const paths = {
  star: "M12 1L14.8 9.2 23 12 14.8 14.8 12 23 9.2 14.8 1 12 9.2 9.2Z",
  compass: "M12 1L15 9 23 12 15 15 12 23 9 15 1 12 9 9ZM12 5a7 7 0 1 0 .01 0",
  book: "M12 6Q8 3 2 4V19Q8 18 12 21 16 18 22 19V4Q16 3 12 6V21M5 9L9 10M15 10L19 9",
  cards: "M8 5H21V21H8ZM5 17L2 4 13 2M14.5 9L18 13 14.5 17 11 13Z",
  trophy:
    "M6 3H18V8Q18 15 12 16 6 15 6 8ZM6 5H2Q2 12 7 12M18 5H22Q22 12 17 12M12 16V21M7 21H17",
  sound: "M3 9H7L12 5V19L7 15H3ZM16 8Q20 12 16 16M19 5Q25 12 19 19",
  mute: "M3 9H7L12 5V19L7 15H3ZM16 9L22 15M16 15L22 9",
  help: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M9 9a3 3 0 1 1 5 2L12 13V14M12 17h.01",
  plus: "M12 4V20M4 12H20",
  join: "M14 4H21V20H14M2 12H16M11 7L16 12 11 17",
  duel: "M3 3L7 4 19 16 16 19 4 7ZM13 20L20 13M18 18L22 22M14 8L18 4 22 3 21 7 17 11M4 13L11 20M9 15L3 21",
  edit: "M4 16L17 3 21 7 8 20 3 21ZM14 6L18 10",
  close: "M5 5L19 19M19 5L5 19",
  refresh:
    "M21 10A9 9 0 0 0 5 6L3 9M3 4V9H8M3 14A9 9 0 0 0 19 18L21 15M21 20V15H16",
  lock: "M5 10H19V21H5ZM8 10V7a4 4 0 0 1 8 0V10M12 14V17",
  arrow: "M4 12H20M14 6L20 12 14 18",
  leave: "M10 4H3V20H10M9 12H22M17 7L22 12 17 17",
  copy: "M8 8H20V21H8ZM4 16V4H16",
  coin: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7L16 12 12 17 8 12Z",
}
export function icon(name, size = 19) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`
}
export const rarity = [
  "",
  "#bccbdc",
  "#68e4ac",
  "#73c1ff",
  "#d69cff",
  "#ffd66b",
]
export function face(id) {
  return `<span aria-label="${units[id].name}" role="img" class="portrait atlas${id < 30 ? "a" : "b"}" style="background-position:${(id % 6) * 20}% ${Math.floor((id % 30) / 6) * 25}%"></span>`
}
export function pet(id) {
  return `<span role="img" aria-label="${pets[id]}" class="familiar" style="background-position:${((id % 4) * 100) / 3}% ${Math.floor(id / 4) * 100}%"></span>`
}
let context
export function sound(notes, enabled) {
  if (!enabled || !window.AudioContext) return
  context ??= new AudioContext()
  if (context.state === "suspended") context.resume()
  const t = context.currentTime
  notes.forEach((freq, i) => {
    const osc = context.createOscillator(),
      gain = context.createGain()
    const start = t + i * 0.085
    osc.frequency.value = freq
    osc.type = "sine"
    gain.gain.setValueAtTime(0.001, start)
    gain.gain.exponentialRampToValueAtTime(0.045, start + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
    osc.connect(gain).connect(context.destination)
    osc.start(start)
    osc.stop(start + 0.5)
  })
}
// Keep only the two most prominent gestures on a busy tick. The attack
// envelope follows the projectile's arrival, including slow-motion practice.
export function attackSound(cues, enabled) {
  if (!enabled || !context || context.state === "closed" || !cues.length) return
  const t = context.currentTime
  const tone = (offset, hz, end, duration, level, type = "sine") => {
    const start = t + offset,
      osc = context.createOscillator(),
      gain = context.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(hz, start)
    osc.frequency.exponentialRampToValueAtTime(end, start + duration * 0.75)
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(level, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
    osc.connect(gain).connect(context.destination)
    osc.start(start)
    osc.stop(start + duration)
  }
  const priority = (c) =>
    Number(c.cast) * 12 + c.star + units[c.id].cost + (c.crit ? 3 : 0)
  for (const cue of cues
    .sort((a, b) => priority(b) - priority(a))
    .slice(0, 2)) {
    const { id, star, cast, hit, crit } = cue
    const u = units[id]
    const key =
      196 *
      2 **
        (([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][u.clan] + [0, 7, 12][id % 3]) /
          12)
    const volume = cast ? 0.046 : crit ? 0.035 : 0.024
    if (u.range === 1) {
      tone(0.034, 340 + id * 3, 64, 0.135, volume * 0.68, "triangle")
      tone(hit, crit ? 240 : 147, 41, cast ? 0.28 : 0.17, volume * 1.72)
    } else {
      tone(
        0.029,
        key * 0.7,
        key * (u.motion === "fall" ? 0.42 : 1.72),
        hit,
        volume * 0.7,
        "triangle",
      )
      tone(hit, key * 1.5, key * 0.75, 0.24, volume)
    }
    if (cast) {
      tone(hit, key, key, 0.44, volume * 0.55)
      tone(hit + 0.05, key * 1.5, key * 1.5, 0.32, volume * 0.6)
      if (star === 3) tone(hit + 0.15, key * 2, key * 2, 0.51, volume * 0.54)
    }
  }
}
const reduce = matchMedia("(prefers-reduced-motion: reduce)")
function spark(parent, x, y, color, kind = "mote") {
  const s = document.createElement("span")
  s.className = kind
  s.style.cssText = "left:" + x + "px;top:" + y + "px;color:" + color
  parent.append(s)
  return s
}
function run(el, frames, ms, delay = 0) {
  const a = el.animate(frames, {
    duration: ms,
    delay,
    fill: "both",
    easing: "ease-out",
  })
  a.onfinish = () => el.remove()
}
function burst(node, x, y, color, n, r, delay = 0) {
  for (let i = 0; i < n; i++) {
    const a = (Math.PI * 2 * i) / n,
      d = r * (0.4 + Math.random() * 0.8)
    const s = spark(node, x, y, color)
    s.textContent = i % 3 ? "✦" : "·"
    run(
      s,
      [
        { opacity: 1, transform: "scale(.4)" },
        {
          opacity: 0,
          transform:
            "translate(" +
            Math.cos(a) * d +
            "px," +
            Math.sin(a) * d +
            "px) scale(1.4) rotate(90deg)",
        },
      ],
      550 + Math.random() * 500,
      delay,
    )
  }
}
// A ring of runes transports the familiar. The selected school changes its geometry and palette.
export function ceremony(kind, id, fx, label, subtitle) {
  const root = document.querySelector("#effects")
  const splash = document.createElement("div")
  const color = fxColors[fx]
  splash.className = "splash " + kind + " fx" + fx
  splash.style.setProperty("--magic", color)
  splash.innerHTML = `<div class="spell-ring"><i></i><i></i><i></i>${pet(id)}</div><b>${label}</b><small>${subtitle}</small>`
  root.replaceChildren(splash)
  const ms = kind === "portal" ? 1860 : 2300
  if (!reduce.matches) {
    const ring = splash.querySelector(".spell-ring").getBoundingClientRect()
    const x = ring.left + ring.width / 2,
      y = ring.top + ring.height / 2
    if (kind === "ko") {
      for (let i = 0; i < 9; i++) {
        const ray = spark(splash, x, y, color, "ray")
        run(
          ray,
          [
            {
              transform: "translate(" + (i - 4) * 90 + "px,-55vh) scaleY(3)",
              opacity: 0,
            },
            { opacity: 1 },
            { transform: "translate(0,0)", opacity: 0 },
          ],
          510,
          i * 55,
        )
      }
    }
    burst(
      splash,
      x,
      y,
      color,
      48,
      kind === "portal" ? 260 : 420,
      kind === "portal" ? 300 : 780,
    )
  }
  setTimeout(() => splash.remove(), ms)
}
export function animateFight(f, previous) {
  if (reduce.matches) return
  const grid = document.querySelector(".grid")
  if (!grid) return
  const rect = grid.getBoundingClientRect()
  const tiles = grid.querySelectorAll(".tile")
  const point = (pos) => {
    const t = tiles[f.side ? 41 - pos : pos].getBoundingClientRect()
    return [t.left - rect.left + t.width / 2, t.top - rect.top + t.height / 2]
  }
  for (const el of grid.querySelectorAll("[data-key]")) {
    const box = el.getBoundingClientRect(),
      old = previous.get(el.dataset.key)
    if (old && (old.x !== box.x || old.y !== box.y))
      el.animate(
        [
          {
            transform:
              "translate(" + (old.x - box.x) + "px," + (old.y - box.y) + "px)",
          },
          { transform: "none" },
        ],
        285,
      )
    previous.delete(el.dataset.key)
  }
  for (const box of previous.values())
    burst(
      grid,
      box.x - rect.x + box.width / 2,
      box.y - rect.y + box.height / 2,
      "#ffd68a",
      9,
      60,
    )
  for (const e of f.events) {
    const [x, y] = point(e.from),
      [endX, endY] = point(e.to)
    const color = e.heal != null ? "#62ffbe" : e.cast ? "#ffc866" : "#a4ddff"
    const projectile = spark(grid, x, y, color, "projectile")
    run(
      projectile,
      [
        { transform: "scale(.6)" },
        {
          transform:
            "translate(" +
            (endX - x) +
            "px," +
            (endY - y) +
            "px) scale(" +
            (e.cast ? 2.8 : 1) +
            ")",
        },
      ],
      180,
    )
    if (e.cast) burst(grid, endX, endY, color, 6, 44, 120)
    const text = spark(grid, endX - 10, endY - 6, color, "damage")
    text.textContent = e.heal != null ? "+" + e.heal : "−" + e.amount
    run(
      text,
      [
        { transform: "translateY(0)" },
        { transform: "translateY(-26px)", opacity: 0 },
      ],
      380,
      120,
    )
  }
}
