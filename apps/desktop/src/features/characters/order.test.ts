// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import type { Character } from "@/domain/good"
import { visibleCharacters } from "./order"

function character(key: string, level: number): Character {
  return {
    key,
    level,
    ascension: 6,
    constellation: 0,
    talent: { auto: 1, skill: 1, burst: 1 },
  }
}

const roster = [character("FakeHeroA", 90), character("FakeHeroB", 80)]
const all = { element: null, rarity: null, query: "", sort: "level" } as const

describe("visibleCharacters", () => {
  it("keeps every character when no rarity is chosen", () => {
    expect(visibleCharacters(roster, all)).toHaveLength(2)
  })

  it("leaves out characters of the other rarity", () => {
    expect(visibleCharacters(roster, { ...all, rarity: 5 })).toEqual([])
  })

  it("sorts by level, then rarity, then release, then name", () => {
    const roster = [
      character("RaidenShogun", 80),
      character("HuTao", 90),
      character("Chevreuse", 90),
      character("Xiangling", 90),
      character("Neuvillette", 90),
    ]
    expect(visibleCharacters(roster, all).map(item => item.key)).toEqual([
      "Neuvillette",
      "HuTao",
      "Chevreuse",
      "Xiangling",
      "RaidenShogun",
    ])
  })

  it("breaks full ties by name", () => {
    const roster = [character("FakeHeroB", 1), character("FakeHeroA", 1)]
    expect(visibleCharacters(roster, all).map(item => item.key)).toEqual(["FakeHeroA", "FakeHeroB"])
  })

  it("sorts by release, newest first, and puts unknown keys last", () => {
    const roster = [
      character("HuTao", 1),
      character("Neuvillette", 1),
      character("FakeHeroA", 1),
      character("RaidenShogun", 1),
      character("Traveler", 1),
    ]
    expect(visibleCharacters(roster, { ...all, sort: "release" }).map(item => item.key)).toEqual([
      "Neuvillette",
      "RaidenShogun",
      "HuTao",
      "Traveler",
      "FakeHeroA",
    ])
  })
})
