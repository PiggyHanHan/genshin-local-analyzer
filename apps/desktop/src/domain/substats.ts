// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * Artifact substat roll tiers from the generated game data and the game's
 * `gi_rolls` record (line/tier digit pairs), used to rebuild a piece's exact
 * substats instead of summing the exporter's rounded display values.
 */

import { builds } from "@/domain/gameData"
import { roundHalfAway } from "@/lib/rounding"
import type { Substat } from "./good"

type TierTable = Readonly<Record<string, Readonly<Record<string, readonly number[]>>>>

const table: TierTable = (builds as unknown as { substatTiers?: TierTable }).substatTiers ?? {}

/** How a piece's substats were obtained: exact game tiers or the exporter's rounded values. */
export type SubstatPrecision = "exact" | "rounded"

/** The roll tiers of one stat at a rarity, lowest first, in GOOD's units. */
export function substatTiers(rarity: number, key: string): readonly number[] | undefined {
  const stats = table[String(rarity)]
  return stats && Object.hasOwn(stats, key) ? stats[key] : undefined
}

/** One roll's value; `tier` counts from 1, the lowest tier. */
export function substatTierValue(rarity: number, key: string, tier: number): number | undefined {
  return substatTiers(rarity, key)?.[tier - 1]
}

type Roll = { line: number; tier: number }

function parseRolls(text: string): Roll[] | undefined {
  if (text.length === 0 || text.length % 2 !== 0) return undefined
  const rolls: Roll[] = []
  for (let index = 0; index < text.length; index += 2) {
    const line = text.charCodeAt(index) - 48
    const tier = text.charCodeAt(index + 1) - 48
    if (line < 0 || line > 9 || tier < 1 || tier > 9) return undefined
    rolls.push({ line, tier })
  }
  return rolls
}

/** The game's rounded display value: hundredths for percentages, whole numbers for flat stats. */
export function roundedSubstatValue(key: string, value: number): number {
  return roundHalfAway(value, key.endsWith("_") ? 1 : 0)
}

export type ExactSubstats = { substats: Substat[]; precision: SubstatPrecision }

/**
 * Rebuilds active substats from `gi_rolls`. The stored values are returned
 * unchanged, marked rounded, when the record is missing or cannot be applied
 * cleanly (a wrong length, an unknown line or tier, or a missing line). Never
 * silently treats a rounded value as exact.
 */
export function exactSubstats(
  rarity: number,
  substats: readonly Substat[],
  giRolls: string | undefined,
  totalRolls: number | undefined,
): ExactSubstats {
  const rounded = (): ExactSubstats => ({
    substats: substats.map(substat => ({ ...substat })),
    precision: "rounded",
  })
  if (!giRolls) return rounded()
  const rolls = parseRolls(giRolls)
  if (!rolls) return rounded()
  if (totalRolls !== undefined && rolls.length !== totalRolls) return rounded()
  const sums = new Map<number, number>()
  const initials = new Map<number, number>()
  for (const roll of rolls) {
    const substat = substats[roll.line]
    if (!substat) return rounded()
    const value = substatTierValue(rarity, substat.key, roll.tier)
    if (value === undefined) return rounded()
    sums.set(roll.line, (sums.get(roll.line) ?? 0) + value)
    if (!initials.has(roll.line)) initials.set(roll.line, value)
  }
  // Every stored substat was rolled at least once, so all of them need a line.
  if (substats.some((_, index) => !sums.has(index))) return rounded()
  // Rolls of 0.01 units are exact decimals; drop binary addition noise.
  const round = (value: number) => Math.round(value * 1e4) / 1e4
  return {
    substats: substats.map((substat, index) => ({
      key: substat.key,
      value: round(sums.get(index) ?? 0),
      ...(substat.initialValue !== undefined && initials.has(index)
        ? { initialValue: round(initials.get(index) ?? 0) }
        : {}),
    })),
    precision: "exact",
  }
}
