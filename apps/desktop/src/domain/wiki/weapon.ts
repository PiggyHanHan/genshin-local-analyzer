// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import type { WeaponType } from "@/domain/elements"
import { type WeaponPassive, weaponData, weaponPassive } from "@/domain/names"
import { type WeaponStats, weaponStatsAt } from "@/domain/stats"
import { hasWikiWeapon, WIKI_ASCENSION, WIKI_LEVEL } from "./catalog"

/** The refinements a weapon's passive is shown at. */
export const WIKI_REFINEMENTS = [1, 2, 3, 4, 5] as const

export type WeaponWikiDetail = {
  key: string
  name: string
  icon?: string
  rarity?: number
  type?: WeaponType
  flavor?: string
  stats?: WeaponStats
  /** The passive at each refinement, in WIKI_REFINEMENTS' order; none for weapons without one. */
  passives: readonly (WeaponPassive | undefined)[]
}

/** A weapon's bundled data; none for keys the wiki does not list. */
export function weaponWiki(key: string): WeaponWikiDetail | undefined {
  if (!hasWikiWeapon(key)) return undefined
  const { name, icon, rarity, type, flavor } = weaponData(key)
  return {
    key,
    name,
    icon,
    rarity,
    type,
    flavor,
    stats: weaponStatsAt(key, WIKI_LEVEL, WIKI_ASCENSION),
    passives: WIKI_REFINEMENTS.map(refinement => weaponPassive(key, refinement)),
  }
}
