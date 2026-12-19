// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import type { Artifact, Character, SlotKey, Weapon } from "@/domain/good"
import type { CharacterStats } from "@/domain/stats"
import { scorePanel } from "./score"
import {
  addSubstat,
  addSubstatRoll,
  artifactRollBudget,
  buildArtifact,
  type CustomBuild,
  defaultBuild,
  draftArtifacts,
  draftCharacter,
  draftFrom,
  emptyArtifact,
  isBuildComplete,
  MAIN_STAT_KEYS,
  MAX_SUBSTATS,
  removeSubstat,
  removeSubstatRoll,
  requiredUpgrades,
  SUBSTAT_KEYS,
  sameArtifact,
  sanitizeBuild,
  splitRolls,
  tierValue,
  withBuild,
  withConstellation,
  withInitialCount,
  withLevel,
  withMainStat,
  withRefinement,
  withSlotArtifact,
  withSubstat,
  withSubstatKey,
  withWeapon,
} from "./simulate"

const character: Character = {
  key: "Fischl",
  level: 90,
  ascension: 6,
  constellation: 6,
  talent: { auto: 10, skill: 8, burst: 8 },
}

const weapon: Weapon = {
  key: "AquaSimulacra",
  level: 90,
  ascension: 6,
  refinement: 1,
  location: "Fischl",
  lock: false,
}

function piece(slotKey: Artifact["slotKey"], mainStatKey: string): Artifact {
  return {
    setKey: "GoldenTroupe",
    slotKey,
    level: 20,
    rarity: 5,
    mainStatKey,
    location: "Fischl",
    lock: false,
    substats: [
      { key: "critRate_", value: 10.5 },
      { key: "critDMG_", value: 14.0 },
    ],
    unactivatedSubstats: [],
    astralMark: false,
    elixirCrafted: false,
  }
}

const pieces: Artifact[] = [
  piece("flower", "hp"),
  piece("plume", "atk"),
  piece("sands", "atk_"),
  piece("goblet", "electro_dmg_"),
  piece("circlet", "critRate_"),
]

function stats(): CharacterStats {
  return {
    hp: { base: 0, total: 12000 },
    atk: { base: 0, total: 2000 },
    def: { base: 0, total: 800 },
    eleMas: 0,
    critRate_: 60,
    critDMG_: 120,
    enerRech_: 100,
    heal_: 0,
    pyro_dmg_: 0,
    hydro_dmg_: 0,
    anemo_dmg_: 0,
    electro_dmg_: 46.6,
    dendro_dmg_: 0,
    cryo_dmg_: 0,
    geo_dmg_: 0,
    physical_dmg_: 0,
  }
}

/** A complete +20 custom build with the requested initial substat count. */
function completeBuild(slot: SlotKey, initialCount: 3 | 4 = 4): CustomBuild {
  const base = defaultBuild(slot)
  const initial = base.initial.slice(0, initialCount)
  const upgrades = Array.from({ length: requiredUpgrades(initialCount) }, (_, index) => ({
    key: initial[index % initial.length]?.key ?? initial[0]?.key ?? "",
    tier: 4,
  }))
  return sanitizeBuild(slot, { ...base, initial, upgrades })
}

describe("panel draft", () => {
  it("copies the equipped data without sharing it with the snapshot", () => {
    const draft = draftFrom(character, weapon, pieces)
    expect(draft.constellation).toBe(6)
    expect(draft.weapon).toEqual(weapon)
    expect(draftArtifacts(draft)).toHaveLength(5)
    expect(draftArtifacts(draft).map(a => a.slotKey)).toEqual([
      "flower",
      "plume",
      "sands",
      "goblet",
      "circlet",
    ])
    draft.artifacts.flower?.substats.push({ key: "atk", value: 1 })
    expect(draft.artifacts.flower?.substats).toHaveLength(3)
    expect(pieces[0]?.substats).toHaveLength(2)
  })

  it("clamps the constellation and applies it to the character", () => {
    const draft = draftFrom(character, weapon, pieces)
    expect(withConstellation(draft, 9).constellation).toBe(6)
    expect(withConstellation(draft, -1).constellation).toBe(0)
    expect(draftCharacter(character, withConstellation(draft, 2)).constellation).toBe(2)
    expect(character.constellation).toBe(6)
  })

  it("replaces or removes a slot and tracks weapon refinement", () => {
    const draft = draftFrom(character, weapon, pieces)
    const noWeapon = withWeapon(draft, undefined)
    expect(noWeapon.weapon).toBeUndefined()
    expect(withRefinement(noWeapon, 3).weapon).toBeUndefined()
    expect(withRefinement(draft, 9).weapon?.refinement).toBe(5)
    const onePiece = withSlotArtifact(draft, "flower", undefined)
    expect(onePiece.artifacts.flower).toBeUndefined()
    expect(draftArtifacts(onePiece)).toHaveLength(4)
  })

  it("adds, edits, removes and clears conflicting substats", () => {
    let artifact = emptyArtifact("sands")
    expect(artifact.slotKey).toBe("sands")
    expect(MAIN_STAT_KEYS.sands).toContain(artifact.mainStatKey)
    expect(artifact.substats).toEqual([])
    for (let i = 0; i < MAX_SUBSTATS + 2; i++) artifact = addSubstat(artifact)
    expect(artifact.substats).toHaveLength(MAX_SUBSTATS)
    expect(new Set(artifact.substats.map(s => s.key)).size).toBe(MAX_SUBSTATS)
    expect(artifact.substats.some(s => s.key === artifact.mainStatKey)).toBe(false)
    expect(SUBSTAT_KEYS).toContain(artifact.substats[0]?.key)

    const edited = withSubstat(artifact, 0, { value: 42 })
    expect(edited.substats[0]?.value).toBe(42)

    const removed = removeSubstat(edited, 0)
    expect(removed.substats).toHaveLength(MAX_SUBSTATS - 1)

    // Switching the main stat to one already rolled as a substat drops it.
    const withHpPct = withSubstat(artifact, 3, { key: "hp_", value: 5 })
    const changedMain = withMainStat(withHpPct, "hp_")
    expect(changedMain.mainStatKey).toBe("hp_")
    expect(changedMain.substats.some(s => s.key === "hp_")).toBe(false)
    expect(changedMain.substats).toHaveLength(MAX_SUBSTATS - 1)

    expect(withLevel(edited, 99).level).toBe(20)
    expect(withLevel(edited, -5).level).toBe(0)
    expect(sameArtifact(edited, { ...edited })).toBe(true)
  })
})

describe("custom artifact builder", () => {
  it("gives four roll tiers per substat", () => {
    const value = (tier: number) => tierValue("critRate_", tier)
    expect(value(1)).toBeLessThan(value(2))
    expect(value(2)).toBeLessThan(value(3))
    expect(value(3)).toBeLessThan(value(4))
    // Out-of-range tiers clamp and unknown keys add nothing.
    expect(value(0)).toBe(value(1))
    expect(value(9)).toBe(value(4))
    expect(tierValue("unknown", 4)).toBe(0)
  })

  it("uses each rarity's own roll tiers", () => {
    expect(tierValue("critRate_", 1, 4)).toBe(2.18)
    expect(tierValue("critRate_", 4, 4)).toBe(3.11)
    expect(splitRolls("critRate_", 2.18, 4)).toEqual([{ key: "critRate_", tier: 1 }])
    expect(splitRolls("critRate_", 4.67, 4)).toHaveLength(2)
  })

  it("starts with four distinct non-main substats and waits for upgrades", () => {
    const build = defaultBuild("sands")
    expect(build.initial).toHaveLength(4)
    expect(build.upgrades).toHaveLength(0)
    expect(isBuildComplete("sands", build)).toBe(false)
    expect(new Set(build.initial.map(roll => roll.key)).size).toBe(4)
    expect(build.initial.some(roll => roll.key === build.mainStatKey)).toBe(false)
    const artifact = buildArtifact("sands", build)
    expect(artifact.rarity).toBe(5)
    expect(artifact.level).toBe(20)
    expect(artifact.substatPrecision).toBe("exact")
    expect(artifact.substats).toHaveLength(4)
    expect(artifact.substats.some(substat => substat.key === build.mainStatKey)).toBe(false)

    const finished = completeBuild("sands", 4)
    expect(finished.upgrades).toHaveLength(5)
    expect(isBuildComplete("sands", finished)).toBe(true)
    expect(buildArtifact("sands", finished).totalRolls).toBe(9)
  })

  it("requires 4 upgrades with three initial substats and 5 with four", () => {
    const four = completeBuild("sands", 4)
    const threeComplete = completeBuild("sands", 3)
    expect(threeComplete.initial).toHaveLength(3)
    expect(threeComplete.fourth).toBeDefined()
    expect(threeComplete.upgrades).toHaveLength(4)
    expect(requiredUpgrades(3)).toBe(4)
    expect(requiredUpgrades(4)).toBe(5)

    const draft = draftFrom(character, weapon, pieces)
    const shortThree = { ...threeComplete, upgrades: threeComplete.upgrades.slice(0, 3) }
    expect(withBuild(draft, "flower", shortThree).artifacts.flower).toEqual(draft.artifacts.flower)
    expect(withBuild(draft, "flower", threeComplete).builds.flower).toBeDefined()
    const shortFour = { ...four, upgrades: four.upgrades.slice(0, 4) }
    expect(isBuildComplete("flower", shortFour)).toBe(false)
    const extra = four.upgrades[0] ?? { key: "atk_", tier: 4 }
    const tooMany = { ...four, upgrades: [...four.upgrades, extra] }
    expect(isBuildComplete("flower", tooMany)).toBe(true)
    expect(sanitizeBuild("flower", tooMany).upgrades).toHaveLength(5)
  })

  it("switches between three and four initial rolls without losing the fourth", () => {
    const four = defaultBuild("goblet")
    const fourth = four.initial[3]?.key
    const three = withInitialCount("goblet", four, 3)
    expect(three.initial).toHaveLength(3)
    expect(three.initial.some(roll => roll.key === fourth)).toBe(false)
    expect(three.fourth?.key).toBe(fourth)
    const back = withInitialCount("goblet", three, 4)
    expect(back.initial).toHaveLength(4)
    expect(new Set(back.initial.map(roll => roll.key)).size).toBe(4)
    expect(back.initial.some(roll => roll.key === back.mainStatKey)).toBe(false)
    expect(back.fourth).toBeUndefined()
  })

  it("caps direct edits at the level's upgrade budget", () => {
    const three = artifactRollBudget(buildArtifact("flower", completeBuild("flower", 3)))
    expect(three.initialCount).toBe(3)
    expect(three.upgradesUsed).toBe(4)
    expect(three.maxUpgrades).toBe(4)
    expect(three.canAdd).toBe(false)
    const four = artifactRollBudget(buildArtifact("flower", completeBuild("flower", 4)))
    expect(four.initialCount).toBe(4)
    expect(four.upgradesUsed).toBe(5)
    expect(four.maxUpgrades).toBe(5)
    expect(four.canAdd).toBe(false)
  })

  it("adds and removes tier rolls without typing values", () => {
    let artifact = emptyArtifact("flower")
    artifact = addSubstat(artifact)
    expect(artifact.substats[0]?.value).toBe(0)
    artifact = addSubstatRoll(artifact, 0, 4)
    expect(artifact.substats[0]?.value).toBeCloseTo(tierValue(artifact.substats[0]?.key ?? "", 4))
    const key = artifact.substats[0]?.key ?? ""
    const rolls = splitRolls(key, artifact.substats[0]?.value ?? 0)
    expect(rolls.length).toBeGreaterThan(0)
    expect(rolls.every(roll => roll.tier === 4 && roll.key === key)).toBe(true)
    artifact = removeSubstatRoll(artifact, 0, 4)
    expect(artifact.substats[0]?.value).toBe(0)

    // Changing the key keeps the rolls at their tiers on the new stat.
    const critPiece = withSubstat(addSubstat(emptyArtifact("flower")), 0, {
      key: "critRate_",
      value: tierValue("critRate_", 4),
    })
    const asDamage = withSubstatKey(critPiece, 0, "critDMG_")
    expect(asDamage.substats[0]?.key).toBe("critDMG_")
    expect(asDamage.substats[0]?.value).toBeCloseTo(tierValue("critDMG_", 4))
    expect(splitRolls("hp", 478)).toHaveLength(2)
  })

  it("repairs conflicting keys and keeps upgrades on the final substats", () => {
    const broken: CustomBuild = {
      setKey: "GoldenTroupe",
      mainStatKey: "critRate_",
      initial: [
        { key: "critRate_", tier: 4 },
        { key: "atk_", tier: 3 },
        { key: "atk_", tier: 2 },
        { key: "eleMas", tier: 1 },
      ],
      upgrades: [
        { key: "def", tier: 2 },
        { key: "def", tier: 3 },
        { key: "def", tier: 4 },
        { key: "def", tier: 1 },
        { key: "def", tier: 2 },
      ],
    }
    const safe = sanitizeBuild("circlet", broken)
    expect(safe.initial).toHaveLength(4)
    expect(new Set(safe.initial.map(roll => roll.key)).size).toBe(4)
    expect(safe.initial.some(roll => roll.key === "critRate_")).toBe(false)
    const finalKeys = new Set(safe.initial.map(roll => roll.key))
    expect(safe.upgrades.every(roll => finalKeys.has(roll.key))).toBe(true)
  })

  it("keeps the build on the draft and drops it on direct edits", () => {
    const draft = draftFrom(character, weapon, pieces)
    const custom = withBuild(draft, "flower", completeBuild("flower", 4))
    expect(custom.builds.flower).toBeDefined()
    expect(custom.artifacts.flower?.rarity).toBe(5)
    expect(custom.builds.flower?.initial).toHaveLength(4)

    const rebuilt = withBuild(custom, "flower", {
      ...(custom.builds.flower ?? completeBuild("flower", 4)),
      setKey: "GladiatorFinale",
    })
    expect(rebuilt.builds.flower?.setKey).toBe("GladiatorFinale")

    const edited = withSlotArtifact(
      rebuilt,
      "flower",
      withSubstat(rebuilt.artifacts.flower ?? emptyArtifact("flower"), 0, { value: 99 }),
    )
    expect(edited.builds.flower).toBeUndefined()
    expect(edited.artifacts.flower?.substats[0]?.value).toBe(99)
  })
})

describe("simulated scoring", () => {
  it("re-scores the edited panel and leaves the real pieces alone", () => {
    const draft = draftFrom(character, weapon, pieces)
    const real = scorePanel({
      characterKey: "Fischl",
      element: "electro",
      constellation: character.constellation,
      weapon: { key: weapon.key, refinement: weapon.refinement },
      artifacts: pieces,
      stats: stats(),
    })
    const resolved = {
      character: draftCharacter(character, draft),
      weapon: draft.weapon,
      artifacts: draftArtifacts(draft),
    }
    const copied = scorePanel({
      characterKey: "Fischl",
      element: "electro",
      constellation: resolved.character.constellation,
      weapon: resolved.weapon && {
        key: resolved.weapon.key,
        refinement: resolved.weapon.refinement,
      },
      artifacts: resolved.artifacts,
      stats: stats(),
    })
    expect(copied.total).toBeCloseTo(real.total, 6)
    expect(copied.validRolls).toBeCloseTo(real.validRolls, 6)

    const better = withSlotArtifact(
      draft,
      "flower",
      withSubstat(draft.artifacts.flower ?? emptyArtifact("flower"), 0, { value: 30 }),
    )
    const withBetter = scorePanel({
      characterKey: "Fischl",
      element: "electro",
      constellation: character.constellation,
      weapon: { key: weapon.key, refinement: weapon.refinement },
      artifacts: draftArtifacts(better),
      stats: stats(),
    })
    expect(withBetter.total).toBeGreaterThan(real.total)
  })
})
