// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import { exactSubstats, roundedSubstatValue, substatTiers, substatTierValue } from "./substats"

/** A made-up 5★ piece from the capture protocol's gi_rolls test cases. */
const fiveStar = [
  { key: "critRate_", value: 9.7, initialValue: 3.9 },
  { key: "critDMG_", value: 21.0, initialValue: 6.2 },
  { key: "enerRech_", value: 4.5, initialValue: 4.5 },
  { key: "atk_", value: 11.1, initialValue: 5.3 },
]

describe("substat tiers", () => {
  it("has the game's tiers for 5★ and 4★, lowest first", () => {
    expect(substatTiers(5, "critRate_")).toEqual([2.72, 3.11, 3.5, 3.89])
    expect(substatTiers(4, "critRate_")).toEqual([2.18, 2.49, 2.8, 3.11])
    expect(substatTiers(5, "hp")).toEqual([209.13, 239, 268.88, 298.75])
    expect(substatTierValue(5, "hp_", 4)).toBe(5.83)
    expect(substatTiers(5, "notAStat")).toBeUndefined()
  })

  it("rebuilds 5★ substats from gi_rolls, not the rounded sums", () => {
    const rebuilt = exactSubstats(5, fiveStar, "041221331401133402", 9)
    expect(rebuilt.precision).toBe("exact")
    expect(rebuilt.substats.map(s => s.key)).toEqual(["critRate_", "critDMG_", "enerRech_", "atk_"])
    expect(rebuilt.substats.map(s => s.value)).toEqual([9.72, 20.98, 4.53, 11.08])
    expect(rebuilt.substats.map(s => s.initialValue)).toEqual([3.89, 6.22, 4.53, 5.25])
    // The exact numbers still display as the exporter wrote them.
    for (const [index, substat] of rebuilt.substats.entries()) {
      expect(roundedSubstatValue(substat.key, substat.value)).toBe(fiveStar[index]?.value)
    }
  })

  it("rebuilds 4★ substats from their own tiers", () => {
    const rebuilt = exactSubstats(
      4,
      [
        { key: "critRate_", value: 2.2, initialValue: 2.2 },
        { key: "hp", value: 191, initialValue: 191 },
      ],
      "0112",
      2,
    )
    expect(rebuilt.precision).toBe("exact")
    expect(rebuilt.substats.map(s => s.value)).toEqual([2.18, 191.2])
  })

  it("keeps the exporter's rounded values when gi_rolls is absent or unusable", () => {
    const rounded = exactSubstats(5, fiveStar, undefined, 9)
    expect(rounded.precision).toBe("rounded")
    expect(rounded.substats).toEqual(fiveStar)

    expect(exactSubstats(5, fiveStar, "", 9).precision).toBe("rounded")
    expect(exactSubstats(5, fiveStar, "041221331401133402", 8).precision).toBe("rounded")
    expect(exactSubstats(5, fiveStar, "04122133140113340", 9).precision).toBe("rounded")
    expect(exactSubstats(5, fiveStar, "04122133140113340204", 9).precision).toBe("rounded")
    expect(exactSubstats(5, fiveStar, "041221331401133405", 9).precision).toBe("rounded")
    expect(exactSubstats(5, fiveStar, "0412213314011334x2", 9).precision).toBe("rounded")
    expect(exactSubstats(5, fiveStar, "041221331401133402", undefined).precision).toBe("exact")
    expect(exactSubstats(5, fiveStar.slice(0, 3), "041221331401133402", 9).precision).toBe(
      "rounded",
    )
    expect(exactSubstats(5, fiveStar, undefined, 9).substats).not.toBe(fiveStar)
  })
})
