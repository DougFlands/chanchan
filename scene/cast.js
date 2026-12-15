import * as T from "three"
import {
  pi,
  tau,
  group,
  ball,
  rock,
  drum,
  rod,
  block,
  plume,
  gem,
  band,
  mix,
  seal,
  shadow,
} from "./mesh.js"
import { units } from "../public/units.js"
// Body plan, hair or fur, cloth, head ornament, focus carried in hand.
const designs = [
  ["hero", 0xff572c, 0xc32831, "flare", "letter"],
  ["long", 0xcf253a, 0x9f1b31, "diadem", "wall"],
  ["tiger", 0xf69428, 0xac203a, "scarf", "fist"],
  ["pony", 0x9b2337, 0xa82629, "goggles", "bow"],
  ["long", 0xff6a31, 0x9c132c, "sun", "phoenix"],
  ["mask", 0x392036, 0x33192e, "horn", "twins"],
  ["elf", 0xb3dc54, 0x4ca74c, "bloom", "bell"],
  ["elder", 0x589446, 0x5b4229, "tree", "bark"],
  ["elf", 0x73e3b1, 0x147561, "laurel", "bow"],
  ["long", 0x935934, 0x45ad70, "garden", "flower"],
  ["deer", 0xffefbd, 0x228962, "antlers", "orb"],
  ["elf", 0x145e4a, 0x105b51, "antlers", "leaf"],
  ["bob", 0xb9bafa, 0x4869c9, "lens", "bow"],
  ["catgirl", 0x463489, 0x492798, "moon", "twins"],
  ["golem", 0x549acd, 0x2c5091, "prism", "fist"],
  ["hero", 0xcbdeff, 0x435ac4, "orbit", "orb"],
  ["owl", 0xd7ebff, 0x3b4cc6, "moon", "wing"],
  ["long", 0xb3a3fc, 0x4143aa, "hat", "moon"],
  ["bob", 0xab6535, 0x865429, "goggles", "cog"],
  ["robot", 0xd69946, 0x794a35, "dial", "fist"],
  ["elder", 0xffe8d2, 0x815231, "goggles", "cube"],
  ["bird", 0xdda64e, 0x70402c, "gear", "wing"],
  ["hero", 0xc06c30, 0x493753, "top", "disk"],
  ["long", 0xffe1a8, 0x9e5e3c, "orbit", "clock"],
  ["buns", 0xba82fa, 0xa14dbf, "stars", "bell"],
  ["hero", 0xf3b5ff, 0x8535bb, "mask", "letter"],
  ["slime", 0x9950fc, 0x513083, "hat", "none"],
  ["elf", 0xb27be3, 0x7039c8, "hood", "orb"],
  ["dragon", 0xb051f0, 0x6124b4, "prism", "wing"],
  ["mask", 0x3c2459, 0x4c166e, "crown", "moon"],
  ["fin", 0x81e9f3, 0x0287bd, "sailor", "wall"],
  ["hero", 0x149ebe, 0x21508a, "sailor", "wave"],
  ["long", 0x8bbefe, 0x2076ab, "stars", "pearl"],
  ["pony", 0x22767f, 0x173567, "pirate", "disk"],
  ["elf", 0x015561, 0x025f68, "prism", "twins"],
  ["dragon", 0x8ee8f3, 0x0463a7, "antlers", "wing"],
  ["buns", 0xffabb5, 0xe16187, "bloom", "book"],
  ["hero", 0xda3e7d, 0x992964, "cap", "harp"],
  ["flower", 0xffb1c3, 0xfd637d, "garden", "wall"],
  ["pony", 0x3c2036, 0xb8244d, "mask", "fan"],
  ["long", 0xf7a6b9, 0xbb3a6c, "garden", "flute"],
  ["long", 0x832042, 0x8f123e, "bloom", "flower"],
  ["bear", 0xf1fbff, 0x458ed2, "goggles", "snow"],
  ["pony", 0x85545a, 0x8cb4cc, "fur", "bow"],
  ["elder", 0xe2eeff, 0x38528e, "fur", "wall"],
  ["tiger", 0xdaefff, 0x5373b5, "fur", "fist"],
  ["long", 0xb3d1fa, 0x4867be, "diadem", "wing"],
  ["hero", 0xbedbff, 0x2e5991, "prism", "ice"],
  ["bird", 0x433460, 0x38235f, "top", "wing"],
  ["long", 0xba99e0, 0x47275e, "lens", "lens"],
  ["mask", 0x453056, 0x442467, "hood", "twins"],
  ["buns", 0xb788c6, 0x341942, "crown", "doll"],
  ["wolf", 0x413557, 0x391e47, "scarf", "claw"],
  ["long", 0x331e45, 0x541568, "moon", "moon"],
  ["hero", 0xffb52e, 0xe68825, "laurel", "bread"],
  ["lion", 0xfac354, 0xc07423, "sun", "fist"],
  ["long", 0xffd26e, 0xb17726, "diadem", "wall"],
  ["elder", 0xfff6dc, 0xb36a22, "sun", "clock"],
  ["elf", 0xffe3b7, 0xd18323, "sun", "sun"],
  ["dragon", 0xffc453, 0xcc611c, "sun", "wing"],
]
const familiars = [
  ["fox", 0xff9938, 0x3247a4, "scarf", "none"],
  ["cat", 0xaa7ae3, 0x6b3abc, "hat", "none"],
  ["dragon", 0x46d7bc, 0x198887, "fin", "wing"],
  ["owl", 0xe6ecff, 0x5177bf, "lens", "wing"],
  ["bunny", 0xffbbcf, 0xe96a9e, "bloom", "letter"],
  ["lion", 0xffad2b, 0xbf3b27, "crown", "none"],
  ["wolf", 0x3e4281, 0x5a5ac3, "moon", "wing"],
  ["deer", 0xa2cf6e, 0x2c935e, "antlers", "none"],
]
export const elements = [
  0xff541e, 0x63ec62, 0x55adff, 0xffad2d, 0xcc58ff, 0x00edff, 0xff609b, 0x62dfff, 0xc855ff,
  0xffca30,
]
const trim = 0xf6b342,
  ivory = 0xfff0c4,
  navy = 0x151536,
  white = 0xfffaf7
const templates = new Map()
const is = (kind, types) => types.split(" ").includes(kind)
function joint(parent, name, x, y, z) {
  const g = group(parent, x, y, z)
  g.name = name
  return g
}
function bloom(g, x, y, z, col, size) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    ball(
      g,
      i % 2 ? col : mix(col, white, 0.32),
      x + Math.cos(a) * size * 0.64,
      y + Math.sin(a) * size * 0.64,
      z,
      size * 0.53,
      size * 0.51,
      size * 0.38,
      7,
    )
  }
  ball(g, trim, x, y, z + size * 0.33, size * 0.4)
}
function coronet(g, y, r, n, accent) {
  band(g, trim, 0, y, 0, r, 0.043)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n,
      x = Math.sin(a),
      z = Math.cos(a)
    const high = i % 2 ? 0.145 : 0.24
    gem(g, trim, x * r, y + 0.051, z * r, 0.087, high, 0.089, -x * 0.22)
    ball(g, ivory, x * (r + 0.015), y + high, z * r, 0.031)
    if (!(i % 2)) gem(g, accent, x * (r + 0.057), y + 0.054, z * (r + 0.057), 0.042, 0.07, 0.049)
  }
}
function eyes(h, face, fur, c, id, animal) {
  const dark = is(face, "robot golem slime")
  for (const s of [-1, 1]) {
    const x = s * 0.151
    if (!dark) {
      ball(h, 0xe88584, s * 0.242, -0.126, 0.327, 0.064, 0.027, 0.026, 8)
      ball(h, 0x281936, x, -0.032, 0.389, 0.069, 0.098, 0.054)
      ball(h, mix(c, navy, 0.53), x, -0.064, 0.422, 0.057, 0.068, 0.029)
      ball(h, c, x, -0.092, 0.44, 0.037, 0.019, 0.009)
      ball(h, white, x - 0.021, 0.004, 0.446, 0.026)
      ball(h, white, x + 0.026, -0.068, 0.451, 0.011)
      if (is(face, "wolf tiger dragon mask bird") || !animal) {
        const eyebrow = ball(
          h,
          animal ? navy : mix(fur, navy, 0.46),
          s * 0.158,
          0.077,
          0.397,
          0.094,
          0.019,
          0.019,
        )
        eyebrow.r.z = s * (id % 2 ? 0.28 : 0.12)
      }
    } else {
      gem(h, 0xf5fffc, x, -0.043, 0.423, 0.056, 0.11, 0.044, s * 0.28)
      ball(h, c, x, -0.063, 0.417, 0.092, 0.08, 0.032, 8)
    }
  }
  if (is(face, "owl bird")) {
    gem(h, 0xfb9c12, 0, -0.143, 0.423, 0.084, 0.118, 0.144)
  } else if (animal && !dark && face !== "flower") {
    for (const s of [-1, 1]) ball(h, ivory, s * 0.062, -0.175, 0.383, 0.119, 0.084, 0.088)
    ball(h, navy, 0, -0.124, 0.463, 0.055, 0.033, 0.033)
  } else if (!dark) {
    ball(h, 0x932b47, 0, -0.175, 0.374, 0.043, 0.016, 0.021)
    if (face === "mask") {
      for (let i = -2; i <= 2; i++)
        gem(
          h,
          i === 0 ? trim : navy,
          i * 0.071,
          -0.21 + 0.028 * Math.abs(i),
          0.349 - i * i * 0.006,
          0.088,
          0.157,
          0.071,
        )
    }
  }
}
function hairstyle(h, kind, fur, accent, skin, id) {
  const long = is(kind, "long pony catgirl elf buns elder")
  ball(h, mix(fur, navy, 0.15), 0, 0.107, -0.075, 0.458, 0.444, 0.433)
  if (long) {
    for (const i of [-2, -1, 0, 1, 2]) {
      const len = kind === "pony" ? 0.51 : 0.71 + Math.abs(i) * 0.09
      plume(
        h,
        i % 2 ? fur : mix(fur, navy, 0.23),
        [i * 0.14, 0.2, -0.25],
        [i * 0.23, -0.32, -0.44],
        [i * 0.255, -len, -0.4 + Math.abs(i) * 0.16],
        0.174,
      )
    }
  }
  for (const s of [-1, 1]) {
    if (kind === "elf") {
      plume(
        h,
        skin,
        [s * 0.293, -0.046, 0.07],
        [s * 0.563, -0.028, -0.022],
        [s * 0.731, 0.168, -0.06],
        0.09,
      )
      gem(h, trim, s * 0.442, -0.13, 0.095, 0.043, 0.095)
    }
    plume(
      h,
      fur,
      [s * 0.234, 0.32, 0.218],
      [s * 0.463, 0.015, 0.141],
      [s * (long ? 0.44 : 0.37), long ? -0.52 : -0.27, 0.236],
      0.134,
      0.75,
    )
    if (is(kind, "hero mask"))
      for (let j = 0; j < 4; j++) {
        plume(
          h,
          j % 2 ? fur : mix(fur, white, 0.14),
          [0, 0.255, 0.12],
          [s * 0.366, 0.255 + j * 0.04, 0.015 - j * 0.075],
          [s * (0.62 - 0.066 * j), 0.073 + j * 0.17, -0.058 - j * 0.097],
          0.115,
        )
      }
    if (kind === "buns") {
      ball(h, fur, s * 0.345, 0.391, -0.13, 0.232, 0.205, 0.26)
      band(h, trim, s * 0.347, 0.405, -0.1, 0.188, 0.019, pi * 0.43)
    }
    if (kind === "elder") {
      plume(h, fur, [0, -0.135, 0.36], [s * 0.26, -0.218, 0.46], [s * 0.4, -0.12, 0.41], 0.103)
      plume(h, fur, [s * 0.15, -0.23, 0.208], [s * 0.1, -0.437, 0.39], [0, -0.67, 0.3], 0.16)
    }
  }
  if (kind === "pony") {
    plume(h, fur, [0, 0.42, -0.215], [0.12, 0.733, -0.678], [0.25, -0.52, -0.67], 0.235)
    band(h, trim, 0, 0.435, -0.345, 0.163, 0.04, 0)
  }
  const sweep = id % 2 ? 1 : -1
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.146
    const tip = kind === "hero" ? 0.118 : kind === "bob" ? 0.08 : 0.04
    plume(
      h,
      i % 2 ? fur : mix(fur, white, 0.086),
      [x * 0.74, 0.418, 0.081],
      [x + sweep * 0.101, 0.352, 0.433 - Math.abs(x) * 0.25],
      [
        x - sweep * 0.056,
        tip + 0.055 * Math.sin(i * 3 + id) - Math.abs(x) * 0.13,
        0.455 - Math.abs(x) * 0.24,
      ],
      0.13,
      0.62,
    )
  }
  if (id % 3 === 0) plume(h, fur, [0, 0.396, 0], [-0.17, 0.83, -0.13], [0.2, 0.615, -0.066], 0.073)
}
function headpiece(h, style, fur, robe, c, id) {
  switch (style) {
    case "hat":
      drum(h, navy, 0, 0.287, 0, 0.702, 0.74, 0.055, 20)
      band(h, trim, 0, 0.284, 0, 0.721, 0.018)
      drum(h, robe, 0, 0.506, 0, 0.229, 0.463, 0.431, 13)
      plume(h, robe, [0, 0.611, 0], [0.087, 1.073, 0], [0.478, 0.78, 0.075], 0.194, 1)
      band(h, trim, 0, 0.418, 0, 0.399, 0.048)
      gem(h, c, 0.028, 0.43, 0.41, 0.139, 0.165, 0.061)
      gem(h, trim, 0.468, 0.723, 0.088, 0.062, 0.102)
      break
    case "top":
    case "sailor":
    case "cap":
    case "pirate": {
      const color = style === "sailor" ? white : navy
      drum(h, color, 0, 0.27, 0.027, 0.53, 0.556, 0.06)
      const height = style === "top" ? 0.428 : 0.202
      drum(h, color, 0, 0.3 + height * 0.5, 0, 0.44, 0.403, height)
      band(h, trim, 0, 0.36, 0, 0.417, 0.032)
      gem(h, trim, 0, 0.399, 0.44, 0.076, 0.103)
      if (style === "pirate" || style === "cap") {
        plume(h, c, [0.219, 0.343, 0.23], [0.61, 0.619, 0.155], [0.568, 0.87, 0], 0.131)
        for (const s of [-1, 1])
          plume(h, navy, [0, 0.27, 0.26], [s * 0.478, 0.33, 0.184], [s * 0.734, 0.57, 0.125], 0.15)
      }
      break
    }
    case "crown":
      coronet(h, 0.411, 0.33, 8, c)
      break
    case "orbit":
    case "sun":
      for (let j = 0; j < 12; j++) {
        const a = (j * pi) / 6,
          r = 0.592
        gem(
          h,
          trim,
          r * Math.cos(a),
          0.26 + r * Math.sin(a),
          -0.319,
          0.056,
          j % 3 === 0 ? 0.191 : 0.095,
          0.045,
          a - pi / 2,
        )
      }
      band(h, trim, 0, 0.26, -0.337, 0.558, 0.031, 0.035)
      if (style === "orbit") band(h, ivory, 0, 0.38, 0, 0.625, 0.02, 0.97, 0.1, 0.32)
      break
    case "goggles":
    case "lens":
      for (const s of [-1, 1]) {
        const y = style === "goggles" ? 0.298 : -0.031,
          x = s * (style === "goggles" ? 0.165 : 0.153)
        band(h, trim, x, y, 0.457, 0.138, 0.022, 0)
        if (style === "goggles") ball(h, 0x603444, x, y, 0.449, 0.132, 0.128, 0.046)
        ball(h, white, x - 0.058, y + 0.044, 0.497, 0.022)
      }
      block(h, trim, 0, style === "goggles" ? 0.3 : -0.02, 0.46, 0.05, 0.025, 0.04)
      break
    case "hood":
    case "fur":
      ball(h, robe, 0, 0.136, -0.149, 0.528, 0.513, 0.435)
      for (let j = 0; j < 11; j++)
        ball(
          h,
          style === "fur" ? white : mix(robe, navy, 0.55),
          Math.cos((j * pi) / 10) * 0.438,
          0.068 + Math.sin((j * pi) / 10) * 0.376,
          0.141,
          0.117,
          0.112,
          0.16,
          8,
        )
      break
    case "mask":
      ball(h, ivory, 0.363, 0.218, 0.287, 0.171, 0.21, 0.106).r.z = -0.43
      for (const s of [-1, 1])
        gem(h, 0xb42a46, 0.355 + s * 0.081, 0.203 + s * 0.033, 0.39, 0.038, 0.055, 0.017, -0.39)
      break
    case "prism":
      for (let j = -2; j <= 2; j++)
        gem(
          h,
          mix(c, white, 0.22),
          j * 0.152,
          0.413,
          0.04,
          0.126,
          0.41 - 0.075 * Math.abs(j),
          0.121,
          -j * 0.254,
        )
      break
    case "diadem":
    case "moon":
    case "dial":
      band(h, trim, 0, 0.19, 0, 0.446, 0.023)
      if (style === "moon") band(h, ivory, 0, 0.268, 0.452, 0.092, 0.036, 0, 0, 2.3, 4.66)
      else gem(h, trim, 0, 0.255, 0.44, 0.126, 0.223, 0.062)
      gem(h, c, 0, 0.246, 0.491, 0.059, 0.094, 0.029)
      break
    case "bloom":
    case "garden":
    case "stars":
      for (let j = 0; j < (style === "garden" ? 7 : 2); j++) {
        const a = j * 0.385 + 0.44
        if (style === "stars")
          gem(h, ivory, 0.35 - j * 0.1, 0.301 - j * 0.12, 0.35, 0.073, 0.124, 0.05, 0.33)
        else
          bloom(
            h,
            Math.cos(a) * 0.409,
            0.155 + Math.sin(a) * 0.286,
            0.269,
            style === "garden" && j % 2 ? white : 0xff7094,
            0.135 - j * 0.003,
          )
      }
      break
    case "laurel":
    case "antlers":
    case "tree":
    case "horn":
    case "flare":
      for (const s of [-1, 1]) {
        const b = style === "horn" ? navy : trim
        if (is(style, "antlers tree horn")) {
          plume(
            h,
            b,
            [s * 0.27, 0.24, 0],
            [s * 0.625, 0.492, -0.18],
            [s * 0.404, 0.879, -0.111],
            0.087,
          )
          if (style !== "horn")
            for (let j = 0; j < 2; j++)
              rod(
                h,
                b,
                [s * 0.45, 0.48 + j * 0.14, -0.082],
                [s * (0.673 - j * 0.064), 0.566 + 0.19 * j, -0.077],
                0.046,
                0.01,
              )
        }
        if (!is(style, "antlers horn"))
          for (let j = 0; j < 3; j++)
            plume(
              h,
              style === "flare" ? 0xff8a20 : 0x8bcd3b,
              [s * 0.153, 0.224, 0.161],
              [s * 0.33, 0.312, 0.22],
              [s * (0.646 - 0.121 * j), 0.322 + j * 0.165, 0.11],
              0.083,
            )
      }
      break
  }
}
function beast(h, kind, fur, c) {
  for (const s of [-1, 1]) {
    if (is(kind, "wolf tiger fox lion cat catgirl bunny bear deer dragon owl")) {
      const round = is(kind, "tiger lion bear")
      if (round) {
        ball(h, fur, s * 0.316, 0.281, 0, 0.185, 0.176, 0.113)
        ball(h, 0xf4a184, s * 0.316, 0.282, 0.08, 0.115, 0.113, 0.064)
      } else {
        const x = kind === "deer" ? 0.65 : kind === "bunny" ? 0.34 : 0.46
        const y = kind === "bunny" ? 0.94 : kind === "deer" ? 0.35 : 0.649
        plume(
          h,
          fur,
          [s * 0.226, 0.18, 0],
          [s * (x + 0.026), y * 0.77, -0.03],
          [s * x, y, -0.06],
          0.161,
        )
        plume(
          h,
          0xf4a3a5,
          [s * 0.273, 0.244, 0.09],
          [s * x, y * 0.72, 0.061],
          [s * x, y * 0.94, -0.04],
          0.088,
          0.56,
        )
      }
    }
    if (is(kind, "dragon fin")) {
      for (let i = 0; i < 3; i++)
        plume(
          h,
          i === 1 ? ivory : c,
          [s * 0.284, 0.067 - i * 0.091, 0],
          [s * 0.477, 0.218 - i * 0.116, -0.056],
          [s * 0.701, 0.28 - i * 0.212, -0.23],
          0.099,
        )
    }
    if (kind === "dragon")
      plume(
        h,
        trim,
        [s * 0.217, 0.303, 0.076],
        [s * 0.265, 0.512, -0.19],
        [s * 0.397, 0.64, -0.288],
        0.067,
      )
    if (is(kind, "wolf fox owl deer tiger cat lion")) {
      plume(
        h,
        ivory,
        [s * 0.142, -0.19, 0.31],
        [s * 0.412, -0.231, 0.148],
        [s * 0.538, -0.046, 0.07],
        0.126,
      )
    }
    if (kind === "tiger")
      for (let j = 0; j < 2; j++)
        gem(h, navy, s * 0.313, -0.012 + j * 0.109, 0.286, 0.151, 0.043, 0.052, s * 0.21)
    if (is(kind, "robot golem"))
      drum(h, trim, s * 0.381, -0.018, 0, 0.14, 0.16, 0.297, 10).r.z = s * 0.17
  }
  if (is(kind, "flower lion")) {
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13
      const col =
        kind === "flower" ? mix(fur, white, (i % 3) * 0.185) : i % 2 ? 0xff942a : 0xe56417
      ball(h, col, 0.417 * Math.sin(a), 0.398 * Math.cos(a), -0.087, 0.143, 0.225, 0.18, 9).r.z =
        -a
    }
  }
  if (kind === "robot") {
    band(h, trim, 0, 0.064, 0, 0.426, 0.047)
    rod(h, navy, [0, 0.37, 0], [0.086, 0.682, 0], 0.035)
    ball(h, c, 0.086, 0.67, 0, 0.087)
  }
  if (kind === "bird")
    plume(h, trim, [0, 0.343, 0.142], [0, 0.51, -0.27], [0, 0.642, -0.535], 0.134)
  if (kind === "tiger")
    for (let i = -1; i <= 1; i++)
      gem(h, navy, i * 0.085, 0.261, 0.32, 0.038, 0.14, 0.03, i * 0.098)
}
function relic(g, kind, tint, robe) {
  const dark = mix(robe, navy, 0.58)
  if (is(kind, "wall bark")) {
    drum(g, mix(robe, navy, 0.43), 0, -0.34, 0.217, 0.311, 0.319, 0.092, 8).r.x = pi / 2
    band(g, trim, 0, -0.34, 0.276, 0.307, 0.03, 0, 0, 0, tau, 8)
    gem(g, trim, 0, -0.34, 0.283, 0.151, 0.31, 0.037)
    gem(g, tint, 0, -0.34, 0.32, 0.071, 0.137, 0.035)
  } else if (kind === "bow") {
    band(g, trim, 0, -0.33, 0.062, 0.472, 0.034, 0, 0, -1.33, 2.66)
    rod(g, ivory, [0.112, 0.127, 0.065], [0.112, -0.791, 0.065], 0.009)
    for (const s of [-1, 1])
      plume(
        g,
        tint,
        [0.41, -0.33 + s * 0.145, 0.06],
        [0.48, -0.33 + s * 0.406, 0],
        [0.09, -0.33 + s * 0.582, 0.088],
        0.061,
      )
  } else if (is(kind, "letter book bread")) {
    block(g, kind === "letter" ? ivory : robe, 0, -0.312, 0.164, 0.389, 0.284, 0.093, 0.31).r.z =
      -0.26
    gem(g, trim, 0, -0.32, 0.241, 0.082, 0.111)
    if (kind === "bread") ball(g, 0xffcd68, 0.013, -0.276, 0.239, 0.233, 0.125, 0.141)
  } else if (kind === "fan") {
    for (let i = -3; i <= 3; i++) {
      const x = Math.sin(i * 0.286),
        y = Math.cos(i * 0.286)
      plume(
        g,
        i % 2 ? ivory : robe,
        [0, -0.387, 0.18],
        [x * 0.434, y * 0.434 - 0.39, 0.18],
        [x * 0.647, y * 0.647 - 0.387, 0.173],
        0.123,
        0.27,
      )
      rod(g, trim, [0, -0.387, 0.203], [x * 0.62, y * 0.62 - 0.387, 0.2], 0.012)
    }
  } else if (is(kind, "twins claw wave")) {
    plume(g, trim, [0, -0.324, 0], [0.175, -0.218, 0.405], [0.208, 0.064, 0.731], 0.103)
    plume(g, tint, [0, -0.363, 0], [0.069, -0.334, 0.415], [0.208, 0.064, 0.731], 0.082, 0.58)
  } else if (kind === "fist") {
    ball(g, dark, 0, -0.31, 0, 0.18, 0.205, 0.202, 8)
    drum(g, trim, 0, -0.194, 0, 0.188, 0.181, 0.064, 8)
    gem(g, tint, 0, -0.319, 0.187, 0.094, 0.108, 0.083)
  } else if (!is(kind, "none wing")) {
    rod(g, dark, [0, -0.78, 0.086], [0, 0.259, 0.086], 0.033)
    for (const y of [-0.71, 0.138, 0.226]) drum(g, trim, 0, y, 0.086, 0.061, 0.061, 0.056)
    if (is(kind, "clock cog disk lens sun harp")) {
      band(g, trim, 0, 0.296, 0.084, 0.199, 0.034, 0)
      if (is(kind, "cog clock"))
        for (let i = 0; i < 9; i++)
          block(
            g,
            trim,
            0.212 * Math.sin((i * tau) / 9),
            0.297 + 0.212 * Math.cos((i * tau) / 9),
            0.081,
            0.058,
            0.12,
            0.069,
          ).r.z = (-i * tau) / 9
      if (kind === "harp")
        for (let i = -2; i <= 2; i++) block(g, ivory, i * 0.064, 0.3, 0.082, 0.016, 0.31, 0.013)
      else ball(g, tint, 0, 0.296, 0.082, 0.121)
    } else if (kind === "flower") bloom(g, 0, 0.281, 0.08, tint, 0.187)
    else if (kind === "moon") band(g, ivory, 0, 0.31, 0.086, 0.163, 0.053, 0, 0, 1.13, 4.26)
    else if (kind === "bell") drum(g, trim, 0, 0.301, 0.086, 0.093, 0.19, 0.243)
    else if (kind === "cube") block(g, trim, 0, 0.261, 0.082, 0.45, 0.29, 0.279, 0.199)
    else if (kind === "ice" || kind === "leaf") gem(g, tint, 0, 0.311, 0.081, 0.162, 0.322, 0.143)
    else if (kind === "flute") drum(g, trim, 0, 0.19, 0.087, 0.045, 0.048, 0.492)
    else {
      ball(g, tint, 0, 0.294, 0.081, 0.138)
      band(g, trim, 0, 0.294, 0.081, 0.213, 0.021, 1.03)
    }
  }
}
export function look(id) {
  const [kind, fur, robe, ornament, prop] = id < 60 ? designs[id] : familiars[id - 60]
  const color = elements[units[id]?.clan] ?? fur
  return { kind, fur, robe, ornament, prop, color, accent: mix(color, fur, 0.27) }
}
function build(id, star) {
  const { kind, fur, robe, ornament, prop, color: c } = look(id)
  const animal = !is(kind, "hero long pony elder mask catgirl buns elf bob")
  const plated = is(kind, "robot golem") || units[id]?.role === 0
  const dark = mix(robe, navy, 0.58),
    skin = [0xffd3ae, 0xffceb2, 0xffd9b2, 0xbd7853, 0xffcca1, 0xffd4b1][id % 6]
  const trim2 = star === 3 ? 0xffdf73 : star === 2 ? 0xc3edff : trim
  const root = group()
  const body = joint(root, "body", 0, 0, 0)
  const h = joint(body, "head", 0, 1.113, 0.026)
  if (kind === "slime") {
    ball(body, fur, 0, 0.61, 0, 0.458, 0.435, 0.439)
    ball(body, ivory, 0, 0.53, 0.089, 0.415, 0.336, 0.319)
  } else {
    // Folded mantle and a belted tunic with contrasting piping.
    const small = animal && !plated
    drum(body, robe, 0, 0.514, 0, 0.194, small ? 0.303 : 0.349, 0.386, 12)
    drum(body, trim2, 0, 0.333, 0, 0.35, 0.36, 0.039, 12)
    ball(body, plated ? dark : robe, 0, 0.723, 0, plated ? 0.339 : 0.29, 0.282, 0.221)
    const length = animal ? 0.469 : 0.628
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.128
      plume(
        body,
        Math.abs(i) === 2 ? trim2 : dark,
        [x * 0.65, 0.796, -0.08],
        [x, 0.555, -0.331],
        [x * 1.623, 0.81 - length, -0.466],
        0.152,
        0.32,
      )
    }
    drum(body, dark, 0, 0.555, 0, 0.26, 0.269, 0.089, 14)
    block(body, trim2, 0, 0.558, 0.251, 0.124, 0.091, 0.032)
    for (const s of [-1, 1]) {
      block(body, trim2, s * 0.082, 0.709, 0.202, 0.044, 0.26, 0.035).r.z = s * 0.578
      if (plated) rock(body, trim2, 0.29 * s, 0.794, 0, 0.208, 0.13, 0.211, 1)
    }
    band(body, ornament === "scarf" ? robe : trim2, 0, 0.814, 0, 0.282, 0.06)
    gem(body, ivory, 0, 0.78, 0.281, 0.094, 0.11, 0.052)
    gem(body, c, 0, 0.79, 0.33, 0.051, 0.085, 0.03)
  }
  if (is(kind, "golem robot")) {
    rock(h, kind === "golem" ? fur : trim, 0, 0.027, 0, 0.478, 0.462, 0.429, 1)
    ball(h, navy, 0, -0.081, 0.212, 0.372, 0.239, 0.238)
  } else {
    ball(h, animal ? fur : skin, 0, 0.006, 0, 0.426, 0.41, 0.405, 18)
    if (animal && kind !== "slime") ball(h, ivory, 0, -0.139, 0.147, 0.385, 0.244, 0.262, 14)
  }
  if (animal || kind === "catgirl") beast(h, kind, fur, c)
  if (!animal) hairstyle(h, kind, fur, c, skin, id)
  eyes(h, kind, fur, c, id, animal)
  headpiece(h, ornament, fur, robe, c, id)
  if (star === 3) coronet(h, ornament === "hat" ? 0.721 : 0.569, 0.313, 6, 0xff9908)
  for (const s of [-1, 1]) {
    if (kind !== "slime") {
      const foot = joint(body, "leg" + s, s * 0.145, 0.41, 0)
      ball(foot, dark, 0, -0.165, 0, 0.107, 0.182, 0.121, 9)
      ball(foot, animal ? fur : navy, 0, -0.302, 0.059, 0.129, 0.103, 0.194, 10)
      drum(foot, trim2, 0, -0.214, 0.013, 0.124, 0.111, 0.053, 9)
      seal(foot)
      const arm = joint(body, "arm" + s, s * (plated ? 0.338 : 0.292), 0.787, 0.015)
      drum(arm, robe, 0, -0.146, 0, 0.13, 0.151, 0.299, 9)
      ball(arm, plated ? trim2 : robe, 0, -0.034, 0, 0.145, 0.138, 0.149, 9)
      drum(arm, trim2, 0, -0.248, 0, 0.153, 0.149, 0.044, 10)
      ball(arm, animal ? fur : skin, 0, -0.323, 0.032, 0.107, 0.119, 0.116, 9)
      if (s === 1 || is(prop, "twins claw fist")) relic(arm, prop, c, robe)
      seal(arm)
    }
    if (is(kind, "dragon owl bird") || prop === "wing" || prop === "phoenix" || star === 3) {
      const wing = joint(body, "wing" + s, s * 0.16, 0.8, -0.222)
      for (let j = 0; j < 5; j++) {
        const length = 0.64 - 0.046 * j
        const col = star === 3 ? (j % 2 ? trim2 : ivory) : j % 2 ? mix(c, ivory, 0.52) : fur
        plume(
          wing,
          col,
          [0, 0, 0],
          [s * length * 0.68, 0.13 - j * 0.082, -0.208],
          [s * length, 0.611 - j * 0.183, -0.31 - j * 0.063],
          0.124,
          0.43,
        )
      }
      seal(wing)
    }
  }
  if (animal && !is(kind, "slime robot golem flower bird owl")) {
    const tail = joint(body, "tail", 0, 0.446, -0.181)
    plume(
      tail,
      fur,
      [0, 0, 0],
      [-0.452, -0.213, -0.52],
      [-0.499, 0.519, -0.59],
      kind === "fox" ? 0.267 : 0.127,
    )
    plume(
      tail,
      ivory,
      [-0.43, 0.137, -0.537],
      [-0.53, 0.39, -0.6],
      [-0.522, 0.593, -0.662],
      kind === "fox" ? 0.159 : 0.079,
    )
    seal(tail)
  }
  seal(h)
  seal(body)
  if (star > 1 || units[id]?.cost === 5) {
    const halo = joint(root, "halo", 0, 0.063, 0)
    const col = star === 3 ? 0xffd552 : star === 2 ? 0xa4e2ff : trim
    band(halo, col, 0, 0, 0, 0.535, 0.015)
    for (let j = 0; j < 6; j++) {
      const a = (j * pi) / 3
      gem(halo, col, 0.56 * Math.cos(a), 0, 0.56 * Math.sin(a), 0.068, 0.038, 0.069)
    }
    seal(halo)
  }
  return root
}
export function character(id, star = 1) {
  const key = id + ":" + star
  if (!templates.has(key)) templates.set(key, build(id, star))
  const root = templates.get(key).clone()
  const rig = { root, id, star, ...look(id) }
  root.traverse((o) => {
    if (o.name) rig[o.name] = o
  })
  if (typeof document !== "undefined") rig.shade = shadow(root, 0, 0.028, 1.58)
  return rig
}
export function pose(r, time, walk, action, flinch, stun = 0) {
  const t = time + r.id * 3.96,
    cycle = Math.sin(time * 19),
    idle = Math.cos(t * 2.8)
  const { body, head } = r
  const p = action?.progress ?? 1
  const swing = p < 0.25 ? -Math.sin(p * 4 * pi) * 0.31 : Math.sin(((p - 0.25) / 0.75) * pi)
  const mid = Math.sin(p * pi),
    impact = Math.max(0, swing)
  const motion = units[r.id]?.motion
  const big = action?.cast ? 1.18 : 1
  const flying = is(r.kind, "owl slime bird")
  const jump = is(motion, "leap slam fall wing")
  body.position.y =
    (flying ? 0.175 + 0.082 * Math.sin(3 * t) : 0.016 + idle * 0.015) +
    Math.abs(cycle) * 0.052 * walk +
    mid * (jump ? 0.36 : 0.068) * big
  body.position.z =
    swing *
      (is(motion, "lunge ram leap") ? 0.78 : is(motion, "rake spin slam") ? 0.52 : 0.13) *
      big -
    flinch * 0.118
  body.rotation.x = 0.064 * walk + (0.24 * swing - flinch * 0.32) * big + (stun ? 0.19 : 0)
  body.rotation.y =
    motion === "spin"
      ? p * tau
      : motion === "whirl"
        ? -p * tau
        : swing * (motion === "rake" ? 1.58 : motion === "draw" ? 0.65 : 0.31)
  body.rotation.z = walk * cycle * 0.061 + flinch * 0.13
  head.rotation.x = -0.29 + Math.sin(t * 2) * 0.046 - jump * mid * 0.17
  head.rotation.y = Math.sin(t * 1.9) * 0.094 - swing * 0.145
  head.rotation.z = idle * 0.044
  for (const i of [-1, 1]) {
    const arm = r["arm" + i],
      leg = r["leg" + i],
      wing = r["wing" + i]
    if (arm) {
      let lift = motion === "ram" ? 0.98 : motion === "slam" || motion === "lob" ? 2.38 : 1.37
      if (i === -1 && !is(motion, "spin wing draw ram weave beam fan")) lift = 0.36
      arm.rotation.x = -0.263 + cycle * 0.536 * walk * i - mid * lift
      arm.rotation.y = -i * mid * (motion === "rake" ? 1.36 : 0.29)
      arm.rotation.z =
        i * (0.213 + idle * 0.053 + mid * (is(motion, "weave fan orbit spin") ? 1.436 : 0.22))
    }
    if (leg) leg.rotation.x = -cycle * 0.752 * walk * i + i * mid * 0.356
    if (wing) wing.rotation.y = i * (0.228 + Math.cos(t * 5) * 0.217 + impact * 0.622)
  }
  if (r.tail) r.tail.rotation.y = Math.sin(t * 3.2) * 0.472
  if (r.halo) r.halo.rotation.y = time * 0.866
  if (r.kind === "slime") body.scale.set(1 + 0.077 * idle, 1 - 0.096 * idle, 0.94 + mid * 0.17)
}
