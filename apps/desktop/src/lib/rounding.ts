// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * Rounds to `digits` decimal places, halves away from zero, as the game does
 * for displayed stats. The nudge absorbs binary representation noise so that
 * values such as 13.85 and 70.05 round to 13.9 and 70.1, not down.
 */
export function roundHalfAway(value: number, digits: number): number {
  const factor = 10 ** digits
  const rounded = Math.round(Math.abs(value) * factor + 1e-9) / factor
  return value < 0 ? -rounded : rounded
}
