// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// A port of miao-plugin's DmgCalc for Genshin Impact's damage formula: attack or flat damage
// times the talent multiplier, then the damage, crit, defence, resistance and reaction zones.
// It reads the AttrItem set DmgAttr builds and returns the non-crit and expected values.

import { attrNumber } from "./attr"
import { masteryMultiple, reactionBasePct } from "./mastery"
import { CRY_BASE_DMG, ELE_BASE_DMG, ER_TITLE, levelTable } from "./meta"
import type {
  DamageAttr,
  DamageFunction,
  DamageMode,
  DamageOutput,
  DynamicData,
  RuleContext,
  SkillAttr,
} from "./types"

type CalcData = {
  ds: RuleContext
  attr: DamageAttr
  level: number
  enemyLv: number
}

type CalcInput = {
  pctNum: number
  talent: string | false
  ele: string | false
  basicNum: number
  mode: DamageMode
  dynamicData: DynamicData | false
  params: Record<string, unknown> | false
}

function skillOf(attr: DamageAttr, key: string) {
  const value = attr[key]
  return typeof value === "object" && value !== null ? (value as SkillAttr) : undefined
}

function calcRet(input: CalcInput, data: CalcData): DamageOutput {
  const { attr, level, enemyLv } = data
  const calc = data.ds.calc
  const { pctNum: rawPct, talent, ele: rawEle, basicNum, mode } = input
  let ele = rawEle
  const dynamic: DynamicData = input.dynamicData || {}
  const params = input.params || {}
  const dynamicDmg = dynamic.dynamicDmg ?? 0
  const dynamicPhy = dynamic.dynamicPhy ?? 0
  const dynamicCpct = dynamic.dynamicCpct ?? 0
  const dynamicCdmg = dynamic.dynamicCdmg ?? 0

  const atkNum = calc(attr.atk)
  let multiNum = attr.multi / 100
  const fyplus = attr.fyplus
  const fypct = attr.fypct / 100
  const elevatedNum = attr.elevated / 100

  let dmgNum = 1 + attr.dmg.base / 100 + attr.dmg.plus / 100 + dynamicDmg / 100
  if (ele === "phy") {
    dmgNum = 1 + attr.phy.base / 100 + attr.phy.plus / 100 + dynamicPhy / 100
  }
  if (ele === "coloringDmg") {
    const dmgPct = (attr.staticAttr.dmg?.plus ?? 0) / 100
    if (dmgPct > 0) dmgNum = Math.max(dmgNum - dmgPct, 1)
    dmgNum += attr.coloringDmg.base / 100 + attr.coloringDmg.plus / 100
  }
  if (typeof ele === "string" && (/^scene,/.test(ele) || /,scene$/.test(ele) || ele === "scene")) {
    const dmgPct = (attr.staticAttr.dmg?.plus ?? 0) / 100
    if (dmgPct > 0) dmgNum = Math.max(dmgNum - dmgPct, 1)
    if (ele !== "scene") ele = ele.replace(/(,)?scene(,)?/g, "")
  }

  let cpctNum = attr.cpct.base / 100 + attr.cpct.plus / 100 + dynamicCpct / 100
  let cdmgNum = attr.cdmg.base / 100 + attr.cdmg.plus / 100 + dynamicCdmg / 100

  let enemyDef = attr.enemy.def / 100
  let enemyIgnore = attr.enemy.ignore / 100
  let plusNum = 0
  let pctNum = rawPct / 100
  let dmgNumForTalent = dmgNum

  if (talent) {
    for (const name of talent.split(",")) {
      const ds = skillOf(attr, name)
      if (!ds) continue
      pctNum += ds.pct / 100
      dmgNumForTalent += ds.dmg / 100
      cpctNum += ds.cpct / 100
      cdmgNum += ds.cdmg / 100
      enemyDef += ds.def / 100
      enemyIgnore += ds.ignore / 100
      multiNum += ds.multi / 100
      plusNum += ds.plus
    }
  }
  dmgNum = dmgNumForTalent

  // The enemy's defence zone.
  let defNum = (level + 100) / (level + 100 + (enemyLv + 100) * (1 - enemyDef) * (1 - enemyIgnore))
  if (!Number.isFinite(defNum)) defNum = 0

  // The enemy's resistance zone. miao-plugin starts its weapon's resistance at 10%; the caller
  // stores any other base resistance as the initial kx/fykx value.
  let kx = attr.kx
  if (ele === "swirl") kx = attr.fykx
  else if (ele === "coloringDmg") kx = attr.kx + attr.fykx
  kx = 10 - (kx || 0)
  let kNum: number
  if (kx >= 75) kNum = 1 / (1 + (3 * kx) / 100)
  else if (kx >= 0) kNum = (100 - kx) / 100
  else kNum = 1 - kx / 200

  cpctNum = Math.max(0, Math.min(1, cpctNum))
  if (cpctNum === 0) cdmgNum = 0

  let eleNum = 1
  let eleBase = 1
  if (typeof ele === "string" && ele !== "phy" && ele !== "scene" && ele !== "coloringDmg") {
    eleNum = reactionBasePct(ele, attr.element, talent, params)
    eleBase = 1 + attrNumber(attr, ele) / 100 + masteryMultiple(ele, calc(attr.mastery))
  }

  const dmgBase =
    mode === "basic"
      ? basicNum * (1 + multiNum) + plusNum
      : atkNum * pctNum * (1 + multiNum) + plusNum

  switch (ele) {
    case "vaporize":
    case "melt":
      return {
        dmg: dmgBase * dmgNum * (1 + cdmgNum) * defNum * kNum * eleBase * eleNum,
        avg: dmgBase * dmgNum * (1 + cpctNum * cdmgNum) * defNum * kNum * eleBase * eleNum,
      }
    case "burning":
    case "superConduct":
    case "swirl":
    case "electroCharged":
    case "shatter":
    case "overloaded":
    case "bloom":
    case "burgeon":
    case "hyperBloom":
      return {
        avg: (levelTable(ELE_BASE_DMG, level) * (1 + fypct) * eleBase * eleNum + fyplus) * kNum,
      }
    case "lunarBloom":
    case "lunarCharged":
    case "lunarCrystallize":
    case "stellarConduct":
    case "stellarSwirl":
    case "stellarVortex": {
      const base = dmgBase || levelTable(ELE_BASE_DMG, level)
      return {
        avg:
          (base * (1 + fypct) * eleBase * eleNum + fyplus) *
          (1 + elevatedNum) *
          kNum *
          (1 + cpctNum * cdmgNum),
        dmg:
          (base * (1 + fypct) * eleBase * eleNum + fyplus) *
          (1 + elevatedNum) *
          kNum *
          (1 + cdmgNum),
      }
    }
    case "crystallize":
      eleBase *= levelTable(CRY_BASE_DMG, level)
      return { avg: eleBase * (calc(attr.shield) / 100) * (attr.shield.inc / 100) }
    case "aggravate":
    case "spread": {
      eleBase *= levelTable(ELE_BASE_DMG, level)
      const base = dmgBase + eleBase * eleNum
      return {
        dmg: base * dmgNum * (1 + cdmgNum) * defNum * kNum,
        avg: base * dmgNum * (1 + cpctNum * cdmgNum) * defNum * kNum,
      }
    }
    case "skillDot":
      return { avg: dmgBase * dmgNum * defNum * kNum }
    default:
      return {
        dmg: dmgBase * dmgNum * (1 + cdmgNum) * defNum * kNum,
        avg: dmgBase * dmgNum * (1 + cpctNum * cdmgNum) * defNum * kNum,
      }
  }
}

export function getDmgFn(data: CalcData): DamageFunction {
  const { attr } = data
  const calc = data.ds.calc

  const fn = ((
    pctNum = 0,
    talent: string | false = false,
    ele: string | false = false,
    basicNum = 0,
    mode: DamageMode = "talent",
    dynamicData: DynamicData | false = false,
    params: Record<string, unknown> | false = false,
  ) => {
    const element = ele ? (ER_TITLE[ele] ?? ele) : ele
    return calcRet({ pctNum, talent, ele: element, basicNum, mode, dynamicData, params }, data)
  }) as DamageFunction

  fn.basic = (basicNum = 0, talent = false, ele = false, dynamicData = false, params = false) =>
    fn(0, talent, ele, basicNum, "basic", dynamicData, params)

  fn.reaction = (ele = false, params = false, talent = "fy") =>
    fn(0, talent, ele, 0, "basic", false, params)

  fn.dynamic = (pctNum = 0, talent = false, dynamicData = false, ele = false, params = false) =>
    fn(pctNum, talent, ele, 0, "talent", dynamicData, params)

  fn.heal = (num: number) => ({
    avg: num * (1 + calc(attr.heal) / 100 + attr.heal.inc / 100),
  })
  fn.shield = (num: number) => ({
    avg: num * (calc(attr.shield) / 100) * (attr.shield.inc / 100),
  })
  fn.swirl = () => fn(0, "fy", "swirl")

  return fn
}
