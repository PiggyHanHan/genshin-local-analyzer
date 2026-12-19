// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import { mainStatValue } from "@/domain/builds"
import type { Artifact, Character, SlotKey, Weapon } from "@/domain/good"
import { characterStats } from "@/domain/stats"
import { characterPanel } from "./panel"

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

function piece(setKey: string, slotKey: SlotKey, mainStatKey: string): Artifact {
  return {
    setKey,
    slotKey,
    level: 20,
    rarity: 5,
    mainStatKey,
    location: "",
    lock: false,
    substats: [],
    unactivatedSubstats: [],
    astralMark: false,
    elixirCrafted: false,
  }
}

function twoPiece(setKey: string) {
  return [piece(setKey, "flower", "hp"), piece(setKey, "plume", "atk")]
}

describe("characterPanel", () => {
  it("adds a weapon's static passive to the panel, at its refinement", () => {
    const hutao = person("HuTao")
    const plain = characterPanel(hutao, undefined, [])
    const homa = characterPanel(hutao, armed("StaffOfHoma"), [])
    if (!plain || !homa) throw new Error("no Hu Tao panel")
    expect(homa.stats.hp.total / plain.stats.hp.total).toBeCloseTo(1.2, 10)
    expect(homa.attr.hp).toBeCloseTo(homa.stats.hp.total, 8)

    const r5 = characterPanel(hutao, armed("StaffOfHoma", 5), [])
    if (!r5) throw new Error("no refined panel")
    // At R5 the HP passive is 40%, not 20%.
    expect(r5.stats.hp.total / plain.stats.hp.total).toBeCloseTo(1.4, 10)
  })

  it("adds a character's static passive", () => {
    const xingqiu = characterPanel(person("Xingqiu"), undefined, [])
    if (!xingqiu) throw new Error("no Xingqiu panel")
    expect(xingqiu.attr.dmg).toBeCloseTo(20, 8)
    expect(xingqiu.stats.hydro_dmg_).toBeCloseTo(20, 8)

    const kokomi = characterPanel(person("SangonomiyaKokomi"), undefined, [])
    if (!kokomi) throw new Error("no Kokomi panel")
    expect(kokomi.stats.critRate_).toBeCloseTo(-95, 8)
    expect(kokomi.stats.heal_).toBeCloseTo(25, 8)
  })

  it("adds the Travelers' permanent bonuses on top of the data tables", () => {
    const traveler = person("TravelerAnemo")
    const base = characterStats(traveler, undefined, [])
    const panel = characterPanel(traveler, undefined, [])
    if (!base || !panel) throw new Error("no Traveler panel")
    expect(panel.stats.hp.base - base.hp.base).toBeCloseTo(50, 8)
    expect(panel.stats.atk.base - base.atk.base).toBeCloseTo(7, 8)
    expect(panel.stats.critRate_ - base.critRate_).toBeCloseTo(10, 8)
    expect(panel.stats.critDMG_ - base.critDMG_).toBeCloseTo(20, 8)
    expect(panel.stats.enerRech_ - base.enerRech_).toBeCloseTo(20, 8)
    expect(panel.stats.eleMas - base.eleMas).toBeCloseTo(15, 8)
    expect(panel.stats.hp.total).toBeCloseTo((base.hp.base + 50) * 1.2, 8)
  })

  it("adds a two-piece set's static stats from the rule tables without double counting", () => {
    const raiden = person("RaidenShogun")
    const doctor = characterPanel(raiden, undefined, twoPiece("TravelingDoctor"))
    if (!doctor) throw new Error("no Traveling Doctor panel")
    // The game's set table lacks this bonus; miao-plugin's rule has it.
    expect(doctor.stats.heal_).toBeCloseTo(20, 8)

    const bolide = characterPanel(raiden, undefined, twoPiece("RetracingBolide"))
    if (!bolide) throw new Error("no Retracing Bolide panel")
    expect(bolide.attr.shield).toBeCloseTo(135, 8)

    const base = characterStats(raiden, undefined, [])
    const emblem = characterPanel(raiden, undefined, twoPiece("EmblemOfSeveredFate"))
    if (!base || !emblem) throw new Error("no Emblem panel")
    // Both tables list the 20% recharge; the panel must add it once.
    expect(emblem.stats.enerRech_ - base.enerRech_).toBeCloseTo(20, 8)
  })

  it("sends off-element goblet damage to coloringDmg", () => {
    const hutao = person("HuTao")
    const electro = characterPanel(hutao, undefined, [
      piece("GoldenTroupe", "goblet", "electro_dmg_"),
    ])
    if (!electro) throw new Error("no colored panel")
    const expected = mainStatValue(5, "electro_dmg_", 20) ?? 0
    expect(electro.attr.coloringDmg).toBeCloseTo(expected, 8)
    expect(electro.attr.dmg).toBeCloseTo(0, 8)
    expect(electro.stats.electro_dmg_).toBeCloseTo(expected, 8)

    const pyro = characterPanel(hutao, undefined, [piece("GoldenTroupe", "goblet", "pyro_dmg_")])
    if (!pyro) throw new Error("no matching panel")
    expect(pyro.attr.dmg).toBeCloseTo(expected, 8)
  })
})
