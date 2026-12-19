// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * Character panel stats computed from game data, since exports do not
 * carry them: the character's base stats and ascension stat, the weapon's
 * base ATK and substat, artifact main stats and substats, and the stats of
 * active 2-piece set bonuses. Weapon passives, talents, constellations and
 * 4-piece effects are left out. Values are in GOOD's units (percent for keys
 * ending in _) and unrounded; formatStat rounds them as the game does.
 */

import { builds as data } from "@/domain/gameData"
import { mainStatValue } from "./builds"
import type { Artifact, Character, Weapon } from "./good"

/** `base` times the curve's value at the level, plus the amount for the ascension phase. */
type Grow = { base: number; curve: number | string; ascension?: readonly number[] }
type Curves = Record<string, readonly number[]>

type Table = {
  characterStats: Record<
    string,
    { hp: Grow; atk: Grow; def: Grow; stat: { key: string; ascension: readonly number[] } }
  >
  characterCurves: Curves
  weaponStats: Record<string, { atk: Grow; sub?: Grow & { key: string } }>
  weaponCurves: Curves
  setBonuses: Record<string, Record<string, number>>
}

const table: Table = data

/** HP, ATK and DEF: each a base, and a total that adds percentages of the base and flat amounts. */
export const BASE_STATS = ["hp", "atk", "def"] as const
export type BaseStatKey = (typeof BASE_STATS)[number]
export type BaseStat = { base: number; total: number }

/** The other stats, in the order the panel lists them. */
export const OTHER_STATS = [
  "eleMas",
  "critRate_",
  "critDMG_",
  "enerRech_",
  "heal_",
  "pyro_dmg_",
  "hydro_dmg_",
  "anemo_dmg_",
  "electro_dmg_",
  "dendro_dmg_",
  "cryo_dmg_",
  "geo_dmg_",
  "physical_dmg_",
] as const
export type OtherStatKey = (typeof OTHER_STATS)[number]

/** What every character starts with. */
export const STARTING: Record<OtherStatKey, number> = {
  eleMas: 0,
  critRate_: 5,
  critDMG_: 50,
  enerRech_: 100,
  heal_: 0,
  pyro_dmg_: 0,
  hydro_dmg_: 0,
  anemo_dmg_: 0,
  electro_dmg_: 0,
  dendro_dmg_: 0,
  cryo_dmg_: 0,
  geo_dmg_: 0,
  physical_dmg_: 0,
}

export type CharacterStats = Record<BaseStatKey, BaseStat> & Record<OtherStatKey, number>

/** Static bonuses from rules, on top of the game data tables. */
export type PanelExtras = {
  /** Added to the base HP, ATK or DEF before percentages; e.g. a Traveler's permanent bonuses. */
  base?: Partial<Record<BaseStatKey, number>>
  /** Added to the sums by GOOD stat key: percent stats end in `_`, flat stats do not. */
  stats?: Readonly<Record<string, number>>
  /** Set when the caller supplies the two-piece set stats itself. */
  skipSetBonuses?: boolean
}

/** The base stats and sums a panel is built from, before they are combined. */
export type PanelParts = {
  base: Record<BaseStatKey, number>
  sums: ReadonlyMap<string, number>
}

function clamp(value: number, low: number, high: number) {
  return Math.min(Math.max(value, low), high)
}

function grown(grow: Grow, curves: Curves, level: number, ascension: number) {
  const curve = curves[String(grow.curve)] ?? []
  const phases = grow.ascension ?? []
  const factor = curve[clamp(level, 1, curve.length) - 1] ?? 0
  return grow.base * factor + (phases[clamp(ascension, 0, phases.length - 1)] ?? 0)
}

export type WeaponStats = { atk: number; sub?: { key: string; value: number } }

/** A weapon's base ATK and substat at a level and ascension phase, without an account. */
export function weaponStatsAt(
  key: string,
  level: number,
  ascension: number,
): WeaponStats | undefined {
  const entry = Object.hasOwn(table.weaponStats, key) ? table.weaponStats[key] : undefined
  if (!entry) return undefined
  const sub = entry.sub
  return {
    atk: grown(entry.atk, table.weaponCurves, level, ascension),
    sub: sub && { key: sub.key, value: grown(sub, table.weaponCurves, level, ascension) },
  }
}

/** A weapon's base ATK at its level and ascension and its substat at its level. */
export function weaponStats(weapon: Weapon): WeaponStats | undefined {
  return weaponStatsAt(weapon.key, weapon.level, weapon.ascension)
}

/** A character's base HP, ATK and DEF and ascension stat at a level and ascension phase. */
export type CharacterBaseStats = {
  hp: number
  atk: number
  def: number
  stat: { key: string; value: number }
}

/** A character's base stats at a level and ascension, without an account or equipment. */
export function characterBaseStats(
  key: string,
  level: number,
  ascension: number,
): CharacterBaseStats | undefined {
  const own = Object.hasOwn(table.characterStats, key) ? table.characterStats[key] : undefined
  if (!own) return undefined
  const phases = own.stat.ascension
  return {
    hp: grown(own.hp, table.characterCurves, level, ascension),
    atk: grown(own.atk, table.characterCurves, level, ascension),
    def: grown(own.def, table.characterCurves, level, ascension),
    stat: { key: own.stat.key, value: phases[clamp(ascension, 0, phases.length - 1)] ?? 0 },
  }
}

/**
 * The base stats and additive sums of a character with its weapon and artifacts, before they
 * are combined. None for characters the data has no numbers for: the Manekins and keys newer
 * than the bundled data. A weapon or set the data lacks adds nothing.
 */
export function panelParts(
  character: Character,
  weapon: Weapon | undefined,
  artifacts: readonly Artifact[],
  extras?: PanelExtras,
): PanelParts | undefined {
  const base = characterBaseStats(character.key, character.level, character.ascension)
  if (!base) return undefined
  const sums = new Map<string, number>()
  const add = (key: string, value: number) => sums.set(key, (sums.get(key) ?? 0) + value)

  add(base.stat.key, base.stat.value)
  const gear = weapon && weaponStats(weapon)
  if (gear?.sub) add(gear.sub.key, gear.sub.value)
  const pieces = new Map<string, number>()
  for (const artifact of artifacts) {
    const { mainStatKey, rarity } = artifact
    add(mainStatKey, mainStatValue(rarity, mainStatKey, artifact.level) ?? 0)
    for (const substat of artifact.substats) add(substat.key, substat.value)
    pieces.set(artifact.setKey, (pieces.get(artifact.setKey) ?? 0) + 1)
  }
  if (!extras?.skipSetBonuses) {
    for (const [setKey, count] of pieces) {
      const bonus = setBonus(setKey)
      if (count >= 2) for (const [key, value] of Object.entries(bonus ?? {})) add(key, value)
    }
  }
  for (const [key, value] of Object.entries(extras?.stats ?? {})) add(key, value)

  return {
    base: {
      hp: base.hp + (extras?.base?.hp ?? 0),
      atk: base.atk + (gear?.atk ?? 0) + (extras?.base?.atk ?? 0),
      def: base.def + (extras?.base?.def ?? 0),
    },
    sums,
  }
}

/** Combine the base stats and sums into the panel the UI shows. */
export function statsFromParts(parts: PanelParts): CharacterStats {
  const sum = (key: string) => parts.sums.get(key) ?? 0
  const split = (key: BaseStatKey, base: number): BaseStat => ({
    base,
    total: base * (1 + sum(`${key}_`) / 100) + sum(key),
  })
  const other = { ...STARTING }
  for (const key of OTHER_STATS) other[key] += sum(key)
  return {
    hp: split("hp", parts.base.hp),
    atk: split("atk", parts.base.atk),
    def: split("def", parts.base.def),
    ...other,
  }
}

/** The panel stats of a character with its weapon and artifacts, plus any rule extras. */
export function characterStats(
  character: Character,
  weapon: Weapon | undefined,
  artifacts: readonly Artifact[],
  extras?: PanelExtras,
): CharacterStats | undefined {
  const parts = panelParts(character, weapon, artifacts, extras)
  return parts && statsFromParts(parts)
}

/** The bundled two-piece set stat table for a GOOD set key, when the data has one. */
export function setBonus(setKey: string): Readonly<Record<string, number>> | undefined {
  return Object.hasOwn(table.setBonuses, setKey) ? table.setBonuses[setKey] : undefined
}
