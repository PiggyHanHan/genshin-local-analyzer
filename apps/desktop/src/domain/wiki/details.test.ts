// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { afterEach, describe, expect, it } from "vitest"
import { SLOTS } from "@/domain/good"
import {
  characterDataStatic,
  characterProfile,
  characterTalents,
  constellations,
  lookup,
  setTraveler,
  weaponPassive,
} from "@/domain/names"
import { artifactSetWiki } from "./artifact"
import { characterWiki } from "./character"
import { WIKI_REFINEMENTS, weaponWiki } from "./weapon"

describe("characterWiki", () => {
  it("has a playable character's profile, stats, talents, passives and constellations", () => {
    const detail = characterWiki("HuTao")
    expect(detail?.data).toEqual(characterDataStatic("HuTao"))
    expect(detail?.profile).toEqual(characterProfile("HuTao"))
    expect(detail?.base?.hp).toBeGreaterThan(0)
    expect(detail?.talents).toEqual(characterTalents("HuTao").talents)
    expect(detail?.passives).toEqual(characterTalents("HuTao").passives)
    expect(detail?.constellations).toEqual(constellations("HuTao"))
    expect(detail?.constellations).toHaveLength(6)
  })

  it("has nothing for the Manekins, unknown keys or prototype names", () => {
    expect(characterWiki("Manekin")).toBeUndefined()
    expect(characterWiki("Manekina")).toBeUndefined()
    expect(characterWiki("NoSuchFakeHero")).toBeUndefined()
    expect(characterWiki("constructor")).toBeUndefined()
  })

  it("never takes the shown account's Traveler icon", () => {
    setTraveler(10000007)
    expect(characterWiki("TravelerAnemo")?.data.icon).toBeUndefined()
    expect(lookup("characters", "TravelerAnemo").icon).toBe("UI_AvatarIcon_PlayerGirl")
    setTraveler(10000005)
    expect(characterWiki("TravelerAnemo")?.data.icon).toBeUndefined()
  })
})

afterEach(() => setTraveler(undefined))

describe("weaponWiki", () => {
  it("has a weapon's stats and its passive at every refinement", () => {
    const detail = weaponWiki("EngulfingLightning")
    expect(detail?.stats?.atk).toBeGreaterThan(0)
    expect(detail?.passives).toHaveLength(WIKI_REFINEMENTS.length)
    expect(detail?.passives).toEqual(
      WIKI_REFINEMENTS.map(refinement => weaponPassive("EngulfingLightning", refinement)),
    )
    expect(
      detail?.passives[4]?.segments
        .filter(segment => segment.highlight)
        .map(segment => segment.text),
    ).toEqual(["56%", "120%", "50%"])
    expect(detail?.flavor?.length).toBeGreaterThan(0)
  })

  it("leaves the passive empty for weapons without one and has nothing for unknown keys", () => {
    expect(weaponWiki("DullBlade")?.passives[0]).toBeUndefined()
    expect(weaponWiki("NoSuchFakeBlade")).toBeUndefined()
    expect(weaponWiki("constructor")).toBeUndefined()
  })
})

describe("artifactSetWiki", () => {
  it("has the set's effects and five slot icons", () => {
    const detail = artifactSetWiki("EmblemOfSeveredFate")
    expect(detail?.effects.map(effect => effect.need)).toEqual([2, 4])
    expect(detail?.pieces.map(piece => piece.slot)).toEqual([...SLOTS])
    expect(detail?.pieces.every(piece => piece.icon !== undefined)).toBe(true)
  })

  it("has nothing for keys the bundled data lacks", () => {
    expect(artifactSetWiki("NoSuchFakeSet")).toBeUndefined()
    expect(artifactSetWiki("constructor")).toBeUndefined()
  })
})
