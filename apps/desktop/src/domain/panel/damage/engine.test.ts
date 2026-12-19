// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import type { Artifact, Character, Weapon } from "@/domain/good"
import names from "@/generated/names.json"
import { computeDamage } from "./engine"

const WEAPON_BY_TYPE: Record<string, string> = {
  sword: "MistsplitterReforged",
  claymore: "RedhornStonethresher",
  polearm: "StaffOfHoma",
  bow: "AquaSimulacra",
  catalyst: "TomeOfTheEternalFlow",
}

function person(key: string, constellation = 0): Character {
  return {
    key,
    level: 90,
    ascension: 6,
    constellation,
    talent: { auto: 10, skill: 10, burst: 10 },
  }
}

function armed(key: string, refinement = 1): Weapon {
  return { key, level: 90, ascension: 6, refinement, location: "", lock: false }
}

function golden(): Artifact[] {
  const pieces: [Artifact["slotKey"], string, Artifact["substats"]][] = [
    [
      "flower",
      "hp",
      [
        { key: "critRate_", value: 3.9 },
        { key: "critDMG_", value: 7.8 },
        { key: "atk_", value: 5.8 },
        { key: "eleMas", value: 23 },
      ],
    ],
    [
      "plume",
      "atk",
      [
        { key: "critRate_", value: 7.0 },
        { key: "critDMG_", value: 14.0 },
        { key: "atk_", value: 9.3 },
        { key: "hp_", value: 5.2 },
      ],
    ],
    [
      "sands",
      "atk_",
      [
        { key: "critRate_", value: 3.1 },
        { key: "critDMG_", value: 6.2 },
        { key: "atk_", value: 4.7 },
        { key: "eleMas", value: 19 },
      ],
    ],
    [
      "goblet",
      "electro_dmg_",
      [
        { key: "critRate_", value: 3.5 },
        { key: "critDMG_", value: 7.0 },
        { key: "atk_", value: 5.2 },
        { key: "hp_", value: 5.8 },
      ],
    ],
    [
      "circlet",
      "critRate_",
      [
        { key: "critDMG_", value: 14.0 },
        { key: "atk_", value: 4.1 },
        { key: "eleMas", value: 16 },
        { key: "hp_", value: 4.7 },
      ],
    ],
  ]
  return pieces.map(([slotKey, mainStatKey, substats]) => ({
    setKey: "GoldenTroupe",
    slotKey,
    level: 20,
    rarity: 5,
    mainStatKey,
    location: "",
    lock: false,
    substats,
    unactivatedSubstats: [],
    astralMark: false,
    elixirCrafted: false,
  }))
}

describe("computeDamage", () => {
  it("matches miao-plugin's Hu Tao entries", () => {
    const result = computeDamage({
      character: person("HuTao", 1),
      weapon: armed("StaffOfHoma"),
      artifacts: [],
    })
    expect(result.errors).toEqual([])
    expect(result.usedTeamRule).toBe(false)
    expect(result.defaultIndex).toBe(1)
    expect(result.entries.map(entry => entry.title)).toEqual([
      "半血开E重击",
      "半血开E重击蒸发",
      "半血开E后Q",
    ])
    const [normal, vaporize, burst] = result.entries
    expect(normal?.avg).toBeCloseTo(3355.1023294756606, 4)
    expect(normal?.crit).toBeCloseTo(7927.891664764484, 4)
    expect(vaporize?.avg).toBeCloseTo(5032.653494213491, 4)
    expect(vaporize?.crit).toBeCloseTo(11891.837497146726, 4)
    expect(burst?.avg).toBeCloseTo(8540.461668500378, 4)
    expect(burst?.crit).toBeCloseTo(20180.563281217772, 4)
    // A buff title must have its placeholder filled from the attribute it names.
    for (const entry of result.entries) {
      expect(entry.buffs.some(buff => buff.includes("[atkPlus]"))).toBe(false)
    }
  })

  it("uses miao-plugin's preset team only when asked", () => {
    const solo = computeDamage({
      character: person("HuTao", 1),
      weapon: armed("StaffOfHoma"),
      artifacts: [],
    })
    const team = computeDamage({
      character: person("HuTao", 1),
      weapon: armed("StaffOfHoma"),
      artifacts: [],
      team: true,
    })
    expect(team.teamAvailable).toBe(true)
    expect(team.usedTeamRule).toBe(true)
    expect(solo.usedTeamRule).toBe(false)
    expect(team.entries.map(entry => entry.title)).toContain("胡桃双水半血重击蒸发")
    expect(team.entries[2]?.avg).toBeCloseTo(8464.073854500832, 4)
    expect(team.entries[2]?.crit).toBeCloseTo(20000.063774965387, 4)
  })

  it("uses the weapon, artifact set and static panel in Fischl's entries", () => {
    const result = computeDamage({
      character: person("Fischl", 6),
      weapon: armed("AquaSimulacra"),
      artifacts: golden(),
    })
    expect(result.errors).toEqual([])
    expect(result.entries.map(entry => entry.title)).toEqual([
      "奥兹攻击激化伤害",
      "奥兹攻击伤害",
      "奥兹召唤伤害",
      "至夜幻现伤害",
    ])
    expect(result.entries[0]?.avg).toBeCloseTo(11542.759000643733, 4)
    expect(result.entries[0]?.crit).toBeCloseTo(16547.40169209526, 4)
    expect(result.entries[1]?.avg).toBeCloseTo(7319.943788943801, 4)
    expect(result.entries[1]?.crit).toBeCloseTo(10493.682683009816, 4)
  })

  it("scales Neuvillette's charged attack from HP", () => {
    const result = computeDamage({
      character: person("Neuvillette"),
      weapon: armed("TomeOfTheEternalFlow"),
      artifacts: [],
    })
    expect(result.errors).toEqual([])
    expect(result.entries[0]?.title).toBe("重击伤害")
    expect(result.entries[0]?.avg).toBeCloseTo(3052.4713381309325, 4)
    expect(result.entries[0]?.crit).toBeCloseTo(7758.213378831463, 4)
  })

  it("says when a character has no damage rule", () => {
    const result = computeDamage({ character: person("NoSuchHero"), artifacts: [] })
    expect(result.available).toBe(false)
    expect(result.entries).toEqual([])
  })

  it("computes every bundled character, with gear and at C6, without errors", () => {
    for (const key of Object.keys(names.characters)) {
      const type = (names.characters as Record<string, { weapon?: string }>)[key]?.weapon
      const weaponKey = type ? WEAPON_BY_TYPE[type] : undefined
      const result = computeDamage({
        character: person(key, 6),
        weapon: weaponKey ? armed(weaponKey) : undefined,
        artifacts: golden(),
      })
      if (!result.available) continue
      expect(result.errors, key).toEqual([])
      expect(result.entries.length, key).toBeGreaterThan(0)
    }
  })
})
