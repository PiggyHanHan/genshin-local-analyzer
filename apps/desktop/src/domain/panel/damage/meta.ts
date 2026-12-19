// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// Reaction definitions and the game's level tables, synced from miao-plugin's DmgCalcMeta.js.
// The tables are data; the reaction entries also carry miao-plugin's small multiplier functions.

import * as generated from "@/generated/combat/engine/meta.js"

export type ReactionArgs = {
  element?: string
  talent?: string
  params: Record<string, unknown>
}

export type ReactionConfig = {
  type: string
  num: (args: ReactionArgs) => number
  title: string
}

type GeneratedMeta = {
  erType: Record<string, ReactionConfig>
  erTitle: Record<string, string>
  stellarConductFactor: readonly number[]
  eleBaseDmg: Record<number, number>
  cryBaseDmg: Record<number, number>
  breakBaseDmg: Record<number, number>
  elationBaseDmg: Record<number, number>
}

const data = generated as unknown as GeneratedMeta

export const ER_TYPE = data.erType
export const ER_TITLE = data.erTitle
export const STELLAR_CONDUCT_FACTOR = data.stellarConductFactor
export const ELE_BASE_DMG = data.eleBaseDmg
export const CRY_BASE_DMG = data.cryBaseDmg
export const BREAK_BASE_DMG = data.breakBaseDmg
export const ELATION_BASE_DMG = data.elationBaseDmg

export function levelTable(table: Record<number, number>, level: number) {
  return table[level] ?? 0
}
