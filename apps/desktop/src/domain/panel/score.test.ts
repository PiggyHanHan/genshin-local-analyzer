// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import { mainStatValue } from "@/domain/builds"
import type { Artifact, SlotKey } from "@/domain/good"
import type { CharacterStats } from "@/domain/stats"
import { ATTR_VALUE, AVERAGE_ROLL } from "./attrs"
import { RULES, type RuleInput } from "./rules"
import { markClass, type PanelInput, scorePanel } from "./score"

type Fixture = { key: string; value: number }[]

const SLOT: Record<number, SlotKey> = {
  1: "flower",
  2: "plume",
  3: "sands",
  4: "goblet",
  5: "circlet",
}

function piece(
  index: number,
  setKey: string,
  mainStatKey: string,
  substats: Fixture = [],
): Artifact {
  return {
    setKey,
    slotKey: SLOT[index] ?? "flower",
    level: 20,
    rarity: 5,
    mainStatKey,
    location: "Fischl",
    lock: false,
    substats,
    unactivatedSubstats: [],
    astralMark: false,
    elixirCrafted: false,
  }
}

/** The same five pieces for every case: a crit-heavy Golden Troupe set. */
function goldenTroupe(): Artifact[] {
  return [
    piece(1, "GoldenTroupe", "hp", [
      { key: "critRate_", value: 10.5 },
      { key: "critDMG_", value: 14.0 },
      { key: "atk", value: 33 },
      { key: "eleMas", value: 23 },
    ]),
    piece(2, "GoldenTroupe", "atk", [
      { key: "critRate_", value: 7.0 },
      { key: "critDMG_", value: 21.0 },
      { key: "atk_", value: 5.8 },
      { key: "def", value: 19 },
    ]),
    piece(3, "GoldenTroupe", "atk_", [
      { key: "critRate_", value: 3.9 },
      { key: "critDMG_", value: 7.8 },
      { key: "hp_", value: 5.2 },
      { key: "enerRech_", value: 6.5 },
    ]),
    piece(4, "GoldenTroupe", "electro_dmg_", [
      { key: "critRate_", value: 3.1 },
      { key: "critDMG_", value: 13.2 },
      { key: "atk_", value: 4.7 },
      { key: "def_", value: 7.3 },
    ]),
    piece(5, "GoldenTroupe", "critRate_", [
      { key: "critDMG_", value: 20.2 },
      { key: "atk_", value: 9.3 },
      { key: "hp", value: 209 },
      { key: "eleMas", value: 40 },
    ]),
  ]
}

function stats(at: {
  hp: number
  atk: number
  def: number
  mastery: number
  cpct: number
  cdmg: number
  recharge: number
}): CharacterStats {
  return {
    hp: { base: 0, total: at.hp },
    atk: { base: 0, total: at.atk },
    def: { base: 0, total: at.def },
    eleMas: at.mastery,
    critRate_: at.cpct,
    critDMG_: at.cdmg,
    enerRech_: at.recharge,
    heal_: 0,
    pyro_dmg_: 0,
    hydro_dmg_: 0,
    anemo_dmg_: 0,
    electro_dmg_: 0,
    dendro_dmg_: 0,
    cryo_dmg_: 0,
    geo_dmg_: 0,
    physical_dmg_: 0,
  }
}

const BASE_ATTR = {
  hp: 18000,
  atk: 2100,
  def: 800,
  mastery: 120,
  cpct: 65,
  cdmg: 150,
  recharge: 120,
}

function panel(over: Partial<PanelInput>): PanelInput {
  return {
    characterKey: "Fischl",
    element: "electro",
    constellation: 6,
    weapon: { key: "AquaSimulacra", refinement: 1 },
    artifacts: goldenTroupe(),
    stats: stats(BASE_ATTR),
    ...over,
  }
}

/**
 * Expected values come from miao-plugin's own ArtisMark.js (commit
 * d0048a0ac0459fc2739279fb020cd977f3afbdbe) run on the same panels.
 */
const REFERENCE: Record<
  string,
  { title: string; total: number; grade: string; pieces: [number, string][] }
> = {
  fischl: {
    title: "菲谢尔-通用",
    total: 191.44490895816315,
    grade: "SS",
    pieces: [
      [44.711916939456835, "SSS"],
      [40.772200772200776, "SS"],
      [27.137907137907142, "A"],
      [32.06226634798063, "S"],
      [46.76061776061778, "SSS"],
    ],
  },
  huTao: {
    title: "胡桃-护摩",
    total: 154.2859517155512,
    grade: "S",
    pieces: [
      [43.23781167630029, "SSS"],
      [38.07861247307614, "SS"],
      [19.325071613605246, "B"],
      [8.969204845493506, "C"],
      [44.67525110707601, "SSS"],
    ],
  },
  ganyu: {
    title: "甘雨-永冻",
    total: 167.64271464067986,
    grade: "S",
    pieces: [
      [39.44962416719127, "SS"],
      [41.754663441410436, "SS"],
      [28.749240231819787, "S"],
      [9.937399257787607, "C"],
      [47.75178754247075, "SSS"],
    ],
  },
  furinaC4: {
    title: "芙宁娜-高命",
    total: 119.73419023398489,
    grade: "A",
    pieces: [
      [33.97683397683398, "S"],
      [33.97683397683398, "S"],
      [11.979718366688504, "C"],
      [8.188133986391906, "C"],
      [31.612669927236517, "S"],
    ],
  },
  travelerPyro: {
    title: "火主",
    total: 169.30047782287977,
    grade: "S",
    pieces: [
      [44.914700461165744, "SSS"],
      [40.772200772200776, "SS"],
      [27.337483255850607, "A"],
      [9.748115462401177, "C"],
      [46.52797787126147, "SSS"],
    ],
  },
  furinaSupport: {
    title: "芙宁娜-西风纯辅",
    total: 74.78695532266963,
    grade: "B",
    pieces: [
      [25.482625482625487, "A"],
      [16.98841698841699, "B"],
      [8.281853281853282, "C"],
      [7.523441809156096, "C"],
      [16.510617760617762, "B"],
    ],
  },
}

function ref(key: keyof typeof REFERENCE) {
  const value = REFERENCE[key]
  if (!value) throw new Error(`missing reference ${key}`)
  return value
}

function expectClose(actual: number, expected: number, digits = 2) {
  expect(actual).toBeCloseTo(expected, digits)
}

describe("scorePanel matches miao-plugin", () => {
  it("scores a default-rule character", () => {
    const result = scorePanel(panel({}))
    const reference = ref("fischl")
    expect(result.title).toBe(reference.title)
    expectClose(result.total, reference.total)
    expect(result.grade).toBe(reference.grade)
    result.artifacts.forEach((a, i) => {
      expect(a.index).toBe(i + 1)
      expect(a.grade).toBe(reference.pieces[i]?.[1])
      expectClose(a.score, reference.pieces[i]?.[0] ?? 0)
    })
  })

  it("raises HP weight for 护摩之杖 by refinement", () => {
    const result = scorePanel(
      panel({
        characterKey: "HuTao",
        element: "pyro",
        constellation: 1,
        weapon: { key: "StaffOfHoma", refinement: 2 },
      }),
    )
    const reference = ref("huTao")
    expect(result.title).toBe(reference.title)
    expectClose(result.total, reference.total)
    expect(result.grade).toBe(reference.grade)
  })

  it("applies the 冰套4 rule for 甘雨 with four Blizzard Strayer pieces", () => {
    const artifacts = goldenTroupe().map((a, i) =>
      i < 4
        ? { ...a, setKey: "BlizzardStrayer" }
        : {
            ...a,
            mainStatKey: "critDMG_",
            substats: [
              { key: "critRate_", value: 15.5 },
              { key: "atk_", value: 5.2 },
              { key: "atk", value: 19 },
              { key: "hp_", value: 5.8 },
            ],
          },
    )
    const result = scorePanel(
      panel({
        characterKey: "Ganyu",
        element: "cryo",
        constellation: 0,
        weapon: { key: "AmosBow", refinement: 1 },
        artifacts,
      }),
    )
    const reference = ref("ganyu")
    expect(result.title).toBe(reference.title)
    expectClose(result.total, reference.total)
    expect(result.grade).toBe(reference.grade)
  })

  it("applies 芙宁娜's custom rule at C4", () => {
    const result = scorePanel(
      panel({
        characterKey: "Furina",
        element: "hydro",
        constellation: 4,
        weapon: { key: "FavoniusSword", refinement: 1 },
      }),
    )
    const reference = ref("furinaC4")
    expect(result.title).toBe(reference.title)
    expectClose(result.total, reference.total)
    expect(result.grade).toBe(reference.grade)
  })

  it("branches the Traveler rule on the character's element", () => {
    const result = scorePanel(
      panel({
        characterKey: "TravelerPyro",
        element: "pyro",
        constellation: 6,
        weapon: { key: "PrimordialJadeCutter", refinement: 1 },
      }),
    )
    const reference = ref("travelerPyro")
    expect(result.title).toBe(reference.title)
    expectClose(result.total, reference.total)
    expect(result.grade).toBe(reference.grade)
  })

  it("recognizes a support 芙宁娜 on a Favonius sword", () => {
    const result = scorePanel(
      panel({
        characterKey: "Furina",
        element: "hydro",
        constellation: 2,
        weapon: { key: "FavoniusSword", refinement: 1 },
        stats: stats({
          ...BASE_ATTR,
          hp: 41000,
          atk: 1500,
          mastery: 60,
          cpct: 40,
          cdmg: 90,
          recharge: 260,
        }),
      }),
    )
    const reference = ref("furinaSupport")
    expect(result.title).toBe(reference.title)
    expectClose(result.total, reference.total)
    expect(result.grade).toBe(reference.grade)
  })
})

describe("scorePanel details", () => {
  it("grades by the first threshold a score is under", () => {
    expect(markClass(0)).toBe("D")
    expect(markClass(6.99)).toBe("D")
    expect(markClass(7)).toBe("C")
    expect(markClass(45.42)).toBe("SSS")
    expect(markClass(49)).toBe("ACE")
    expect(markClass(56)).toBe("MAX")
  })

  it("reports 双暴分, effective rolls and the weighted affix summary", () => {
    const result = scorePanel(panel({}))
    // Artifact crit value: circlet crit rate main plus all crit substats.
    const circletMain = mainStatValue(5, "critRate_", 20) ?? 0
    expectClose(result.crit, (24.5 + circletMain) * 2 + 76.2)
    expect(result.affixes[0]?.key).toBe("critDMG_")
    const rolls = result.affixes.reduce((sum, row) => sum + row.rolls, 0)
    expectClose(rolls, result.validRolls)
    expect(result.validRolls).toBeGreaterThan(5)
  })

  it("counts artifact crit only, including a crit-damage circlet main stat", () => {
    const pieces = goldenTroupe().map(piece =>
      piece.slotKey === "circlet"
        ? {
            ...piece,
            mainStatKey: "critDMG_",
            substats: [
              { key: "critRate_", value: 10.5 },
              { key: "atk_", value: 9.3 },
              { key: "hp", value: 209 },
              { key: "eleMas", value: 40 },
            ],
          }
        : piece,
    )
    const result = scorePanel(
      panel({
        artifacts: pieces,
        stats: stats({ ...BASE_ATTR, cpct: 5, cdmg: 50 }),
      }),
    )
    const circletMain = mainStatValue(5, "critDMG_", 20) ?? 0
    const critRate = 10.5 + 7.0 + 3.9 + 3.1 + 10.5
    expectClose(result.crit, critRate * 2 + (14.0 + 21.0 + 7.8 + 13.2 + circletMain))
  })

  it("counts one roll as the affix's middle tier, not its biggest", () => {
    const result = scorePanel(panel({}))
    // Piece 1 has crit rate 10.5: one middle roll is 3.885 * 0.85 = 3.30225.
    const crit = result.artifacts[0]?.substats.find(s => s.key === "critRate_")
    expectClose(crit?.rolls ?? 0, 10.5 / (ATTR_VALUE.cpct * AVERAGE_ROLL))
    expectClose(crit?.rolls ?? 0, 10.5 / 3.30225)
    expect(crit?.upgrades).toBe(Math.round(10.5 / 3.30225))
  })

  it("keeps rolls independent of the character's weight", () => {
    const fischl = scorePanel(panel({}))
    const huTao = scorePanel(
      panel({
        characterKey: "HuTao",
        element: "pyro",
        constellation: 1,
        weapon: { key: "StaffOfHoma", refinement: 2 },
      }),
    )
    // The same 5.8% ATK substat on piece 2: Fischl weights ATK 75, HuTao 50
    // after rules, so their scores differ but their roll counts do not.
    const atkF = fischl.artifacts[1]?.substats.find(s => s.key === "atk_")
    const atkH = huTao.artifacts[1]?.substats.find(s => s.key === "atk_")
    expect(atkF?.weight).not.toBe(atkH?.weight)
    expectClose(atkF?.rolls ?? 0, atkH?.rolls ?? 0)
    expectClose(atkF?.rolls ?? 0, 5.8 / (ATTR_VALUE.atk * AVERAGE_ROLL))
    expectClose(atkF?.score ?? 0, (atkF?.weight ?? 0) * (atkF?.rolls ?? 0) * AVERAGE_ROLL)
    expect(atkF?.score).not.toBeCloseTo(atkH?.score ?? 0, 2)
  })

  it("counts only the character's weighted affixes as effective", () => {
    const result = scorePanel(panel({}))
    // Fischl gives DEF and flat HP no weight; those rolls are computed but
    // neither listed nor added to the effective total.
    expect(result.affixes.some(row => row.key === "def" || row.key === "hp")).toBe(false)
    const unweighted = result.artifacts.flatMap(a => a.substats).filter(s => s.weight === 0)
    expect(unweighted.length).toBeGreaterThan(0)
    expect(unweighted.every(s => s.rolls > 0)).toBe(true)
  })

  it("scores nothing for a character without artifacts", () => {
    const result = scorePanel(panel({ artifacts: [] }))
    expect(result.total).toBe(0)
    expect(result.grade).toBe("D")
    expect(result.artifacts).toEqual([])
  })
})

describe("Danica's custom scoring rule", () => {
  const input: RuleInput = {
    attr: { hp: 0, atk: 0, def: 0, mastery: 0, cpct: 0, cdmg: 0, recharge: 0 },
    elem: "cryo",
    cons: 0,
    weapon: { name: "", affix: 1 },
    artis: { is: () => false },
    rule: (title, attrWeight) => ({ title, attrWeight: attrWeight ?? {} }),
    def: (attrWeight = {}, title = []) => ({ title: title.join("-"), attrWeight }),
  }

  it("drops recharge past C0", () => {
    const config = RULES["达妮卡"]?.({ ...input, cons: 1 })
    expect(config?.title).toBe("高配")
    expect(config?.attrWeight.recharge).toBe(50)
  })

  it("switches to combat weights at high crit", () => {
    const config = RULES["达妮卡"]?.({
      ...input,
      attr: { ...input.attr, cpct: 70, cdmg: 100 },
    })
    expect(config?.title).toBe("战斗")
    expect(config?.attrWeight.cpct).toBe(100)
    expect(config?.attrWeight.cdmg).toBe(100)
    expect(config?.attrWeight.mastery).toBe(60)
  })
})
