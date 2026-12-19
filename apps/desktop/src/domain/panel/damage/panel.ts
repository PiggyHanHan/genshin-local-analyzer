// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// The complete panel: the game data tables (character, weapon, artifacts and two-piece set
// bonuses) plus the static bonuses miao-plugin's rules add to a panel: weapon passives, character
// passives, the game's permanent character bonuses and any four-piece set stats. It produces both
// the CharacterStats the UI shows and the flat attributes the damage engine takes.

import type { Element } from "@/domain/elements"
import type { Artifact, Character, Weapon } from "@/domain/good"
import { characterData } from "@/domain/names"
import {
  type BaseStatKey,
  type PanelParts,
  panelParts,
  STARTING,
  setBonus,
  statsFromParts,
} from "@/domain/stats"
import { matchesElement } from "./elements"
import {
  artifactSetName,
  artifactStaticBuffs,
  characterStaticBuffs,
  combatCharacter,
  hasArtifactRule,
  setCounts,
  weaponStaticBuffs,
} from "./rules"
import type { CharacterPanel, DamageBuff, DamagePanelAttr, StaticAttrValue } from "./types"

/**
 * Permanent bonuses miao-plugin gives a character's panel without a rule. The Travelers' entry is
 * the game's permanent sum for every element; the three newer characters have their own permanent
 * Elemental Mastery. Keep in step with miao-plugin's models/attr/Attr.js when it changes.
 */
const CHARACTER_EXTRAS: Record<number, Record<string, number>> = {
  10000119: { mastery: 200 },
  10000122: { mastery: 100 },
  10000136: { mastery: 100 },
}
const TRAVELER_EXTRAS: Record<string, number> = {
  mastery: 15,
  hpBase: 50,
  atkBase: 7,
  cpct: 10,
  cdmg: 20,
  recharge: 20,
  hpPct: 20,
  atkPct: 20,
  defPct: 20,
}

type MutableExtras = {
  base: Record<BaseStatKey, number>
  stats: Record<string, number>
}

const STAT_KEYS: Record<string, string> = {
  cpct: "critRate_",
  cdmg: "critDMG_",
  mastery: "eleMas",
  recharge: "enerRech_",
  heal: "heal_",
  shield: "shield_",
  phy: "physical_dmg_",
}

function addStat(extras: MutableExtras, key: string, value: number) {
  extras.stats[key] = (extras.stats[key] ?? 0) + value
}

function addMiaoStat(
  extras: MutableExtras,
  key: string,
  value: number,
  element: Element | undefined,
) {
  if (!Number.isFinite(value)) return
  const base = /^(hp|atk|def)Base$/.exec(key)
  if (base) {
    const stat = base[1] as BaseStatKey
    extras.base[stat] = (extras.base[stat] ?? 0) + value
    return
  }
  const percent = /^(hp|atk|def)Pct$/.exec(key)
  if (percent) {
    addStat(extras, `${percent[1]}_`, value)
    return
  }
  const flat = /^(hp|atk|def)(Plus)?$/.exec(key)
  if (flat) {
    addStat(extras, flat[1] ?? "", value)
    return
  }
  if (key === "dmg") {
    if (element) addStat(extras, `${element}_dmg_`, value)
    return
  }
  const stat = STAT_KEYS[key]
  if (stat) addStat(extras, stat, value)
}

function addStaticBuff(extras: MutableExtras, buff: DamageBuff, element: Element | undefined) {
  if (!matchesElement(buff.elem, element)) return
  for (const [key, raw] of Object.entries(buff.data ?? {})) {
    if (typeof raw === "number") addMiaoStat(extras, key, raw, element)
  }
}

function staticExtras(
  character: Character,
  weapon: Pick<Weapon, "key" | "refinement"> | undefined,
  artifacts: readonly Artifact[],
  element: Element | undefined,
): MutableExtras {
  const extras: MutableExtras = { base: { hp: 0, atk: 0, def: 0 }, stats: {} }

  if (character.key.startsWith("Traveler")) {
    for (const [key, value] of Object.entries(TRAVELER_EXTRAS)) {
      addMiaoStat(extras, key, value, element)
    }
  } else {
    const id = combatCharacter(character.key)?.id
    const fixed = id === undefined ? undefined : CHARACTER_EXTRAS[id]
    if (fixed) {
      for (const [key, value] of Object.entries(fixed)) addMiaoStat(extras, key, value, element)
    }
  }

  for (const buff of characterStaticBuffs(character.key)) {
    addStaticBuff(extras, buff, element)
  }

  const refinement = weapon?.refinement ?? 1
  const index = Math.max(0, refinement - 1)
  for (const buff of weaponStaticBuffs(weapon)) {
    for (const [key, values] of Object.entries(buff.refine ?? {})) {
      const value = typeof values === "number" ? values : (values[index] ?? 0)
      addMiaoStat(extras, key, value * (buff.buffCount ?? 1), element)
    }
  }

  for (const entry of artifactStaticBuffs(artifacts)) {
    addStaticBuff(extras, entry.buff, element)
  }
  for (const setKey of setCounts(artifacts).keys()) {
    if (hasArtifactRule(artifactSetName(setKey))) continue
    for (const [key, value] of Object.entries(setBonus(setKey) ?? {})) {
      addStat(extras, key, value)
    }
  }

  return extras
}

function sum(parts: PanelParts, key: string) {
  return parts.sums.get(key) ?? 0
}

function otherStat(parts: PanelParts, key: string) {
  return (STARTING[key as keyof typeof STARTING] ?? 0) + sum(parts, key)
}

function panelAttr(parts: PanelParts, element: Element | undefined): DamagePanelAttr {
  const base = parts.base
  const total = (key: BaseStatKey) =>
    base[key] * (1 + sum(parts, `${key}_`) / 100) + sum(parts, key)
  const dmg = element ? otherStat(parts, `${element}_dmg_`) : 0
  const phy = otherStat(parts, "physical_dmg_")
  const coloringDmg = element
    ? (["pyro", "hydro", "electro", "cryo"] as const)
        .filter(key => key !== element)
        .reduce((value, key) => value + otherStat(parts, `${key}_dmg_`), 0)
    : 0
  const shield = sum(parts, "shield_")

  const staticAttr: Record<string, StaticAttrValue> = {
    hp: { base: base.hp, plus: sum(parts, "hp"), pct: sum(parts, "hp_") },
    atk: { base: base.atk, plus: sum(parts, "atk"), pct: sum(parts, "atk_") },
    def: { base: base.def, plus: sum(parts, "def"), pct: sum(parts, "def_") },
    mastery: { base: 0, plus: otherStat(parts, "eleMas"), pct: 0 },
    recharge: { base: 0, plus: otherStat(parts, "enerRech_"), pct: 0 },
    cpct: { base: 0, plus: otherStat(parts, "critRate_"), pct: 0 },
    cdmg: { base: 0, plus: otherStat(parts, "critDMG_"), pct: 0 },
    heal: { base: 0, plus: otherStat(parts, "heal_"), pct: 0 },
    dmg: { base: 0, plus: dmg, pct: 0 },
    phy: { base: 0, plus: phy, pct: 0 },
    shield: { base: 0, plus: shield, pct: 0 },
    coloringDmg: { base: 0, plus: coloringDmg, pct: 0 },
  }

  return {
    hp: total("hp"),
    hpBase: base.hp,
    atk: total("atk"),
    atkBase: base.atk,
    def: total("def"),
    defBase: base.def,
    mastery: otherStat(parts, "eleMas"),
    recharge: otherStat(parts, "enerRech_"),
    cpct: otherStat(parts, "critRate_"),
    cdmg: otherStat(parts, "critDMG_"),
    heal: otherStat(parts, "heal_"),
    dmg,
    phy,
    coloringDmg,
    shield: 100 + shield,
    staticAttr,
  }
}

/** The complete panel for a character with its weapon and artifacts. */
export function characterPanel(
  character: Character,
  weapon: Weapon | undefined,
  artifacts: readonly Artifact[],
): CharacterPanel | undefined {
  const info = characterData(character.key)
  const element = info.element
  const extras = staticExtras(character, weapon, artifacts, element)
  const parts = panelParts(character, weapon, artifacts, { ...extras, skipSetBonuses: true })
  if (!parts) return undefined
  return {
    stats: statsFromParts(parts),
    attr: panelAttr(parts, element),
    element,
  }
}
