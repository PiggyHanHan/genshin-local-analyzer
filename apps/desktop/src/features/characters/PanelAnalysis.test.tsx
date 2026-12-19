// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import type { Account } from "@/domain/account"
import type { Artifact, Character, Weapon } from "@/domain/good"
import { computeDamage } from "@/domain/panel/damage/engine"
import { defaultBuild, draftFrom, requiredUpgrades, withBuild } from "@/domain/panel/simulate"
import { text } from "@/i18n"
import { PanelAnalysis } from "./PanelAnalysis"
import { PanelSimulator } from "./PanelSimulator"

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

function piece(
  slotKey: Artifact["slotKey"],
  mainStatKey: string,
  substats: Artifact["substats"],
): Artifact {
  return {
    setKey: "GoldenTroupe",
    slotKey,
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

const artifacts: Artifact[] = [
  piece("flower", "hp", [
    { key: "critRate_", value: 10.5 },
    { key: "critDMG_", value: 14.0 },
    { key: "atk", value: 33 },
    { key: "eleMas", value: 23 },
  ]),
  piece("plume", "atk", [
    { key: "critRate_", value: 7.0 },
    { key: "critDMG_", value: 21.0 },
    { key: "atk_", value: 5.8 },
    { key: "def", value: 19 },
  ]),
  piece("sands", "atk_", [
    { key: "critRate_", value: 3.9 },
    { key: "critDMG_", value: 7.8 },
    { key: "hp_", value: 5.2 },
    { key: "enerRech_", value: 6.5 },
  ]),
  piece("goblet", "electro_dmg_", [
    { key: "critRate_", value: 3.1 },
    { key: "critDMG_", value: 13.2 },
    { key: "atk_", value: 4.7 },
    { key: "def_", value: 7.3 },
  ]),
  piece("circlet", "critRate_", [
    { key: "critDMG_", value: 20.2 },
    { key: "atk_", value: 9.3 },
    { key: "hp", value: 209 },
    { key: "eleMas", value: 40 },
  ]),
]

const account: Account = {
  player: { uid: 515918228 },
  characters: [character],
  weapons: [weapon],
  artifacts,
  materials: new Map(),
  characterInfo: new Map(),
}

describe("PanelAnalysis", () => {
  it("renders the total, grade, rule title and per-piece scores", () => {
    const html = renderToStaticMarkup(
      <PanelAnalysis
        account={account}
        character={character}
        weapon={weapon}
        artifacts={artifacts}
      />,
    )
    expect(html).toContain(text.panel.header.uid(515918228))
    expect(html).toContain(text.panel.header.level(90))
    expect(html).toContain(text.panel.header.cons(6))
    expect(html).toContain("10 / 11 / 11")
    expect(html).toContain("191.4")
    expect(html).toContain(text.panel.affixes.title)
    expect(html).toContain(text.panel.pieces.title)
    expect(html).toContain(text.panel.sim.start)
    expect(html).toContain("44.7")
  })

  it("explains an empty artifact list instead of scoring", () => {
    const html = renderToStaticMarkup(
      <PanelAnalysis account={account} character={character} weapon={weapon} artifacts={[]} />,
    )
    expect(html).toContain(text.panel.score.noArtifacts)
    expect(html).not.toContain(text.panel.score.total)
  })

  it("renders the damage card with the rule's entries", () => {
    const html = renderToStaticMarkup(
      <PanelAnalysis
        account={account}
        character={character}
        weapon={weapon}
        artifacts={artifacts}
      />,
    )
    expect(html).toContain(text.panel.damage.title)
    expect(html).toContain(text.panel.damage.expected)
    expect(html).toContain(text.panel.damage.buffs)
    const damage = computeDamage({ character, weapon, artifacts })
    const title = damage.entries[0]?.title
    if (title) expect(html).toContain(title)
    expect(damage.errors).toEqual([])
  })

  it("puts the damage card in the analysis left column, below the affix summary", () => {
    const html = renderToStaticMarkup(
      <PanelAnalysis
        account={account}
        character={character}
        weapon={weapon}
        artifacts={artifacts}
      />,
    )
    const affixes = html.indexOf(text.panel.affixes.title)
    const damage = html.indexOf(text.panel.damage.title)
    const pieces = html.indexOf(text.panel.pieces.title)
    expect(affixes).toBeGreaterThanOrEqual(0)
    expect(damage).toBeGreaterThan(affixes)
    expect(pieces).toBeGreaterThan(damage)
  })

  it("warns when the equipped pieces only have rounded substats", () => {
    const rounded = artifacts.map(piece => ({
      ...piece,
      substatPrecision: "rounded" as const,
    }))
    const html = renderToStaticMarkup(
      <PanelAnalysis account={account} character={character} weapon={weapon} artifacts={rounded} />,
    )
    expect(html).toContain(text.panel.score.roundedSubstats)
  })

  it("renders the custom panel editor with the draft's data", () => {
    const draft = draftFrom(character, weapon, artifacts)
    const html = renderToStaticMarkup(
      <PanelSimulator account={account} character={character} draft={draft} onChange={() => {}} />,
    )
    expect(html).toContain(text.panel.sim.title)
    expect(html).toContain(text.panel.sim.constellation)
    expect(html).toContain(text.panel.sim.weapon)
    expect(html).toContain(text.panel.sim.addSubstat)
    expect(html).toContain(text.game.slots.flower)
    expect(html).not.toContain(text.panel.sim.customTitle)
  })

  it("shows the custom build summary for a piece made from scratch", () => {
    const base = defaultBuild("sands")
    const build = {
      ...base,
      upgrades: Array.from({ length: requiredUpgrades(4) }, (_, index) => ({
        key: base.initial[index % base.initial.length]?.key ?? "",
        tier: 4,
      })),
    }
    const draft = withBuild(draftFrom(character, weapon, artifacts), "sands", build)
    const html = renderToStaticMarkup(
      <PanelSimulator account={account} character={character} draft={draft} onChange={() => {}} />,
    )
    expect(html).toContain(text.panel.sim.customTitle)
    expect(html).toContain(text.panel.sim.editCustom)
    expect(html).toContain(text.panel.sim.upgradeProgress(5, 5))
  })
})
