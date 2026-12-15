// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * Artifact scoring after miao-plugin's ArtisMark / ArtisMarkCfg (66-point
 * normalised scale): a character's affix weights, adjusted by weapon and
 * set rules, score each artifact's main stat and substats; five pieces are
 * summed and graded D to MAX. A port of the rules in `rules.ts`, with the
 * same numbers as miao for the same panel. Scores are a linear rule and
 * cannot judge how balanced a build is: for fun and reference only.
 */

import { mainStatValue } from "@/domain/builds"
import { builds } from "@/domain/gameData"
import type { Artifact, SlotKey } from "@/domain/good"
import type { CharacterStats } from "@/domain/stats"
import {
  ATTR_KEYS,
  ATTR_VALUE,
  AVERAGE_ROLL,
  ELEMENT_DMG_KEYS,
  MAIN_ATTRS,
  MAIN_MIAO_KEY,
  type MiaoAttrKey,
  SET_ABBRS,
  SMALL_STAT_BASE,
  SUB_ATTRS,
  SUBSTAT_MIAO_KEY,
} from "./attrs"
import { RULES, type RuleAttr, type RuleConfig, type RuleInput, type RuleWeapon } from "./rules"
import {
  CHARACTER_KEYS,
  CHARACTER_META,
  DEFAULT_WEIGHTS,
  USEFUL_ATTR,
  WEAPON_NAMES,
  type Weights,
} from "./weights"

/** Slots in miao's order: flower is 1, circlet is 5. */
export const SLOT_ORDER: readonly SlotKey[] = ["flower", "plume", "sands", "goblet", "circlet"]

const MARK_CLASSES: readonly (readonly [string, number])[] = [
  ["D", 7],
  ["C", 14],
  ["B", 21],
  ["A", 28],
  ["S", 35],
  ["SS", 42],
  ["SSS", 49],
  ["ACE", 56],
  ["MAX", 70],
]

/** The grade of a score: the first class whose limit it is under; MAX at 70 and up. */
export function markClass(mark: number): string {
  for (const [name, limit] of MARK_CLASSES) if (mark < limit) return name
  return "MAX"
}

export type PanelInput = {
  /** GOOD character key. */
  characterKey: string
  /** GOOD element key, e.g. "pyro"; goblet matching and the Travelers' rules read it. */
  element: string
  constellation: number
  weapon?: { key: string; refinement: number }
  artifacts: readonly Artifact[]
  /** The character's panel stats with weapon and artifacts, as StatsCard shows them. */
  stats: CharacterStats
}

export type ScoredSubstat = {
  /** GOOD stat key. */
  key: string
  value: number
  /** The character's weight for this affix, 0 to 100. */
  weight: number
  /** Score contribution: weight times value over the biggest roll; a weight-100 roll is 100. */
  score: number
  /**
   * The value in effective rolls, value over the middle (0.85 of the biggest)
   * roll. Independent of the character's weight: the same affix has the same
   * roll count on every character, as in miao-plugin's panel display.
   */
  rolls: number
  /** How many rolls were put into the substat, estimated as its rounded `rolls`. */
  upgrades: number
}

export type ScoredArtifact = {
  artifact: Artifact
  slot: SlotKey
  /** 1 (flower) to 5 (circlet). */
  index: number
  score: number
  grade: string
  /** The slot's raw best score before normalising to 66. */
  pMax: number
  main: { key: string; value: number; weight: number; score: number }
  substats: ScoredSubstat[]
}

/** One affix across the five pieces: accumulated value, effective rolls and weight. */
export type AffixRow = { key: string; value: number; weight: number; rolls: number }

export type PanelScore = {
  /** classTitle, e.g. "菲谢尔-通用". */
  title: string
  /** The character's weights after weapon and set rules. */
  weights: Partial<Weights>
  artifacts: ScoredArtifact[]
  total: number
  grade: string
  /** 双暴分: artifact total crit value — crit main stats (such as a crit circlet) plus substats. */
  crit: number
  /**
   * Effective rolls across the artifacts' weighted substats, each value over
   * its middle roll; the character's weight decides which affixes count, not
   * how many rolls one is worth.
   */
  validRolls: number
  /** Substats with a weight, by effective rolls, highest first. */
  affixes: AffixRow[]
}

type AttrCfg = { weight: number; fixWeight: number; mark: number }
type AttrTable = Partial<Record<MiaoAttrKey, AttrCfg>>

type Cfg = {
  attrs: AttrTable
  posMaxMark: Record<string, number>
  title: string
  weights: Partial<Weights>
}

const attrOf = (attrs: AttrTable, key: string | undefined): AttrCfg | undefined =>
  key !== undefined && Object.hasOwn(attrs, key) ? attrs[key as MiaoAttrKey] : undefined

/** Up to maxLen affixes of list, best fixWeight first, leaving out banAttr. */
function getMaxAttr(
  attrs: AttrTable,
  list: readonly MiaoAttrKey[],
  maxLen = 1,
  banAttr = "",
): MiaoAttrKey[] {
  return list
    .filter(attr => attr !== banAttr && attrs[attr] !== undefined)
    .map(attr => ({ attr, mark: attrs[attr]?.fixWeight ?? 0 }))
    .sort((a, b) => b.mark - a.mark)
    .slice(0, maxLen)
    .map(entry => entry.attr)
}

/** miao's getMaxMark: the raw best score of each slot, and m<slot> the best main stat's weight. */
function getMaxMark(attrs: AttrTable): Record<string, number> {
  const ret: Record<string, number> = {}
  for (const idx of [1, 2, 3, 4, 5] as const) {
    let total = 0
    let mainMark = 0
    let mainAttr: MiaoAttrKey | undefined
    if (idx === 1) {
      mainAttr = "hpPlus"
    } else if (idx === 2) {
      mainAttr = "atkPlus"
    } else {
      const list = MAIN_ATTRS[idx]
      const candidates = getMaxAttr(attrs, list)
      const first = candidates[0]
      if (first !== undefined) {
        mainAttr = first
        mainMark = attrs[first]?.fixWeight ?? 0
        total += mainMark * 2
      } else {
        mainAttr = list[0]
      }
    }
    if (mainAttr !== undefined) {
      getMaxAttr(attrs, SUB_ATTRS, 4, mainAttr).forEach((attr, aIdx) => {
        total += (attrs[attr]?.fixWeight ?? 0) * (aIdx === 0 ? 6 : 1)
      })
    }
    ret[String(idx)] = total
    ret[`m${idx}`] = mainMark
  }
  return ret
}

/** miao's getMainMaxMark: the raw best score of a weighted slot with its actual main stat. */
function getMainMaxMark(attrs: AttrTable, mainKey: string): number {
  let total = (attrOf(attrs, mainKey)?.fixWeight ?? 0) * 2
  getMaxAttr(attrs, SUB_ATTRS, 4, mainKey).forEach((attr, aIdx) => {
    total += (attrs[attr]?.fixWeight ?? 0) * (aIdx === 0 ? 6 : 1)
  })
  return total
}

/** miao's getMainKey: a goblet matching the character's element counts as dmg. */
function mainKeyFor(idx: number, key: string, element: string, miaoName: string): string {
  if (!key || key === "recharge") return key
  // miao treats every goblet as anemo for Varka (avatar 10000128).
  if (idx === 4 && (key === element || miaoName === "法尔伽")) return "dmg"
  return key
}

const WEAPON_CFG: Record<string, { attr: keyof Weights; abbr?: string; max: number; min: number }> =
  {
    磐岩结绿: { attr: "hp", abbr: "绿剑", max: 30, min: 15 },
    猎人之径: { attr: "mastery", max: 20, min: 10 },
    薙草之稻光: { attr: "recharge", abbr: "薙刀", max: 20, min: 10 },
    护摩之杖: { attr: "hp", abbr: "护摩", max: 18, min: 10 },
  }
const FAVONIUS = /^西风(长枪|大剑|剑|猎弓|秘典)$/

function weaponSubKey(key: string): string | undefined {
  const stats = builds.weaponStats as unknown as Record<string, { sub?: { key: string } }>
  const sub = stats[key]?.sub
  if (!sub) return undefined
  return SUBSTAT_MIAO_KEY[sub.key]
}

/** The miao config: weights after rules, per-affix marks and slot maxima. */
function buildCfg(
  miaoName: string,
  element: string,
  input: PanelInput,
  weapon: RuleWeapon,
  artis: RuleInput["artis"],
): Cfg {
  const meta = CHARACTER_META[miaoName]
  const abbr = meta?.abbr ?? miaoName
  const baseAttr = meta?.baseAttr ?? { hp: 14000, atk: 230, def: 700 }

  const def = (attrWeight?: Partial<Weights>, title: string[] = []): RuleConfig => {
    const name = WEAPON_NAMES[input.weapon?.key ?? ""] ?? ""
    const weight: Partial<Weights> = {
      ...(attrWeight ?? USEFUL_ATTR[miaoName] ?? DEFAULT_WEIGHTS),
    }
    const check = (key: keyof Weights, max = 75, maxPlus = 75, isWeapon = true) => {
      const original = weight[key] ?? 0
      if (original < max) {
        const plus = isWeapon ? (maxPlus * (1 + weapon.affix / 5)) / 2 : maxPlus
        weight[key] = Math.min(Math.round(original + plus), max)
        return true
      }
      return false
    }
    const weaponCheck = (key: keyof Weights, maxAffix: number, minAffix: number, max = 100) => {
      const original = weight[key] ?? 0
      if (original === max) return false
      const plus = minAffix + ((maxAffix - minAffix) * (weapon.affix - 1)) / 4
      weight[key] = Math.min(Math.round(original + plus), max)
      return true
    }
    const pushed = [...title]
    const cfg = WEAPON_CFG[name]
    if ((weight.atk ?? 0) > 0 && cfg) {
      if (weaponCheck(cfg.attr, cfg.max, cfg.min)) pushed.push(cfg.abbr ?? name)
    }
    const maxWeight = Math.max(
      weight.atk ?? 0,
      weight.hp ?? 0,
      weight.def ?? 0,
      weight.mastery ?? 0,
    )
    if (artis.is("绝缘4") && check("recharge", maxWeight, 75, false)) pushed.push("绝缘4")
    if (FAVONIUS.test(name) && (weight.cpct ?? 0) < 100) {
      weight.cpct = 100
      pushed.push("西风")
    }
    return {
      title: `${abbr}-${pushed.length > 0 ? pushed.join("|") : "通用"}`,
      attrWeight: weight,
    }
  }

  const rule = (title: string, attrWeight?: Partial<Weights>): RuleConfig => ({
    title,
    attrWeight: attrWeight ?? {},
  })

  const custom = RULES[miaoName]
  let config: RuleConfig
  if (custom) {
    const attr: RuleAttr = {
      hp: input.stats.hp.total,
      atk: input.stats.atk.total,
      def: input.stats.def.total,
      mastery: input.stats.eleMas,
      cpct: input.stats.critRate_,
      cdmg: input.stats.critDMG_,
      recharge: input.stats.enerRech_,
    }
    config = custom({
      attr,
      elem: element,
      cons: input.constellation,
      weapon,
      artis,
      rule,
      def,
    })
  } else {
    config = def()
  }

  const attrs: AttrTable = {}
  for (const key of ATTR_KEYS) {
    const base = SMALL_STAT_BASE[key]
    const weight = config.attrWeight[base ?? (key as keyof Weights)]
    if (!weight) continue
    const value = ATTR_VALUE[key]
    if (!base) {
      attrs[key] = { weight, fixWeight: weight, mark: weight / value }
    } else {
      const plus = base === "atk" ? 520 : 0
      const baseValue = baseAttr[base] + plus
      attrs[key] = {
        weight,
        fixWeight: (weight * value * 100) / (ATTR_VALUE[base] * baseValue),
        mark: (weight * 100) / (ATTR_VALUE[base] * baseValue),
      }
    }
  }
  return { attrs, posMaxMark: getMaxMark(attrs), title: config.title, weights: config.attrWeight }
}

/**
 * Scores a character's artifacts with miao's rules. The panel stats are only
 * read by the custom rules (recharge, mastery, crit balance, HP); the score
 * itself comes from the artifacts and the weights.
 */
export function scorePanel(input: PanelInput): PanelScore {
  const miaoName = CHARACTER_KEYS[input.characterKey] ?? input.characterKey
  const element = input.element

  // The weapon as the rules see it: Chinese name, refinement and substat key.
  const weaponKey = input.weapon?.key ?? ""
  const weapon: RuleWeapon = {
    name: WEAPON_NAMES[weaponKey] ?? "",
    affix: Math.max(1, input.weapon?.refinement ?? 1),
    bonusKey: weaponKey ? weaponSubKey(weaponKey) : undefined,
  }

  // Pieces by slot 1 to 5, with their main stat in miao's key and GOOD's value.
  const pieces = SLOT_ORDER.map((slot, i) => {
    const artifact = input.artifacts.find(a => a.slotKey === slot)
    if (!artifact) return undefined
    return {
      index: i + 1,
      slot,
      artifact,
      mainKey: MAIN_MIAO_KEY[artifact.mainStatKey],
      mainValue: mainStatValue(artifact.rarity, artifact.mainStatKey, artifact.level) ?? 0,
    }
  }).filter(piece => piece !== undefined)

  const setCounts = new Map<string, number>()
  for (const piece of pieces) {
    const { setKey } = piece.artifact
    setCounts.set(setKey, (setCounts.get(setKey) ?? 0) + 1)
  }
  const abbrs = [...setCounts]
    .filter(([, count]) => count >= 2)
    .map(([setKey, count]) => `${SET_ABBRS[setKey] ?? setKey}${count >= 4 ? 4 : 2}`)
  const mainBySlot: Record<number, string | undefined> = {}
  for (const piece of pieces) mainBySlot[piece.index] = piece.mainKey

  const artis: RuleInput["artis"] = {
    is: (check, pos) => {
      const checks = check.split(",")
      if (pos !== undefined && pos !== "") {
        const indexes = (typeof pos === "number" ? [pos] : String(pos).split(",")).map(Number)
        return indexes.every(p => {
          const posAttr = mainBySlot[p]
          if (posAttr === undefined) return false
          if (checks.includes(posAttr)) return true
          return p === 4 && checks.includes("dmg") && ELEMENT_DMG_KEYS.has(posAttr)
        })
      }
      return abbrs.some(abbr => checks.includes(abbr))
    },
  }

  const cfg = buildCfg(miaoName, element, input, weapon, artis)

  const scored: ScoredArtifact[] = []
  const affixes = new Map<string, AffixRow>()
  let total = 0
  let crit = 0
  let validRolls = 0

  for (const piece of pieces) {
    const { idx, artifact } = { idx: piece.index, artifact: piece.artifact }
    const mainKey = piece.mainKey
    const mainValue = piece.mainValue
    const substats: ScoredSubstat[] = []
    // Artifact crit value includes the piece's main stat (a crit circlet) too.
    if (artifact.mainStatKey === "critRate_") crit += mainValue * 2
    if (artifact.mainStatKey === "critDMG_") crit += mainValue

    let score = 0
    let pMax = cfg.posMaxMark[String(idx)] ?? 0
    if (mainKey !== undefined) {
      let fixPct = 1
      let ret = 0
      if (idx >= 3) {
        const scoringKey = mainKeyFor(idx, mainKey, element, miaoName)
        if (mainKey !== "recharge") {
          const mMax = cfg.posMaxMark[`m${idx}`] ?? 0
          const weight = attrOf(cfg.attrs, scoringKey)?.weight ?? 0
          fixPct = mMax > 0 ? Math.max(0, Math.min(1, weight / mMax)) : 1
          if (["atk", "hp", "def"].includes(scoringKey) && weight >= 75) fixPct = 1
        }
        ret += (attrOf(cfg.attrs, scoringKey)?.mark ?? 0) * (mainValue / 4)
        pMax = Math.max(pMax, getMainMaxMark(cfg.attrs, scoringKey))
      }

      for (const sub of artifact.substats) {
        const miaoKey = SUBSTAT_MIAO_KEY[sub.key]
        if (!miaoKey) continue
        const attr = cfg.attrs[miaoKey]
        const weight = attr?.weight ?? 0
        const contribution = (attr?.mark ?? 0) * sub.value
        ret += contribution
        if (sub.key === "critRate_") crit += sub.value * 2
        if (sub.key === "critDMG_") crit += sub.value
        // Effective rolls use the affix's middle roll as one, so the unit is
        // the artifact's own and does not move with the character's weight.
        const rolls = sub.value / (ATTR_VALUE[miaoKey] * AVERAGE_ROLL)
        substats.push({
          key: sub.key,
          value: sub.value,
          weight,
          score: contribution,
          rolls,
          upgrades: Math.max(1, Math.round(rolls)),
        })
        if (weight > 0) {
          const row = affixes.get(sub.key) ?? { key: sub.key, value: 0, weight, rolls: 0 }
          row.value += sub.value
          row.rolls += rolls
          affixes.set(sub.key, row)
          validRolls += rolls
        }
      }
      score = pMax > 0 ? Math.min(((ret * (1 + fixPct)) / 2 / pMax) * 66, 70) : 0
    }

    total += score
    const mainAttr = attrOf(cfg.attrs, mainKeyFor(idx, mainKey ?? "", element, miaoName))
    scored.push({
      artifact,
      slot: piece.slot,
      index: idx,
      score,
      grade: markClass(score),
      pMax,
      main: {
        key: artifact.mainStatKey,
        value: mainValue,
        weight: mainAttr?.weight ?? 0,
        score:
          mainAttr !== undefined &&
          mainKey !== undefined &&
          mainKey !== "hpPlus" &&
          mainKey !== "atkPlus"
            ? (mainAttr.mark * mainValue) / 4
            : 0,
      },
      substats,
    })
  }

  return {
    title: cfg.title,
    weights: cfg.weights,
    artifacts: scored,
    total,
    grade: markClass(total / 5),
    crit,
    validRolls,
    affixes: [...affixes.values()].sort((a, b) => b.rolls - a.rolls),
  }
}
