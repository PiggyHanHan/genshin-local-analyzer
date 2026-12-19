// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * The GOOD part of an export: characters, weapons, artifacts and materials,
 * plus the Leyline per-character extras. Entries without a key are skipped; numbers
 * Leyline leaves out read as 0.
 */

import { count, list, ms, num, record, str } from "./json"
import { exactSubstats, type SubstatPrecision } from "./substats"

export type Talents = { auto: number; skill: number; burst: number }

export type Character = {
  key: string
  level: number
  ascension: number
  constellation: number
  /** Base levels, without the +3 of constellations 3 and 5. */
  talent: Talents
}

export type Weapon = {
  key: string
  level: number
  ascension: number
  refinement: number
  /** The wielder's key, "Traveler" for any Traveler, "" when unequipped. */
  location: string
  lock: boolean
  /** The game's id for this weapon; only exports made the way auto sync makes them have it. */
  guid?: string
}

export const SLOTS = ["flower", "plume", "sands", "goblet", "circlet"] as const
export type SlotKey = (typeof SLOTS)[number]

/** The game's white glyph for each piece, as on its bag filter. */
export const SLOT_ICONS: Record<SlotKey, string> = {
  flower: "UI_BtnIcon_RelicType1",
  plume: "UI_BtnIcon_RelicType2",
  sands: "UI_BtnIcon_RelicType3",
  goblet: "UI_BtnIcon_RelicType4",
  circlet: "UI_BtnIcon_RelicType5",
}

export type Substat = {
  key: string
  /** The game's exact value after rebuilding from gi_rolls, else the exporter's rounded value. */
  value: number
  /** The first roll's value; GOOD's initialValue (exact when rebuilt from gi_rolls). */
  initialValue?: number
}

export type Artifact = {
  setKey: string
  slotKey: SlotKey
  level: number
  rarity: number
  mainStatKey: string
  location: string
  lock: boolean
  substats: Substat[]
  unactivatedSubstats: Substat[]
  /** Missing in files older than GOOD v3. */
  totalRolls?: number
  /** The game's roll record: two digits per roll, the substat line and the tier. */
  gi_rolls?: string
  /** Whether the active substats were rebuilt from `gi_rolls` or are the exporter's rounded values. */
  substatPrecision?: SubstatPrecision
  astralMark: boolean
  elixirCrafted: boolean
}

/** Friendship and when the character joined. */
export type CharacterInfo = { friendship?: number; obtainedAt?: number }

function isSlot(value: unknown): value is SlotKey {
  return SLOTS.some(slot => slot === value)
}

function substats(value: unknown): Substat[] {
  return (list(value) ?? []).flatMap(item => {
    const raw = record(item)
    const key = str(raw?.key)
    const amount = num(raw?.value)
    const initial = num(raw?.initialValue)
    // Exporters write empty slots as a blank key.
    return key && amount !== undefined
      ? [{ key, value: amount, ...(initial !== undefined ? { initialValue: initial } : {}) }]
      : []
  })
}

export function characters(value: unknown): Character[] {
  return (list(value) ?? []).flatMap(item => {
    const raw = record(item)
    const key = str(raw?.key)
    if (!raw || !key) return []
    const talent = record(raw.talent)
    return [
      {
        key,
        level: count(raw.level),
        ascension: count(raw.ascension),
        constellation: count(raw.constellation),
        talent: {
          auto: count(talent?.auto),
          skill: count(talent?.skill),
          burst: count(talent?.burst),
        },
      },
    ]
  })
}

export function weapons(value: unknown): Weapon[] {
  return (list(value) ?? []).flatMap(item => {
    const raw = record(item)
    const key = str(raw?.key)
    if (!raw || !key) return []
    return [
      {
        key,
        level: count(raw.level),
        ascension: count(raw.ascension),
        refinement: count(raw.refinement),
        location: str(raw.location) ?? "",
        lock: raw.lock === true,
        guid: str(raw.gi_guid),
      },
    ]
  })
}

export function artifacts(value: unknown): Artifact[] {
  return (list(value) ?? []).flatMap(item => {
    const raw = record(item)
    const setKey = str(raw?.setKey)
    const mainStatKey = str(raw?.mainStatKey)
    if (!raw || !setKey || !mainStatKey || !isSlot(raw.slotKey)) return []
    const rarity = count(raw.rarity)
    const totalRolls = num(raw.totalRolls)
    const giRolls = str(raw.gi_rolls)
    const active = exactSubstats(rarity, substats(raw.substats), giRolls, totalRolls)
    return [
      {
        setKey,
        slotKey: raw.slotKey,
        level: count(raw.level),
        rarity,
        mainStatKey,
        location: str(raw.location) ?? "",
        lock: raw.lock === true,
        substats: active.substats,
        unactivatedSubstats: substats(raw.unactivatedSubstats),
        totalRolls,
        ...(giRolls !== undefined ? { gi_rolls: giRolls } : {}),
        substatPrecision: active.precision,
        astralMark: raw.astralMark === true,
        // Capture before 1.17.18 spelled it elixerCrafted.
        elixirCrafted: raw.elixirCrafted === true || raw.elixerCrafted === true,
      },
    ]
  })
}

/** Counts by material key; entries that are not numbers are skipped. */
export function materials(value: unknown) {
  const counts = new Map<string, number>()
  for (const [key, entry] of Object.entries(record(value) ?? {})) {
    const n = num(entry)
    if (n !== undefined) counts.set(key, n)
  }
  return counts
}

export function characterInfo(value: unknown) {
  const info = new Map<string, CharacterInfo>()
  for (const [key, entry] of Object.entries(record(value) ?? {})) {
    const raw = record(entry)
    if (raw) info.set(key, { friendship: num(raw.friendship), obtainedAt: ms(raw.obtainedAt) })
  }
  return info
}
