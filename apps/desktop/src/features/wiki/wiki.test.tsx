// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, describe, expect, it, vi } from "vitest"
import { formatStat } from "@/domain/builds"
import { SLOTS } from "@/domain/good"
import { setTraveler } from "@/domain/names"
import { artifactSetWiki } from "@/domain/wiki/artifact"
import { characterWiki } from "@/domain/wiki/character"
import { weaponWiki } from "@/domain/wiki/weapon"
import { text } from "@/i18n"
import { ArtifactSetWikiDetail } from "./artifacts/ArtifactSetWikiDetail"
import { ArtifactSetWikiList } from "./artifacts/ArtifactSetWikiList"
import { CharacterWikiDetail } from "./characters/CharacterWikiDetail"
import { CharacterWikiList } from "./characters/CharacterWikiList"
import { WeaponWikiDetail } from "./weapons/WeaponWikiDetail"
import { WeaponWikiList } from "./weapons/WeaponWikiList"

// The route module reads window.location as it loads; these tests only render.
vi.mock("@/lib/route", () => ({
  navigate: () => {},
  usePage: () => "home",
  useRoute: () => ({ page: "home" }),
}))

const t = text.wiki

afterEach(() => setTraveler(undefined))

describe("wiki lists", () => {
  it("renders every list with no account or snapshot", () => {
    const characters = renderToStaticMarkup(<CharacterWikiList />)
    expect(characters).toContain(t.search.characters)
    expect(characters).toContain(characterWiki("HuTao")?.data.name)

    const weapons = renderToStaticMarkup(<WeaponWikiList />)
    expect(weapons).toContain(t.search.weapons)
    expect(weapons).toContain(weaponWiki("EngulfingLightning")?.name)

    const artifacts = renderToStaticMarkup(<ArtifactSetWikiList />)
    expect(artifacts).toContain(t.search.artifacts)
    expect(artifacts).toContain(t.sort)
    expect(artifacts).toContain(artifactSetWiki("EmblemOfSeveredFate")?.name)
    const newest = artifactSetWiki("EmpyreanSojourn")?.name ?? ""
    const older = artifactSetWiki("EmblemOfSeveredFate")?.name ?? ""
    expect(newest).not.toBe("")
    expect(older).not.toBe("")
    expect(artifacts.indexOf(newest)).toBeLessThan(artifacts.indexOf(older))
  })
})

describe("CharacterWikiDetail", () => {
  it("shows identity, base stats, talents, passives and constellations", () => {
    const detail = characterWiki("HuTao")
    const html = renderToStaticMarkup(<CharacterWikiDetail characterKey="HuTao" />)
    expect(html).toContain(t.character.stats)
    expect(html).toContain(t.character.talents)
    expect(html).toContain(t.character.passives)
    expect(html).toContain(t.character.constellations)
    expect(html).toContain(detail?.data.name)
    expect(html).toContain(detail?.profile?.title)
    expect(html).toContain(detail?.talents?.skill.name)
    expect(html).toContain(detail?.talents?.skill.text)
    expect(html).toContain(detail?.passives[0]?.name)
    expect(html).toContain(detail?.constellations[0]?.name)
    expect(html).toContain(detail?.constellations[0]?.text)
  })

  it("shows the bundled Traveler icon rules, whatever account is shown", () => {
    setTraveler(10000007)
    const html = renderToStaticMarkup(<CharacterWikiDetail characterKey="TravelerAnemo" />)
    expect(html).not.toContain("PlayerGirl")
    expect(html).toContain(characterWiki("TravelerAnemo")?.data.name)
  })

  it("says so when an entry is not in the bundled data", () => {
    const html = renderToStaticMarkup(<CharacterWikiDetail characterKey="NoSuchFakeHero" />)
    expect(html).toContain(t.notFound("NoSuchFakeHero"))
  })
})

describe("WeaponWikiDetail", () => {
  it("shows stats, the passive and the description", () => {
    const detail = weaponWiki("EngulfingLightning")
    const html = renderToStaticMarkup(<WeaponWikiDetail weaponKey="EngulfingLightning" />)
    expect(html).toContain(t.weapon.stats)
    expect(html).toContain(t.weapon.passive)
    expect(html).toContain(t.weapon.flavor)
    expect(html).toContain(formatStat("atk", detail?.stats?.atk ?? Number.NaN))
    expect(html).toContain(formatStat("enerRech_", detail?.stats?.sub?.value ?? Number.NaN))
    expect(html).toContain(detail?.passives[0]?.name)
    expect(html).toContain(detail?.flavor)
    for (const refinement of [1, 2, 3, 4, 5]) {
      expect(html).toContain(text.characters.refinement(refinement))
    }
  })

  it("shows placeholders when the weapon has no passive, and a missing entry", () => {
    const noPassive = renderToStaticMarkup(<WeaponWikiDetail weaponKey="DullBlade" />)
    expect(noPassive).toContain(t.weapon.noPassive)
    const missing = renderToStaticMarkup(<WeaponWikiDetail weaponKey="NoSuchFakeBlade" />)
    expect(missing).toContain(t.notFound("NoSuchFakeBlade"))
  })
})

describe("ArtifactSetWikiDetail", () => {
  it("shows the set effects and all five slots", () => {
    const detail = artifactSetWiki("EmblemOfSeveredFate")
    const html = renderToStaticMarkup(<ArtifactSetWikiDetail setKey="EmblemOfSeveredFate" />)
    expect(html).toContain(t.artifact.effects)
    expect(html).toContain(t.artifact.pieces)
    expect(html).toContain(detail?.name)
    expect(html).toContain(detail?.effects[0]?.text)
    for (const slot of SLOTS) {
      expect(html).toContain(text.game.slots[slot])
    }
  })

  it("says so when a set is not in the bundled data", () => {
    const html = renderToStaticMarkup(<ArtifactSetWikiDetail setKey="NoSuchFakeSet" />)
    expect(html).toContain(t.notFound("NoSuchFakeSet"))
  })
})
