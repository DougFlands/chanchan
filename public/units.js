// Season I · The missing thirteenth chime. Portraits follow the two 6×5 atlases.
export const clans = [
  "赤炉",
  "青庭",
  "观星",
  "机巧",
  "梦境",
  "深潮",
  "花笺",
  "霜峰",
  "夜幕",
  "曦光",
]
export const colors = [
  "#ff967f",
  "#91e79d",
  "#99beff",
  "#ffc57a",
  "#c99aff",
  "#64e3d8",
  "#ffaed1",
  "#bfe9ff",
  "#c7b6de",
  "#ffe18a",
]
export const roles = [
  "守卫",
  "斗士",
  "游侠",
  "术士",
  "医师",
  "幻刃",
  "咒师",
  "领航",
]
export const traits = [...clans, ...roles]
export const benefits = [
  ["atk", 14, "攻击 +%"],
  ["hp", 16, "生命 +%"],
  ["mana", 15, "初始法力 +"],
  ["guard", 9, "减伤 +%"],
  ["power", 25, "技能强度 +%"],
  ["drain", 10, "吸血 +%"],
  ["regen", 2, "每秒回复最大生命 %"],
  ["armor", 8, "初始护盾 %"],
  ["crit", 16, "暴击率 +%"],
  ["aura", 6, "全队生命 +%"],
  ["guard", 9, "减伤 +%"],
  ["hp", 16, "生命 +%"],
  ["crit", 17, "暴击率 +%"],
  ["power", 27, "技能强度 +%"],
  ["regen", 2, "每秒回复最大生命 %"],
  ["drain", 14, "吸血 +%"],
  ["mana", 17, "初始法力 +"],
  ["inspire", 6, "全队攻击 +%"],
]
export function tiers(id) {
  return id < 10 ? [2, 4, 6] : [2, 4]
}
export function synergies(board) {
  const count = traits.map(() => 0)
  for (const id of new Set(board.filter((u) => u.pos < 21).map((u) => u.id))) {
    const { clan, role } = units[id]
    count[clan]++
    count[10 + role]++
  }
  return count
    .map((n, id) => ({ id, n, level: tiers(id).filter((v) => n >= v).length }))
    .filter((t) => t.n)
    .sort((a, b) => b.level - a.level || b.n - a.n)
}
export function benefit(id, level = 1) {
  const [, v, s] = benefits[id]
  return s.replace(/(?=%)|$/, (k, i) =>
    i === s.length ? " " + v * level : v * level,
  )
}
export const spells = {
  nova: "轰击目标及其相邻敌人",
  ward: "打击目标，并获得等量护盾",
  siphon: "汲取目标生命，回复伤害的 65%",
  bolt: "打击生命最低的敌人",
  heal: "治疗生命比例最低的友军，并对目标造成一半伤害",
  arc: "连锁攻击最多三名敌人",
  freeze: "重击并定身目标两拍",
  wave: "伤害目标，并为全队附加 35% 等值护盾",
  cleave: "冲击自身两格内的敌人",
  echo: "伤害全体敌人",
  volley: "连击目标三次",
  mark: "打击目标并使其本场受到的伤害增加 15%",
}
// A signature combines a gesture, a visible magical form and a combat rule.
// These data also drive the live practice stage and the in-game codex.
export const patterns = {
  splash: "主目标 85%，同格周围最多两人各受 30% 伤害",
  shell: "造成 90% 伤害，获得攻击力 20% 的护盾",
  sweep: "造成 85% 伤害，近身另一名敌人受 45% 伤害",
  twin: "分两段命中，每段 53% 伤害",
  spark: "每第三击追加一次 48% 的追击",
  drain: "造成 95% 伤害，吸取造成伤害的 16%",
  balm: "造成 85% 伤害，治疗最虚弱的同伴，回复量为攻击力的 28%",
  crush: "每第三击造成 150% 伤害，其余为 88%",
  seek: "优先锁定范围内生命最低的敌人",
  fork: "造成 84% 伤害，折射至第二个目标造成 38% 伤害",
  focus: "普攻造成 90% 伤害，额外恢复 6 点法力",
  hunt: "对不足半血的敌人多造成 28% 伤害",
  thrust: "冲击正后方一格的敌人，额外造成 50% 伤害",
  tide: "造成 92% 伤害，每第三击为队友各加攻击力 12% 的护盾",
  scatter: "分三段命中，每段 36% 伤害",
  pulse: "每第四击对其余敌人各追加 18% 伤害",
}
const signatures = [
  ["火漆信", "lob", "page", "splash"],
  ["龙鳞顶撞", "ram", "crest", "shell"],
  ["烈虎拍", "rake", "claw", "sweep"],
  ["火花连珠", "draw", "spark", "scatter"],
  ["凤凰翔羽", "fan", "feather", "tide"],
  ["余烬回旋", "spin", "fang", "drain"],
  ["凝露", "weave", "drop", "balm"],
  ["扎根震地", "slam", "leaf", "shell"],
  ["翠叶穿云", "draw", "leaf", "thrust"],
  ["风铃花", "lob", "flower", "tide"],
  ["灵鹿跃", "leap", "branch", "fork"],
  ["吹叶成林", "fan", "leaf", "pulse"],
  ["寻星飞梭", "draw", "star", "seek"],
  ["夜猫扑", "leap", "claw", "twin"],
  ["重晶坠", "slam", "crystal", "crush"],
  ["双轨星环", "orbit", "ring", "shell"],
  ["弯月飞返", "wing", "moon", "fork"],
  ["飞星入夜", "fall", "star", "splash"],
  ["齿轮回飞", "whirl", "cog", "spark"],
  ["摆锤", "ram", "cog", "shell"],
  ["熔铜叩", "slam", "cube", "sweep"],
  ["金羽突袭", "lunge", "feather", "hunt"],
  ["逆行刻度", "orbit", "dial", "twin"],
  ["授时鸣钟", "fall", "crown", "pulse"],
  ["棉花糖", "lob", "cloud", "balm"],
  ["双面戏法", "spin", "page", "twin"],
  ["泡泡扑击", "weave", "bubble", "spark"],
  ["梦丝", "beam", "ring", "focus"],
  ["撕裂镜面", "rake", "crystal", "thrust"],
  ["梦月升起", "orbit", "moon", "pulse"],
  ["泡沫盾击", "ram", "bubble", "shell"],
  ["浪涌", "lunge", "wave", "drain"],
  ["双生珍珠", "orbit", "bubble", "balm"],
  ["唤潮", "fall", "drop", "seek"],
  ["鱼尾连扫", "spin", "scale", "scatter"],
  ["龙息", "beam", "wave", "splash"],
  ["花瓣寄语", "whirl", "page", "focus"],
  ["弦歌", "weave", "note", "tide"],
  ["锦簇撞击", "ram", "flower", "shell"],
  ["折扇飞旋", "spin", "fan", "scatter"],
  ["春之回响", "fan", "note", "balm"],
  ["绯色花雨", "fall", "flower", "pulse"],
  ["翻身雪球", "leap", "snow", "spark"],
  ["极地流羽", "draw", "crystal", "seek"],
  ["寒岩擂地", "slam", "snow", "shell"],
  ["雪豹掠爪", "lunge", "claw", "sweep"],
  ["霜翼", "wing", "feather", "tide"],
  ["冰棱折光", "beam", "crystal", "fork"],
  ["墨影羽", "wing", "fang", "seek"],
  ["镜面窥光", "beam", "lens", "focus"],
  ["夜幕突刺", "lunge", "fang", "drain"],
  ["偶线牵星", "weave", "star", "balm"],
  ["狼牙撕裂", "rake", "fang", "hunt"],
  ["黑曜飞旋", "whirl", "moon", "fork"],
  ["朝霞", "weave", "sun", "balm"],
  ["扑日", "leap", "sun", "crush"],
  ["金轮横扫", "spin", "sun", "shell"],
  ["破晓钟声", "orbit", "sun", "tide"],
  ["灿阳", "beam", "sun", "pulse"],
  ["三重龙耀", "wing", "sun", "scatter"],
]
export const ascension = [
  "",
  "技能回响",
  "施法护盾",
  "星火追击",
  "群星扩散",
  "全场星陨",
]

// Each school gives its students a different third basic attack.
export const thirdHit = [
  "追击目标，造成 36% 伤害",
  "回复自身 3% 最大生命",
  "额外回复 14 法力",
  "获得攻击力 45% 的护盾",
  "再攻击最远的敌人，造成 32% 伤害",
  "治疗最虚弱的友军，回复攻击力的 40%",
  "全队各回复 3 法力",
  "为生命比例最低的友军附加攻击力 50% 的护盾",
  "追击生命最低的敌人，造成 30% 伤害",
  "全队获得攻击力 9% 的护盾",
]
export const awakening = [
  "",
  "追加 65% 伤害",
  "获得 9% 最大生命护盾",
  "追击另一目标 125%",
  "最多追击三人 90%",
  "全场追加 165% 伤害",
]
// [student, profession, named spell, effect, base spell multiplier]
const roster = [
  ["烁米", 3, "飞焰信笺", "nova", 165],
  ["赤缨", 0, "龙鳞护心", "ward", 205],
  ["斑斑", 1, "猛虎啸", "cleave", 185],
  ["柯燃", 2, "焰火排练", "volley", 119],
  ["灼羽", 7, "凤凰随行", "wave", 250],
  ["无烬", 5, "熔夜之契", "siphon", 380],
  ["茵铃", 4, "第一颗露珠", "heal", 285],
  ["老年轮", 0, "根系壁垒", "ward", 210],
  ["薄荷", 2, "穿林一箭", "bolt", 275],
  ["芙蕾", 4, "百草温室", "heal", 415],
  ["金枝鹿", 7, "明林结界", "wave", 230],
  ["森歌", 6, "万叶来信", "echo", 155],
  ["小弦", 2, "寻星镜", "mark", 196],
  ["夜瞳", 5, "流光猫爪", "volley", 100],
  ["晶垒", 0, "极星禁锢", "freeze", 205],
  ["希里安", 7, "轨道偏转", "wave", 220],
  ["望望", 6, "月轮连缀", "arc", 180],
  ["洛弥", 3, "星河倒悬", "nova", 275],
  ["钉梨", 2, "速写齿轮", "volley", 84],
  ["咔嗒", 0, "铜钟回震", "ward", 217],
  ["白须匠", 1, "发条重锤", "freeze", 199],
  ["鎏雀", 5, "短路闪击", "bolt", 310],
  ["里奥", 6, "逆向游标", "mark", 298],
  ["昼刻", 7, "王冠整点", "echo", 133],
  ["枕糖", 4, "安眠铃", "heal", 275],
  ["笑面生", 5, "换牌戏法", "siphon", 237],
  ["雾团", 6, "昏睡泡泡", "freeze", 185],
  ["维奥", 3, "梦的涟漪", "arc", 170],
  ["紫晶翼", 1, "裂镜咆哮", "cleave", 234],
  ["长眠君", 6, "群星入梦", "echo", 142],
  ["啵蓝", 0, "气泡结界", "ward", 192],
  ["帆里", 1, "浪尖突进", "siphon", 230],
  ["汐珞", 4, "珍珠回音", "heal", 362],
  ["岚船长", 2, "风暴坐标", "mark", 257],
  ["沧鳞", 5, "暗礁之舞", "volley", 120],
  ["环海龙", 3, "涨潮警报", "nova", 266],
  ["书桃", 6, "夹页花瓣", "mark", 186],
  ["绯音", 7, "和弦伴奏", "wave", 175],
  ["团锦", 0, "重瓣花盾", "ward", 250],
  ["千纸", 5, "折扇三叠", "volley", 111],
  ["笛茵", 4, "复苏序曲", "heal", 396],
  ["春遥", 3, "落英三千", "echo", 151],
  ["团雪", 5, "雪球偷袭", "bolt", 260],
  ["北羽", 2, "冰晶标记", "mark", 205],
  ["松爷", 0, "冻土之墙", "ward", 235],
  ["点霜", 1, "雪崩冲撞", "cleave", 200],
  ["霜翎", 7, "极地航线", "wave", 245],
  ["凛冬爵", 6, "寒流封印", "freeze", 375],
  ["鸦礼", 2, "羽墨速记", "bolt", 249],
  ["璃侦", 6, "推理停格", "freeze", 176],
  ["影行", 5, "暮色回收", "siphon", 253],
  ["缃偶", 4, "提线缝合", "heal", 360],
  ["玄风", 1, "狼群夜袭", "cleave", 232],
  ["暮纱", 3, "暗幕降临", "arc", 217],
  ["晞禾", 4, "晨光早餐", "heal", 304],
  ["绒狮", 1, "小太阳", "cleave", 163],
  ["金律", 0, "日轮坚守", "ward", 240],
  ["黎翁", 7, "迎曦颂", "wave", 210],
  ["曜娜", 3, "灿烂光束", "arc", 180],
  ["朝龙", 2, "破晓三连", "volley", 137],
]
const costs = [
  [1, 1, 2, 3, 4, 5],
  [1, 2, 2, 3, 4, 5],
  [1, 1, 2, 3, 4, 5],
  [1, 1, 2, 3, 3, 4],
  [1, 2, 2, 3, 4, 5],
  [1, 2, 2, 3, 4, 5],
  [1, 1, 2, 3, 4, 5],
  [1, 1, 2, 3, 4, 4],
  [1, 2, 2, 3, 4, 5],
  [1, 1, 2, 3, 4, 5],
]
export const units = roster.map(([name, role, skill, effect, power], id) => {
  const clan = Math.floor(id / 6),
    cost = costs[clan][id % 6]
  const [attack, motion, glyph, pattern] = signatures[id]
  const scale = 1 + (cost - 1) * 0.18
  return {
    id,
    name,
    attack,
    motion,
    glyph,
    pattern,
    role,
    clan,
    cost,
    skill,
    effect,
    power,
    range: [1, 1, 4, 3, 3, 1, 3, 2][role],
    hp: Math.round(
      ([660, 575, 350, 365, 385, 455, 395, 450][role] + (id % 5) * 9) * scale,
    ),
    atk: Math.round(
      ([40, 55, 63, 58, 43, 68, 49, 51][role] + (id % 4)) * scale,
    ),
    mana: 65 + (id % 4) * 10,
  }
})
export const odds = [
  [100, 0, 0, 0, 0],
  [100, 0, 0, 0, 0],
  [75, 25, 0, 0, 0],
  [55, 32, 13, 0, 0],
  [40, 32, 25, 3, 0],
  [30, 36, 26, 7, 1],
  [20, 31, 32, 15, 2],
  [15, 22, 31, 26, 6],
  [10, 16, 25, 33, 16],
]
export const xp = [0, 0, 0, 6, 10, 16, 24, 32, 44, 0]
export const items = [
  ["焰石", "◆", "攻击 +20%", { atk: 20 }],
  ["月露", "◒", "初始法力 +30", { mana: 30 }],
  ["钢羽", "✧", "生命 +25%", { hp: 25 }],
  ["光砂", "✹", "技能强度 +35%", { power: 35 }],
  ["烈日之心", "☀", "攻击 +55%", { atk: 55 }],
  ["引星针", "➶", "攻击 +30%，初始法力 +40", { atk: 30, mana: 40 }],
  ["赤藤环", "✪", "攻击 +25%，生命 +35%", { atk: 25, hp: 35 }],
  ["天狼印", "✦", "攻击 +25%，暴击率 +40%", { atk: 25, crit: 40 }],
  ["潮汐壶", "◉", "初始法力 +65，吸血 +15%", { mana: 65, drain: 15 }],
  ["月神帷幕", "◐", "初始法力 +35，减伤 +22%", { mana: 35, guard: 22 }],
  ["星轨仪", "✵", "初始法力 +35，技能强度 +55%", { mana: 35, power: 55 }],
  ["城钟", "⬟", "生命 +60%", { hp: 60 }],
  ["羽翼书", "❀", "生命 +30%，技能强度 +45%", { hp: 30, power: 45 }],
  ["棱镜", "❖", "技能强度 +90%", { power: 90 }],
]
export function recipe(a, b) {
  return [
    [4, 5, 6, 7],
    [5, 8, 9, 10],
    [6, 9, 11, 12],
    [7, 10, 12, 13],
  ][a][b]
}
export const boons = [
  ["勤工奖学金", "立即获得 12 金币", { gold: 12 }],
  ["学分互认", "立即获得 12 经验", { exp: 12 }],
  ["防护实习", "全员减伤 +12%", { guard: 12 }],
  ["魔药加试", "全员吸血 +13%", { drain: 13 }],
  ["晨课铃", "全员初始法力 +25", { mana: 25 }],
  ["合唱排练", "全员技能强度 +32%", { power: 32 }],
  ["星图测绘", "全员暴击率 +24%", { crit: 24 }],
  ["校队集训", "全员攻击 +16%", { atk: 16 }],
  ["暖炉夜谈", "全员生命 +20%", { hp: 20 }],
  ["双份材料", "立刻获得焰石和钢羽", { loot: true }],
  ["复苏药水", "恢复 8 点学院生命，上限 40", { heart: 8 }],
  ["免单券", "每轮第一次刷新免费", { free: true }],
]
export const pets = [
  "灯尾",
  "莓巫",
  "泡芙",
  "镜豆",
  "桃邮",
  "小冕",
  "星夜",
  "芽鹿",
]
export const styles = ["鎏金星雨", "紫晶漩涡", "碧海涟漪", "寒月冰环"]
export const fxColors = ["#ffce66", "#dc97ff", "#56ffdf", "#93dcff"]
export const chapters = [
  [
    "未寄出的信",
    "入学典礼上，星钟敲了十三下。只有你和信使灯尾记得最后那一声。你们收到一封来自明天的信，落款是你的名字。",
  ],
  [
    "走错的温室",
    "信上的地图把八位见习生带进一座倒长的温室。青庭社的老年轮说，每年都有一个学生从合影里消失。",
  ],
  [
    "停在昨天的人",
    "你在天文台找到守钟人洛弥。她把自己的毕业日留在齿轮之间，好让所有被星钟遗忘的人都能多读一天书。",
  ],
  [
    "第十三响",
    "你们把失去的名字写进钟面。齿轮重新转动，毕业照里挤满了笑脸。明天的你终于不用再寄那封信了。",
  ],
]
export const chapterAt = (round) => Math.min(3, Math.floor((round - 1) / 4))
export const sellValue = (u) => units[u.id].cost * 3 ** (u.star - 1)
export const edicts = [
  ["奖学钟", "每轮额外获得 2 金币", "金"],
  ["研习钟", "每轮额外获得 2 经验", "研"],
  ["炼金钟", "每三轮额外获得一个随机材料", "炼"],
]
