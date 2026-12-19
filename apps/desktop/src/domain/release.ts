// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * When an item first appeared: a time in milliseconds for characters, a game
 * version for weapons. Never compared across the two, so either is just an
 * order where a larger value is newer.
 */
export type Release = number | string

const VERSION = /^(\d+)\.(\d+)$/

/** The item's order in its release; none when the bundled data does not say. */
export function releaseOrder(release: Release | undefined): number | undefined {
  if (release === undefined) return undefined
  if (typeof release === "number") return release
  const match = VERSION.exec(release)
  if (!match) return undefined
  return Number(match[1]) * 1000 + Number(match[2])
}

/** Newest first; items with no release go last. */
export function compareRelease(a: Release | undefined, b: Release | undefined): number {
  const order = releaseOrder(a)
  const other = releaseOrder(b)
  if (order === undefined) return other === undefined ? 0 : 1
  if (other === undefined) return -1
  return other - order
}
