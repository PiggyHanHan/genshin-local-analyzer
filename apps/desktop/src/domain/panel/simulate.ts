// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * Drafts for the panel analysis tab's simulation mode: a copy of a
 * character's constellation, weapon and pieces that the page may edit and
 * score again without touching the snapshot. Scoring itself stays in
 * `score.ts`; these helpers only keep the draft and its edits pure.
 */

import {
  type Artifact,
  type Character,
  SLOTS,
  type SlotKey,
  type Substat,
  type Weapon,
} from "@/domain/good"

/** The substats an artifact can roll, in GOOD's keys. */
export const SUBSTAT_KEYS: readonly string[] = [
  "hp",
  "atk",
  "def",
  "hp_",
  "atk_",
  "def_",
  "eleMas",
  "enerRech_",
  "critRate_",
  "critDMG_",
]

/**
 * A 5-star substat's four roll tiers, the values the game's own tables hold
 * (values rounded for display: crit 2.7/3.1/3.5/3.9, HP% 4.1/4.7/5.3/5.8).
 * The game picks one of the four for the initial roll and for every upgrade.
 */
export const SUBSTAT_TIERS: Record<string, readonly [number, number, number, number]> = {
  hp: [209.13, 239.0, 268.88, 298.75],
  atk: [13.62, 15.56, 17.51, 19.45],
  def: [16.2, 18.52, 20.83, 23.15],
  hp_: [4.08, 4.66, 5.25, 5.83],
  atk_: [4.08, 4.66, 5.25, 5.83],
  def_: [5.1, 5.83, 6.56, 7.29],
  eleMas: [16.32, 18.65, 20.98, 23.31],
  enerRech_: [4.53, 5.18, 5.83, 6.48],
  critRate_: [2.72, 3.11, 3.5, 3.89],
  critDMG_: [5.44, 6.22, 6.99, 7.77],
}

/** A 5-star artifact has at most four substats. */
export const MAX_SUBSTATS = 4

/** Main stat keys each slot can roll, in GOOD's keys. */
export const MAIN_STAT_KEYS: Record<SlotKey, readonly string[]> = {
  flower: ["hp"],
  plume: ["atk"],
  sands: ["hp_", "atk_", "def_", "eleMas", "enerRech_"],
  goblet: [
    "hp_",
    "atk_",
    "def_",
    "eleMas",
    "pyro_dmg_",
    "hydro_dmg_",
    "anemo_dmg_",
    "electro_dmg_",
    "dendro_dmg_",
    "cryo_dmg_",
    "geo_dmg_",
    "physical_dmg_",
  ],
  circlet: ["hp_", "atk_", "def_", "eleMas", "critRate_", "critDMG_", "heal_"],
}

/** Sensible defaults when a piece is made from scratch. */
const DEFAULT_MAIN: Record<SlotKey, string> = {
  flower: "hp",
  plume: "atk",
  sands: "atk_",
  goblet: "atk_",
  circlet: "critRate_",
}

/** Tolerated difference between a stored value and a sum of tier rolls. */
const ROLL_TOLERANCE: Record<string, number> = { _: 0.06 }
function toleranceFor(key: string): number {
  return key.endsWith("_") ? (ROLL_TOLERANCE._ ?? 0.06) : 0.6
}

export type PanelDraft = {
  constellation: number
  /** The simulated weapon; none for an unequipped character. */
  weapon: Weapon | undefined
  /** One piece or none per slot. */
  artifacts: Partial<Record<SlotKey, Artifact>>
  /** The roll history of pieces made with the custom builder, by slot. */
  builds: Partial<Record<SlotKey, CustomBuild>>
}

/** The four roll tiers: 70%, 80%, 90% and 100% of a substat's biggest roll. */
export const TIER_FACTORS = [0.7, 0.8, 0.9, 1] as const

/** The value one roll of a substat adds at a tier (1 low to 4 high). */
export function tierValue(key: string, tier: number): number {
  const tiers = SUBSTAT_TIERS[key]
  return tiers ? (tiers[clampTier(tier) - 1] ?? 0) : 0
}

/** One substat roll: which substat and which tier. */
export type Roll = { key: string; tier: number }

/** The most rolls a single substat can hold on a 5-star piece (1 + 5 upgrades). */
const MAX_ROLLS_PER_SUBSTAT = 6

/**
 * Breaks a stored substat value into the tier rolls that add up to it. Game
 * values are rounded for display, so the closest sum within a small tolerance
 * is used; a value made of whole rolls comes back exactly. Returns [] for 0.
 */
export function splitRolls(key: string, value: number): Roll[] {
  const tiers = SUBSTAT_TIERS[key]
  if (!tiers || !(value > 0)) return []
  const tolerance = toleranceFor(key)
  let best = { rolls: [] as Roll[], error: Number.POSITIVE_INFINITY, count: 0 }
  let fallback = { rolls: [] as Roll[], error: Number.POSITIVE_INFINITY, count: 0 }
  for (let a = 0; a <= MAX_ROLLS_PER_SUBSTAT; a++) {
    for (let b = 0; a + b <= MAX_ROLLS_PER_SUBSTAT; b++) {
      for (let c = 0; a + b + c <= MAX_ROLLS_PER_SUBSTAT; c++) {
        for (let d = 0; a + b + c + d <= MAX_ROLLS_PER_SUBSTAT; d++) {
          const count = a + b + c + d
          if (count === 0) continue
          const sum = a * tiers[0] + b * tiers[1] + c * tiers[2] + d * tiers[3]
          const error = Math.abs(sum - value)
          const closer =
            error < fallback.error || (error === fallback.error && count < fallback.count)
          if (closer) {
            fallback = { rolls: [], error, count }
            for (let i = 0; i < a; i++) fallback.rolls.push({ key, tier: 1 })
            for (let i = 0; i < b; i++) fallback.rolls.push({ key, tier: 2 })
            for (let i = 0; i < c; i++) fallback.rolls.push({ key, tier: 3 })
            for (let i = 0; i < d; i++) fallback.rolls.push({ key, tier: 4 })
          }
          if (error > tolerance) continue
          if (error < best.error || (error === best.error && count < best.count)) {
            best = { rolls: [], error, count }
            for (let i = 0; i < a; i++) best.rolls.push({ key, tier: 1 })
            for (let i = 0; i < b; i++) best.rolls.push({ key, tier: 2 })
            for (let i = 0; i < c; i++) best.rolls.push({ key, tier: 3 })
            for (let i = 0; i < d; i++) best.rolls.push({ key, tier: 4 })
          }
        }
      }
    }
  }
  return best.rolls.length > 0 ? best.rolls : fallback.rolls
}

/**
 * A 5-star artifact described by its rolls. A piece starts with three or four
 * substats (one roll each) and is upgraded five times at +4 to +20: with three
 * initial substats the +4 upgrade adds a fourth substat, leaving four upgrades
 * on the substats; with four initial substats all five upgrades go on them.
 */
export type CustomBuild = {
  setKey: string
  mainStatKey: string
  /** Three or four initial substats, one roll each. */
  initial: Roll[]
  /** The fourth substat added at +4 when `initial` has three rolls. */
  fourth?: Roll
  /** Upgrade rolls on the substats: 4 with three initial, 5 with four. */
  upgrades: Roll[]
}

/** How many upgrade rolls a build needs before it is a finished +20 piece. */
export function requiredUpgrades(initialCount: number): number {
  return initialCount === 3 ? 4 : 5
}

export function clampTier(tier: number): number {
  return Math.min(4, Math.max(1, Math.round(tier)))
}

const DEFAULT_SUBSTAT_PRIORITY = [
  "critRate_",
  "critDMG_",
  "atk_",
  "eleMas",
  "enerRech_",
  "hp_",
  "def_",
  "atk",
  "hp",
  "def",
]

function unusedSubstat(main: string, used: ReadonlySet<string>): string {
  return SUBSTAT_KEYS.find(key => key !== main && !used.has(key)) ?? ""
}

/** The starting custom build: four common substats, no upgrades chosen yet. */
export function defaultBuild(slot: SlotKey): CustomBuild {
  const mainStatKey = DEFAULT_MAIN[slot]
  const initial = SUBSTAT_KEYS.filter(key => key !== mainStatKey)
    .sort((a, b) => DEFAULT_SUBSTAT_PRIORITY.indexOf(a) - DEFAULT_SUBSTAT_PRIORITY.indexOf(b))
    .slice(0, 4)
    .map(key => ({ key, tier: 4 }))
  return { setKey: "GoldenTroupe", mainStatKey, initial, upgrades: [] }
}

/**
 * Repairs a build so its keys are distinct, avoid the main stat, and the
 * upgrades only raise the substats the build ends up with. Upgrades are kept
 * as given (zero up to the required number), so a staged build can be partial.
 */
export function sanitizeBuild(slot: SlotKey, build: CustomBuild): CustomBuild {
  const mainStatKey = MAIN_STAT_KEYS[slot].includes(build.mainStatKey)
    ? build.mainStatKey
    : DEFAULT_MAIN[slot]
  const count = build.initial.length === 3 ? 3 : 4
  const used = new Set<string>()
  const initial: Roll[] = []
  for (let index = 0; index < count; index++) {
    const given = build.initial[index]
    let key = given?.key ?? ""
    if (!SUBSTAT_KEYS.includes(key) || key === mainStatKey || used.has(key)) {
      key = unusedSubstat(mainStatKey, used)
    }
    used.add(key)
    initial.push({ key, tier: clampTier(given?.tier ?? 4) })
  }
  let fourth: Roll | undefined
  const finalKeys = new Set(used)
  if (count === 3) {
    const given = build.fourth?.key ?? ""
    const key =
      SUBSTAT_KEYS.includes(given) && !finalKeys.has(given) && given !== mainStatKey
        ? given
        : unusedSubstat(mainStatKey, finalKeys)
    fourth = { key, tier: clampTier(build.fourth?.tier ?? 4) }
    finalKeys.add(key)
  }
  const max = requiredUpgrades(count)
  const upgrades: Roll[] = build.upgrades.slice(0, max).map(given => ({
    key: finalKeys.has(given.key) ? given.key : (initial[0]?.key ?? ""),
    tier: clampTier(given.tier),
  }))
  const clean: CustomBuild = { setKey: build.setKey, mainStatKey, initial, upgrades }
  if (fourth) clean.fourth = fourth
  return clean
}

/** Whether a build has every required upgrade and can be applied. */
export function isBuildComplete(slot: SlotKey, build: CustomBuild): boolean {
  const clean = sanitizeBuild(slot, build)
  const required = requiredUpgrades(clean.initial.length)
  return clean.upgrades.length === required
}

/** Switches between three and four initial substats, keeping the rolls sensible. */
export function withInitialCount(slot: SlotKey, build: CustomBuild, count: 3 | 4): CustomBuild {
  const clean = sanitizeBuild(slot, build)
  if (clean.initial.length === count) return clean
  if (count === 4) {
    const fourth = clean.fourth ?? {
      key: unusedSubstat(clean.mainStatKey, new Set(clean.initial.map(r => r.key))),
      tier: 4,
    }
    const initial = [...clean.initial, { key: fourth.key, tier: fourth.tier }]
    return sanitizeBuild(slot, {
      setKey: clean.setKey,
      mainStatKey: clean.mainStatKey,
      initial,
      upgrades: clean.upgrades.slice(0, 5),
    })
  }
  const removed = clean.initial[3]
  const initial = clean.initial.slice(0, 3)
  const fourth = removed ? { ...removed } : clean.fourth
  return sanitizeBuild(slot, {
    setKey: clean.setKey,
    mainStatKey: clean.mainStatKey,
    initial,
    fourth,
    upgrades: clean.upgrades.slice(0, 4),
  })
}

/** The 5-star artifact a finished custom build produces, summing its rolls by substat. */
export function buildArtifact(slot: SlotKey, build: CustomBuild): Artifact {
  const clean = sanitizeBuild(slot, build)
  const rolls = [...clean.initial, ...(clean.fourth ? [clean.fourth] : []), ...clean.upgrades]
  const totals = new Map<string, number>()
  for (const roll of rolls) {
    if (roll.key === clean.mainStatKey) continue
    totals.set(roll.key, (totals.get(roll.key) ?? 0) + tierValue(roll.key, roll.tier))
  }
  return {
    setKey: clean.setKey,
    slotKey: slot,
    level: 20,
    rarity: 5,
    mainStatKey: clean.mainStatKey,
    location: "",
    lock: false,
    substats: [...totals].map(([key, value]) => ({ key, value })),
    unactivatedSubstats: [],
    totalRolls: rolls.length,
    astralMark: false,
    elixirCrafted: false,
  }
}

/** Counts the rolls the substats currently add up to. */
export function countSubstatRolls(artifact: Artifact): number {
  let total = 0
  for (const substat of artifact.substats) total += splitRolls(substat.key, substat.value).length
  return total
}

/** How many upgrades an artifact already used and how many it may have in total. */
export type RollBudget = {
  /** Three or four, inferred from the original roll count and level. */
  initialCount: number
  /** Upgrade rolls currently present (rolls beyond one initial roll per substat). */
  upgradesUsed: number
  /** Upgrade rolls allowed at the artifact's level: 4 for initial 3, 5 for initial 4 at +20. */
  maxUpgrades: number
  currentRolls: number
  maxRolls: number
  /** Whether another roll (or a new substat's first roll) may be added. */
  canAdd: boolean
}

/**
 * The roll budget of a piece, used by the in-place editor to stop adding
 * rolls past the upgrade count the game would allow (4 for initial three
 * substats, 5 for four, fewer below +20).
 */
export function artifactRollBudget(artifact: Artifact): RollBudget {
  const events = Math.min(5, Math.floor(artifact.level / 4))
  const currentRolls = countSubstatRolls(artifact)
  const originalRolls = artifact.totalRolls ?? currentRolls
  let initialCount = originalRolls - events
  if (initialCount !== 3 && initialCount !== 4) {
    initialCount = artifact.substats.length <= 3 ? 3 : originalRolls <= 8 ? 3 : 4
  }
  const substatCount = Math.max(3, artifact.substats.length)
  const maxRolls = initialCount + events
  const maxUpgrades = Math.max(0, maxRolls - substatCount)
  const upgradesUsed = Math.max(0, currentRolls - substatCount)
  return {
    initialCount,
    upgradesUsed,
    maxUpgrades,
    currentRolls,
    maxRolls,
    canAdd: currentRolls < maxRolls,
  }
}

export function cloneArtifact(artifact: Artifact): Artifact {
  return {
    ...artifact,
    substats: artifact.substats.map(substat => ({ ...substat })),
    unactivatedSubstats: artifact.unactivatedSubstats.map(substat => ({ ...substat })),
    totalRolls: artifact.totalRolls ?? countSubstatRolls(artifact),
  }
}

/** A copy of the equipped character, weapon and pieces to adjust. */
export function draftFrom(
  character: Character,
  weapon: Weapon | undefined,
  artifacts: readonly Artifact[],
): PanelDraft {
  const bySlot: Partial<Record<SlotKey, Artifact>> = {}
  for (const slot of SLOTS) {
    const piece = artifacts.find(artifact => artifact.slotKey === slot)
    if (piece) bySlot[slot] = cloneArtifact(piece)
  }
  return {
    constellation: character.constellation,
    weapon: weapon ? { ...weapon } : undefined,
    artifacts: bySlot,
    builds: {},
  }
}

/** The draft's pieces in slot order. */
export function draftArtifacts(draft: PanelDraft): Artifact[] {
  return SLOTS.flatMap(slot => {
    const piece = draft.artifacts[slot]
    return piece ? [piece] : []
  })
}

/** The character with the draft's constellation. */
export function draftCharacter(character: Character, draft: PanelDraft): Character {
  return { ...character, constellation: draft.constellation }
}

export function withConstellation(draft: PanelDraft, constellation: number): PanelDraft {
  return { ...draft, constellation: Math.min(6, Math.max(0, Math.round(constellation))) }
}

export function withWeapon(draft: PanelDraft, weapon: Weapon | undefined): PanelDraft {
  return { ...draft, weapon: weapon ? { ...weapon } : undefined }
}

export function withRefinement(draft: PanelDraft, refinement: number): PanelDraft {
  if (!draft.weapon) return draft
  const value = Math.min(5, Math.max(1, Math.round(refinement)))
  return { ...draft, weapon: { ...draft.weapon, refinement: value } }
}

export function withSlotArtifact(
  draft: PanelDraft,
  slot: SlotKey,
  artifact: Artifact | undefined,
): PanelDraft {
  const artifacts = { ...draft.artifacts }
  const builds = { ...draft.builds }
  delete builds[slot]
  if (artifact) {
    artifacts[slot] = artifact.slotKey === slot ? artifact : { ...artifact, slotKey: slot }
  } else {
    delete artifacts[slot]
  }
  return { ...draft, artifacts, builds }
}

/** Puts a finished custom-built piece in the slot, keeping its roll record. */
export function withBuild(draft: PanelDraft, slot: SlotKey, build: CustomBuild): PanelDraft {
  if (!isBuildComplete(slot, build)) return draft
  const clean = sanitizeBuild(slot, build)
  return {
    ...draft,
    artifacts: { ...draft.artifacts, [slot]: buildArtifact(slot, clean) },
    builds: { ...draft.builds, [slot]: clean },
  }
}

/** A fresh custom piece for the slot, with no substats yet. */
export function emptyArtifact(slot: SlotKey): Artifact {
  return {
    setKey: "GoldenTroupe",
    slotKey: slot,
    level: 20,
    rarity: 5,
    mainStatKey: DEFAULT_MAIN[slot],
    location: "",
    lock: false,
    substats: [],
    unactivatedSubstats: [],
    astralMark: false,
    elixirCrafted: false,
  }
}

/** Adds the first substat the piece does not use yet, up to four. */
export function addSubstat(artifact: Artifact): Artifact {
  if (artifact.substats.length >= MAX_SUBSTATS) return artifact
  const used = new Set(artifact.substats.map(substat => substat.key))
  used.add(artifact.mainStatKey)
  const key = SUBSTAT_KEYS.find(candidate => !used.has(candidate))
  if (key === undefined) return artifact
  return {
    ...artifact,
    substats: [...artifact.substats.map(substat => ({ ...substat })), { key, value: 0 }],
  }
}

export function withSubstat(artifact: Artifact, index: number, patch: Partial<Substat>): Artifact {
  if (index < 0 || index >= artifact.substats.length) return artifact
  return {
    ...artifact,
    substats: artifact.substats.map((substat, i) =>
      i === index ? { ...substat, ...patch } : { ...substat },
    ),
  }
}

/** Adds one roll of the given tier to a substat, as clicking a tier button does. */
export function addSubstatRoll(artifact: Artifact, index: number, tier: number): Artifact {
  const substat = artifact.substats[index]
  if (!substat) return artifact
  const value = Math.round((substat.value + tierValue(substat.key, tier)) * 100) / 100
  return withSubstat(artifact, index, { value })
}

/** Takes one roll of the given tier back off a substat, never below zero. */
export function removeSubstatRoll(artifact: Artifact, index: number, tier: number): Artifact {
  const substat = artifact.substats[index]
  if (!substat) return artifact
  const value = Math.max(0, Math.round((substat.value - tierValue(substat.key, tier)) * 100) / 100)
  return withSubstat(artifact, index, {
    value: value < toleranceFor(substat.key) ? 0 : value,
  })
}

/** Changes a substat's key, keeping its rolls at the same tiers on the new stat. */
export function withSubstatKey(artifact: Artifact, index: number, key: string): Artifact {
  const substat = artifact.substats[index]
  if (!substat || substat.key === key) return artifact
  const rolls = splitRolls(substat.key, substat.value)
  const value =
    rolls.length > 0
      ? Math.round(rolls.reduce((sum, roll) => sum + tierValue(key, roll.tier), 0) * 100) / 100
      : 0
  return withSubstat(artifact, index, { key, value })
}

export function removeSubstat(artifact: Artifact, index: number): Artifact {
  return { ...artifact, substats: artifact.substats.filter((_, i) => i !== index) }
}

/** Changes the main stat, dropping a substat that would duplicate it. */
export function withMainStat(artifact: Artifact, key: string): Artifact {
  if (!MAIN_STAT_KEYS[artifact.slotKey].includes(key)) return artifact
  return {
    ...artifact,
    mainStatKey: key,
    substats: artifact.substats
      .filter(substat => substat.key !== key)
      .map(substat => ({ ...substat })),
  }
}

export function withSet(artifact: Artifact, setKey: string): Artifact {
  return { ...artifact, setKey }
}

export function withLevel(artifact: Artifact, level: number): Artifact {
  return { ...artifact, level: Math.min(20, Math.max(0, Math.round(level))) }
}

/** Whether two weapons agree on everything the simulation shows. */
export function sameWeapon(a: Weapon, b: Weapon): boolean {
  return (
    a.key === b.key &&
    a.level === b.level &&
    a.ascension === b.ascension &&
    a.refinement === b.refinement
  )
}

/** Whether two pieces agree on every stat. */
export function sameArtifact(a: Artifact, b: Artifact): boolean {
  return (
    a.setKey === b.setKey &&
    a.slotKey === b.slotKey &&
    a.level === b.level &&
    a.rarity === b.rarity &&
    a.mainStatKey === b.mainStatKey &&
    a.substats.length === b.substats.length &&
    a.substats.every(
      (substat, i) => substat.key === b.substats[i]?.key && substat.value === b.substats[i]?.value,
    )
  )
}
