// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// A TypeScript port of miao-plugin's DmgAttr: build the attacking character's attribute set from
// the panel and apply the buffs the rules select. The damage rules read and write these AttrItem
// objects directly, so the shape has to match miao-plugin's.

import type { Element } from "@/domain/elements"
import { Format } from "./compat"
import { elementName } from "./elements"
import { masteryMultiple, reactionBasePct } from "./mastery"
import { ELE_BASE_DMG, ER_TYPE, levelTable } from "./meta"
import type {
  AttrItem,
  DamageAttr,
  DamageBuff,
  DamagePanelAttr,
  RuleContext,
  RuleMeta,
  RuleWeapon,
  SkillAttr,
  StaticAttrValue,
} from "./types"

const ITEM_KEYS = [
  "atk",
  "def",
  "hp",
  "mastery",
  "recharge",
  "cpct",
  "cdmg",
  "heal",
  "dmg",
  "phy",
  "coloringDmg",
  "shield",
] as const

const SKILL_KEYS = [
  "a",
  "a2",
  "a3",
  "e",
  "e2",
  "q",
  "q2",
  "q3",
  "t",
  "t2",
  "me",
  "xe",
  "xe2",
  "mt",
  "dot",
  "break",
  "nightsoul",
] as const

const SKILL_FIELD =
  /^(a|a2|a3|e|e2|q|q2|q3|t|t2|me|xe|xe2|mt|dot|break|nightsoul)(Def|Ignore|Dmg|Enemydmg|Plus|Pct|Cpct|Cdmg|Multi|Elevated|Merrymakes)$/
const STAT_FIELD =
  /^(mastery|cpct|cdmg|heal|recharge|dmg|enemydmg|phy|coloringDmg|shield|speed|stance|joy)(Plus|Pct|Inc)?$/
const BASE_FIELD = /^(hp|def|atk)(Base|Plus|Pct|Inc)?$/

/** The reaction bonus fields miao-plugin writes and reads as plain numbers. */
const SPECIAL_KEYS = new Set([
  ...Object.keys(ER_TYPE),
  "elevated",
  "kx",
  "fykx",
  "multi",
  "fyplus",
  "fypct",
  "merrymakes",
  "punchline",
])

const SKILL_TEMPLATE: SkillAttr = {
  pct: 0,
  multi: 0,
  plus: 0,
  dmg: 0,
  enemydmg: 0,
  cpct: 0,
  cdmg: 0,
  elevated: 0,
  merrymakes: 0,
  def: 0,
  ignore: 0,
}

function item(value: Partial<AttrItem> = {}): AttrItem {
  const attr = {
    base: value.base ?? 0,
    plus: value.plus ?? 0,
    pct: value.pct ?? 0,
    inc: value.inc ?? 0,
  }
  // miao-plugin's AttrItem exposes its total through toString, and many rules use attrs such as
  // attr.hp in arithmetic. Keep that coercion invisible to property iteration.
  Object.defineProperty(attr, "toString", {
    value: () => attrValue(attr),
    enumerable: false,
    configurable: true,
  })
  return attr
}

/** miao-plugin's attribute total: base plus flat, plus a percent of the base. */
export function attrValue(value: Partial<AttrItem> | undefined) {
  const base = value?.base ?? 0
  return base + (value?.plus ?? 0) + (base * (value?.pct ?? 0)) / 100
}

function skill() {
  return { ...SKILL_TEMPLATE }
}

function isItem(value: unknown): value is AttrItem {
  return typeof value === "object" && value !== null
}

function numberField(value: number) {
  return Number.isFinite(value) ? value : 0
}

/**
 * The attacking attribute set from a panel, in miao-plugin's shape. The panel's statics are
 * already in the flat values; `staticAttr` keeps the separate base, plus and percent for the
 * buffs that add a base stat.
 */
export function createAttr(
  panel: DamagePanelAttr,
  weapon: RuleWeapon,
  char: { element?: Element; weaponTypeName?: string },
): DamageAttr {
  const atkBase = panel.atkBase
  const hpBase = panel.hpBase
  const defBase = panel.defBase
  const attr: DamageAttr = {
    atk: item({ base: atkBase, plus: panel.atk - atkBase }),
    def: item({ base: defBase, plus: panel.def - defBase }),
    hp: item({ base: hpBase, plus: panel.hp - hpBase }),
    mastery: item({ base: panel.mastery }),
    recharge: item({ base: panel.recharge }),
    cpct: item({ base: panel.cpct }),
    cdmg: item({ base: panel.cdmg }),
    heal: item({ base: panel.heal }),
    dmg: item({ base: panel.dmg }),
    phy: item({ base: panel.phy }),
    coloringDmg: item({ base: panel.coloringDmg }),
    shield: item({ base: panel.shield, inc: 100 }),
    a: skill(),
    a2: skill(),
    a3: skill(),
    e: skill(),
    e2: skill(),
    q: skill(),
    q2: skill(),
    q3: skill(),
    t: skill(),
    t2: skill(),
    me: skill(),
    xe: skill(),
    xe2: skill(),
    mt: skill(),
    dot: skill(),
    break: skill(),
    nightsoul: skill(),
    enemy: { def: 0, ignore: 0, phy: 0 },
    weapon,
    weaponTypeName: char.weaponTypeName ?? "",
    element: elementName(char.element),
    refine: Math.max(0, (weapon.affix || 1) - 1),
    staticAttr: panel.staticAttr,
    multi: 0,
    kx: 0,
    fykx: 0,
    fyplus: 0,
    fypct: 0,
    elevated: 0,
    characterName: "",
  }
  for (const key of SPECIAL_KEYS) attr[key] = 0
  return attr
}

function cloneAttr(attr: DamageAttr): DamageAttr {
  const copy = { ...attr } as DamageAttr
  for (const key of ITEM_KEYS) copy[key] = item(attr[key])
  for (const key of SKILL_KEYS) copy[key] = { ...attr[key] }
  copy.enemy = { ...attr.enemy }
  copy.staticAttr = { ...attr.staticAttr }
  return copy
}

function getAttrNumber(attr: DamageAttr, key: string) {
  const value = attr[key]
  return typeof value === "number" ? value : 0
}

function staticValue(attr: DamageAttr, key: string): StaticAttrValue | undefined {
  return attr.staticAttr[key]
}

/** Apply one buff data entry, as miao-plugin's DmgAttr.calcAttr does. */
function applyBuffData(attr: DamageAttr, key: string, raw: unknown) {
  const value = numberField(Number(raw) || 0)

  const skillMatch = SKILL_FIELD.exec(key)
  if (skillMatch) {
    const [, skillKey, field] = skillMatch
    if (!skillKey || !field) return
    const entry = attr[skillKey]
    if (isItem(entry)) {
      const target = entry as unknown as SkillAttr
      const targetField = field.toLowerCase() as keyof SkillAttr
      target[targetField] = numberField((Number(target[targetField]) || 0) + value)
    }
    return
  }

  const statMatch = STAT_FIELD.exec(key)
  if (statMatch) {
    const [, statKey, suffix] = statMatch
    if (!statKey) return
    const entry = attr[statKey]
    if (!isItem(entry)) return
    const field = (suffix?.toLowerCase() ?? "plus") as keyof AttrItem
    entry[field] = numberField((Number(entry[field]) || 0) + value)
    return
  }

  const baseMatch = BASE_FIELD.exec(key)
  if (baseMatch) {
    const [, statKey, suffix] = baseMatch
    if (!statKey) return
    const entry = attr[statKey]
    if (!isItem(entry)) return
    const field = (suffix?.toLowerCase() ?? "plus") as keyof AttrItem
    entry[field] = numberField((Number(entry[field]) || 0) + value)
    if (field === "base") {
      const pct = staticValue(attr, statKey)?.pct ?? 0
      entry.plus = numberField(entry.plus + (value * pct) / 100)
    }
    return
  }

  if (key === "enemyDef") {
    attr.enemy.def += value
    return
  }
  if (key === "ignore" || key === "enemyIgnore") {
    attr.enemy.ignore += value
    return
  }
  if (SPECIAL_KEYS.has(key)) {
    attr[key] = numberField(getAttrNumber(attr, key) + value)
  }
}

/** The DSL context miao-plugin's rule functions receive. */
export function getDs(
  attr: DamageAttr,
  meta: RuleMeta,
  params: Record<string, unknown> = {},
): RuleContext {
  return {
    ...meta,
    attr,
    params,
    refine: attr.refine,
    weaponTypeName: attr.weaponTypeName,
    element: elementName(attr.element) || attr.element,
    calc: (value: Partial<AttrItem>) => attrValue(value),
  }
}

export type CalcAttrInput = {
  base: DamageAttr
  /** Already normalized by the buff loader: strings and false entries are gone. */
  buffs: readonly DamageBuff[]
  meta: RuleMeta
  params?: Record<string, unknown>
  talent?: string
  artis?: unknown
}

/** Apply the buffs that pass their conditions, collecting the titles for display. */
export function calcAttr(input: CalcAttrInput): { attr: DamageAttr; msg: string[] } {
  const { base, buffs, meta, artis } = input
  const params = input.params ?? {}
  const talent = input.talent ?? ""
  const attr = cloneAttr(base)
  attr.characterName = meta.characterName

  if (!meta.mastery) {
    const reaction = buffs.find(buff => buff.mastery)
    if (reaction?.mastery) meta.mastery = reaction.mastery
  }

  const msg: string[] = []
  for (const buff of buffs) {
    if (!buff || buff.isStatic) continue
    const ds = getDs(attr, meta, params)
    ds.currentTalent = talent
    ds.artis = artis
    if (buff.check && !buff.check(ds)) continue
    if (buff.cons !== undefined && meta.cons < buff.cons) continue
    if (buff.maxCons !== undefined && meta.cons > buff.maxCons) continue
    if (buff.tree !== undefined && !meta.trees[`10${buff.tree}`]) continue

    let title = typeof buff.title === "function" ? buff.title(ds) : (buff.title ?? "")
    const data: Record<string, unknown> = { ...(buff.data ?? {}) }

    if (buff.mastery) {
      const mastery = Math.max(0, attr.mastery.base + attr.mastery.plus)
      const key = buff.mastery
      if (key === "vaporize" || key === "melt" || key === "swirl") {
        data[`_${key}`] = masteryMultiple(key, mastery) * 100
      } else if (key === "aggravate" || key === "spread") {
        const eleNum = reactionBasePct(key, attr.element, talent)
        let eleBase = 1 + getAttrNumber(attr, key) / 100 + masteryMultiple(key, mastery)
        eleBase *= levelTable(ELE_BASE_DMG, meta.level)
        data[`_${key}`] = masteryMultiple(key, mastery) * 100
        data[`_${key}num`] = eleNum * eleBase
      }
    }

    for (const [key, raw] of Object.entries(data)) {
      let value = raw
      if (typeof value === "function") value = (value as (ds: RuleContext) => unknown)(ds)
      if (!value && value !== 0) continue
      title = title.replace(`[${key}]`, Format.comma(value, 1))
      applyBuffData(attr, key, value)
    }
    msg.push(title)
  }
  return { attr, msg }
}

export function attrNumber(attr: DamageAttr, key: string) {
  return getAttrNumber(attr, key)
}

export function attrItemValue(value: Partial<AttrItem> | undefined) {
  return attrValue(value)
}
