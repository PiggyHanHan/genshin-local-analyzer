// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import { builds, names } from "@/domain/gameData"
import {
  filterWikiArtifactSets,
  filterWikiCharacters,
  filterWikiWeapons,
  hasWikiArtifactSet,
  hasWikiCharacter,
  hasWikiWeapon,
  raritiesOf,
  WIKI_ARTIFACT_SETS,
  WIKI_CHARACTERS,
  WIKI_WEAPONS,
  type WikiArtifactSet,
  type WikiCharacter,
  type WikiWeapon,
} from "./catalog"

describe("wiki catalogs", () => {
  it("lists every playable character once, with all Travelers and neither Manekin", () => {
    const keys = WIKI_CHARACTERS.map(item => item.key)
    expect(new Set(keys).size).toBe(keys.length)
    const travelers = Object.keys(names.characters).filter(key => key.startsWith("Traveler"))
    expect(travelers.length).toBeGreaterThan(5)
    expect(travelers.every(key => keys.includes(key))).toBe(true)
    expect(keys.every(key => Object.hasOwn(builds.characterStats, key))).toBe(true)
    expect(keys).toHaveLength(Object.keys(builds.characterStats).length)
    expect(keys).not.toContain("Manekin")
    expect(keys).not.toContain("Manekina")
    expect(hasWikiCharacter("TravelerAnemo")).toBe(true)
    expect(hasWikiCharacter("Manekin")).toBe(false)
    expect(hasWikiCharacter("NoSuchFakeHero")).toBe(false)
    expect(hasWikiCharacter("constructor")).toBe(false)
  })

  it("lists every weapon and artifact set once, in the bundled data", () => {
    const weapons = WIKI_WEAPONS.map(item => item.key)
    expect(new Set(weapons).size).toBe(weapons.length)
    expect(weapons.toSorted()).toEqual(Object.keys(names.weapons).toSorted())
    expect(hasWikiWeapon("EngulfingLightning")).toBe(true)
    expect(hasWikiWeapon("NoSuchFakeBlade")).toBe(false)

    const sets = WIKI_ARTIFACT_SETS.map(item => item.key)
    expect(new Set(sets).size).toBe(sets.length)
    expect(sets.toSorted()).toEqual(Object.keys(names.artifactSets).toSorted())
    expect(hasWikiArtifactSet("EmblemOfSeveredFate")).toBe(true)
    expect(hasWikiArtifactSet("NoSuchFakeSet")).toBe(false)
  })

  it("gives every listed item a release, and every artifact set its rarity", () => {
    expect(WIKI_CHARACTERS.every(item => item.release !== undefined)).toBe(true)
    expect(WIKI_WEAPONS.every(item => item.release !== undefined)).toBe(true)
    expect(WIKI_ARTIFACT_SETS.every(item => item.release !== undefined)).toBe(true)
    expect(WIKI_ARTIFACT_SETS.every(item => item.rarity !== undefined)).toBe(true)
  })
})

describe("wiki filters", () => {
  const characters: WikiCharacter[] = [
    {
      key: "beta",
      name: "beta",
      rarity: 4,
      element: "pyro",
      weapon: "sword",
      release: 100,
    },
    {
      key: "alpha",
      name: "alpha",
      rarity: 5,
      element: "pyro",
      weapon: "polearm",
      release: 300,
    },
    {
      key: "gamma",
      name: "gamma",
      rarity: 5,
      element: "hydro",
      weapon: "sword",
      release: 200,
    },
  ]
  const base = {
    query: "",
    element: null,
    weapon: null,
    rarity: null,
    sort: "name" as const,
  }

  it("searches names without regard to case and combines the other filters", () => {
    expect(filterWikiCharacters(characters, { ...base, query: "ALPHA" }).map(i => i.key)).toEqual([
      "alpha",
    ])
    const combined = filterWikiCharacters(characters, {
      ...base,
      element: "pyro",
      weapon: "sword",
      rarity: 4,
    })
    expect(combined.map(i => i.key)).toEqual(["beta"])
    expect(filterWikiCharacters(characters, { ...base, element: "cryo" })).toEqual([])
  })

  it("sorts by name or by rarity, highest first", () => {
    expect(filterWikiCharacters(characters, base).map(i => i.key)).toEqual([
      "alpha",
      "beta",
      "gamma",
    ])
    expect(
      filterWikiCharacters(characters, { ...base, sort: "rarity" }).map(item => item.key),
    ).toEqual(["alpha", "gamma", "beta"])
  })

  it("sorts by release, newest first, and puts unknown releases last", () => {
    const withUnknown = [
      ...characters,
      { key: "aardvark", name: "aardvark", rarity: 4, release: 300 },
      { key: "delta", name: "delta" },
    ]
    expect(
      filterWikiCharacters(withUnknown, { ...base, sort: "release" }).map(item => item.key),
    ).toEqual(["alpha", "aardvark", "gamma", "beta", "delta"])
  })

  it("filters weapons by type, rarity and name", () => {
    const weapons: WikiWeapon[] = [
      { key: "w2", name: "Beta", rarity: 3, type: "bow", release: "7.2" },
      { key: "w1", name: "alpha", rarity: 5, type: "bow", release: "7.3" },
      { key: "w3", name: "gamma", rarity: 4, type: "sword", release: "7.0" },
    ]
    const filter = { query: "", type: null, rarity: null, sort: "rarity" as const }
    expect(filterWikiWeapons(weapons, filter).map(i => i.key)).toEqual(["w1", "w3", "w2"])
    expect(filterWikiWeapons(weapons, { ...filter, type: "bow" }).map(i => i.key)).toEqual([
      "w1",
      "w2",
    ])
    expect(filterWikiWeapons(weapons, { ...filter, query: "GAM" }).map(i => i.key)).toEqual(["w3"])
    expect(filterWikiWeapons(weapons, { ...filter, rarity: 4 }).map(i => i.key)).toEqual(["w3"])
    expect(
      filterWikiWeapons(weapons, { ...filter, sort: "release" as const }).map(i => i.key),
    ).toEqual(["w1", "w2", "w3"])
  })

  it("filters artifact sets by name", () => {
    const sets: WikiArtifactSet[] = [
      { key: "s1", name: "Alpha", effects: [] },
      { key: "s2", name: "Beta", effects: [] },
    ]
    expect(filterWikiArtifactSets(sets, { query: "alp", sort: "name" }).map(i => i.key)).toEqual([
      "s1",
    ])
    expect(filterWikiArtifactSets(sets, { query: "  ", sort: "name" }).map(i => i.key)).toEqual([
      "s1",
      "s2",
    ])
    expect(filterWikiArtifactSets(sets, { query: "missing", sort: "name" })).toEqual([])
  })

  it("sorts artifact sets by release, then rarity, then name", () => {
    const sets: WikiArtifactSet[] = [
      { key: "old", name: "Old", rarity: 5, release: "1.0", effects: [] },
      { key: "zeta", name: "Zeta", rarity: 4, release: "7.3", effects: [] },
      { key: "beta", name: "Beta", rarity: 5, release: "7.3", effects: [] },
      { key: "aardvark", name: "Aardvark", rarity: 5, release: "7.3", effects: [] },
      { key: "unknown", name: "Unknown", rarity: 5, effects: [] },
    ]
    expect(
      filterWikiArtifactSets(sets, { query: "", sort: "release" }).map(item => item.key),
    ).toEqual(["aardvark", "beta", "zeta", "old", "unknown"])
  })

  it("lists the rarities the items have, highest first, once each", () => {
    expect(raritiesOf([{ rarity: 4 }, { rarity: 5 }, {}, { rarity: 4 }])).toEqual([5, 4])
    expect(raritiesOf([{}])).toEqual([])
  })
})
