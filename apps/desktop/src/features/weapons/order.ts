// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import type { WeaponType } from "@/domain/elements"
import type { Weapon } from "@/domain/good"
import { lookup, weaponData } from "@/domain/names"
import { compareRelease } from "@/domain/release"
import { lang } from "@/i18n"
import type { WeaponSort } from "@/stores/weaponListStore"

/** A weapon with what the name table says about it, as the table and cards show it. */
export type WeaponRow = {
  /** The weapon's place in the export: weapons have no id of their own. */
  id: number
  weapon: Weapon
  name: string
  icon?: string
  /** Unknown for keys newer than the bundled data. */
  rarity?: number
  type?: WeaponType
  /** The version it first appeared in; unknown for keys newer than the bundled data. */
  release?: string
  /** The wielder's name and icon; none when unequipped. */
  wielder?: { name: string; icon?: string }
}

export function weaponRows(weapons: readonly Weapon[]): WeaponRow[] {
  return weapons.map((weapon, id) => ({
    id,
    weapon,
    ...weaponData(weapon.key),
    wielder: weapon.location ? lookup("characters", weapon.location) : undefined,
  }))
}

/** The numbers in the page's subtitle. */
export function weaponCounts(rows: readonly WeaponRow[]) {
  const count = (test: (row: WeaponRow) => boolean) => rows.filter(test).length
  return {
    total: rows.length,
    five: count(row => row.rarity === 5),
    four: count(row => row.rarity === 4),
    equipped: count(row => row.weapon.location !== ""),
  }
}

/** The sort options, in the order the picker shows them. */
export const WEAPON_SORTS: readonly WeaponSort[] = ["level", "rarity", "release", "refinement"]

const COMPARE: Record<WeaponSort, (a: WeaponRow, b: WeaponRow) => number> = {
  release: (a, b) => compareRelease(a.release, b.release),
  rarity: (a, b) => (b.rarity ?? 0) - (a.rarity ?? 0),
  level: (a, b) => b.weapon.level - a.weapon.level,
  refinement: (a, b) => b.weapon.refinement - a.weapon.refinement,
}

/** The chosen sort first, then the ties it falls back on. */
const FALLBACKS: Record<WeaponSort, readonly WeaponSort[]> = {
  level: ["level", "rarity", "release"],
  rarity: ["rarity", "level", "refinement"],
  release: ["release", "rarity", "level", "refinement"],
  refinement: ["refinement", "rarity", "level"],
}

type Options = { type: WeaponType | null; onlyFree: boolean; query: string; sort: WeaponSort }

/**
 * The rows the table and cards show, in their order: filtered by type, by the search in the
 * name and, if asked, to unequipped weapons; sorted by the chosen value and its fallbacks,
 * all highest first, then by name and key.
 */
export function visibleWeapons(rows: readonly WeaponRow[], options: Options) {
  const sorts = FALLBACKS[options.sort]
  const query = options.query.trim().toLowerCase()
  return rows
    .filter(row => options.type === null || row.type === options.type)
    .filter(row => query === "" || row.name.toLowerCase().includes(query))
    .filter(row => !options.onlyFree || row.weapon.location === "")
    .sort((a, b) => {
      for (const sort of sorts) {
        const order = COMPARE[sort](a, b)
        if (order !== 0) return order
      }
      return a.name.localeCompare(b.name, lang) || a.weapon.key.localeCompare(b.weapon.key)
    })
}
