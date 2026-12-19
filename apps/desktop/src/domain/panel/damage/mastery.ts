// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// Reaction multipliers by Elemental Mastery, after miao-plugin's DmgMastery.

import { ER_TYPE, type ReactionArgs } from "./meta"

const DEFAULT_PARAMS: Record<string, unknown> = {
  stellarConductCount: 12,
  stellarVortexCount: 6,
}

/** The reaction's masterymultiplier (the extra reaction damage from Elemental Mastery). */
export function masteryMultiple(type: string, mastery = 0) {
  const config = ER_TYPE[type]
  if (!config) return 0
  switch (config.type) {
    case "pct":
      return ((25 / 9) * mastery) / (mastery + 1400)
    case "fusion":
      return (16 * mastery) / (mastery + 2000)
    case "lunar":
    case "stellar":
      return (6 * mastery) / (mastery + 2000)
    case "bonus":
      return (5 * mastery) / (mastery + 1200)
    case "shield":
      return ((40 / 9) * mastery) / (mastery + 1400)
    default:
      return 0
  }
}

/** The reaction's base multiplier, which for amplifying reactions depends on the attacker. */
export function reactionBasePct(
  type: string,
  element: string | undefined,
  talent: string | false | undefined,
  params: Record<string, unknown> = {},
) {
  const config = ER_TYPE[type]
  if (!config) return 1
  const args: ReactionArgs = {
    element,
    talent: talent === false || talent === undefined ? undefined : talent,
    params: { ...DEFAULT_PARAMS, ...params },
  }
  return config.num(args) || 1
}
