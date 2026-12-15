// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * miao-plugin's artifact affix tables (resources/meta-gs/artifact/extra.js)
 * and the translation between GOOD's stat keys and miao's keys.
 */

export type MiaoAttrKey =
  | "atk"
  | "atkPlus"
  | "def"
  | "defPlus"
  | "hp"
  | "hpPlus"
  | "cpct"
  | "cdmg"
  | "mastery"
  | "recharge"
  | "dmg"
  | "phy"
  | "heal"

/** Every affix, in miao's attrMap order. */
export const ATTR_KEYS: readonly MiaoAttrKey[] = [
  "atk",
  "atkPlus",
  "def",
  "defPlus",
  "hp",
  "hpPlus",
  "cpct",
  "cdmg",
  "mastery",
  "recharge",
  "dmg",
  "phy",
  "heal",
]

/**
 * A 5-star substat's four roll tiers are 70/80/90/100% of the biggest roll;
 * their average, 0.85, is one effective roll in miao-plugin's display and the
 * community's standard. A weight-100 affix's middle roll is therefore 1 roll.
 */
export const AVERAGE_ROLL = 0.85

/** The biggest roll of each affix: basicNum times attrPct. */
const BASIC_NUM = 3.885
const ATTR_PCT: Record<MiaoAttrKey, number> = {
  atk: 1.5,
  atkPlus: 5,
  def: 1.875,
  defPlus: 6,
  hp: 1.5,
  hpPlus: 1.875 * 41,
  cpct: 1,
  cdmg: 2,
  mastery: 6,
  recharge: 1 / 0.6,
  dmg: 1.5,
  phy: 1.875,
  heal: 1.5 / 1.3,
}

export const ATTR_VALUE = Object.fromEntries(
  ATTR_KEYS.map(key => [key, BASIC_NUM * ATTR_PCT[key]]),
) as Record<MiaoAttrKey, number>

/** Flat stats that stand for a share of a percentage stat. */
export const SMALL_STAT_BASE: Partial<Record<MiaoAttrKey, "hp" | "atk" | "def">> = {
  hpPlus: "hp",
  atkPlus: "atk",
  defPlus: "def",
}

/** The substats an artifact can roll, best first. */
export const SUB_ATTRS: readonly MiaoAttrKey[] = [
  "atk",
  "atkPlus",
  "def",
  "defPlus",
  "hp",
  "hpPlus",
  "mastery",
  "recharge",
  "cpct",
  "cdmg",
]

/** The main stats each slot can have (sands, goblet, circlet), by slot index 3 to 5. */
export const MAIN_ATTRS: Record<3 | 4 | 5, readonly MiaoAttrKey[]> = {
  3: ["atk", "def", "hp", "mastery", "recharge"],
  4: ["atk", "def", "hp", "mastery", "dmg", "phy"],
  5: ["atk", "def", "hp", "mastery", "heal", "cpct", "cdmg"],
}

/** GOOD substat key (or weapon substat) to miao's key. */
export const SUBSTAT_MIAO_KEY: Record<string, MiaoAttrKey> = {
  hp: "hpPlus",
  hp_: "hp",
  atk: "atkPlus",
  atk_: "atk",
  def: "defPlus",
  def_: "def",
  eleMas: "mastery",
  enerRech_: "recharge",
  critRate_: "cpct",
  critDMG_: "cdmg",
  physical_dmg_: "phy",
}

/**
 * GOOD main stat key to miao's main stat key. Elemental damage bonuses keep
 * their element (miao's mainIdMap names them pyro, hydro, ...), which the
 * scorer compares with the character's element.
 */
export const MAIN_MIAO_KEY: Record<string, string> = {
  hp: "hpPlus",
  atk: "atkPlus",
  hp_: "hp",
  atk_: "atk",
  def_: "def",
  eleMas: "mastery",
  enerRech_: "recharge",
  critRate_: "cpct",
  critDMG_: "cdmg",
  heal_: "heal",
  physical_dmg_: "phy",
  pyro_dmg_: "pyro",
  hydro_dmg_: "hydro",
  anemo_dmg_: "anemo",
  electro_dmg_: "electro",
  dendro_dmg_: "dendro",
  cryo_dmg_: "cryo",
  geo_dmg_: "geo",
}

/** miao's elemental damage keys: any of these is "dmg" for a goblet's main stat. */
export const ELEMENT_DMG_KEYS: ReadonlySet<string> = new Set([
  "pyro",
  "hydro",
  "anemo",
  "electro",
  "dendro",
  "cryo",
  "geo",
  "phy",
])

/**
 * The set abbreviations the custom rules test with `artis.is('绝缘4')`.
 * miao's artifact set data names them; only the sets a rule mentions are needed.
 */
export const SET_ABBRS: Record<string, string> = {
  EmblemOfSeveredFate: "绝缘",
  BlizzardStrayer: "冰套",
  DisenchantmentInDeepShadow: "影中沉凝的幻灭",
  ScarletProof: "血红之证",
}
