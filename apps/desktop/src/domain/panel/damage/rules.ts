// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// Access to the generated miao-plugin damage rules and the shape its rule functions expect.
// The generated module imports every character rule; this file turns the raw rule objects into
// miao-plugin's buff lists: static panel buffs, conditional damage buffs and reaction buffs.

import type { Artifact, Weapon } from "@/domain/good"
import { WEAPON_NAMES } from "@/domain/panel/weights"
import {
  ARTIFACT_RULES as RAW_ARTIFACT_RULES,
  CHARACTER_RULES as RAW_CHARACTER_RULES,
  TEAM_RULES as RAW_TEAM_RULES,
  WEAPON_RULE_FACTORIES as RAW_WEAPON_RULE_FACTORIES,
} from "@/generated/combat"
import combatJson from "@/generated/combat-data.json"
import type {
  ArtifactRuleMap,
  ArtifactRuleSet,
  BuffEntry,
  CharacterRuleModule,
  CombatCharacterData,
  CombatData,
  DamageBuff,
  WeaponRuleFactory,
} from "./types"

const combat = combatJson as unknown as CombatData
const CHARACTER_RULES = RAW_CHARACTER_RULES as unknown as Record<string, CharacterRuleModule>
const TEAM_RULES = RAW_TEAM_RULES as unknown as Record<string, CharacterRuleModule>
const WEAPON_RULE_FACTORIES = RAW_WEAPON_RULE_FACTORIES as unknown as Record<
  string,
  WeaponRuleFactory
>
const ARTIFACT_RULES = RAW_ARTIFACT_RULES as unknown as ArtifactRuleMap

const REACTION_TITLES: Record<string, string> = {
  vaporize: "蒸发",
  melt: "融化",
  swirl: "扩散",
}
const CATALYZE_TITLES: Record<string, string> = {
  aggravate: "超激化",
  spread: "蔓激化",
}

export function combatCharacter(characterKey: string): CombatCharacterData | undefined {
  return Object.hasOwn(combat.characters, characterKey)
    ? combat.characters[characterKey]
    : undefined
}

export function characterRule(characterKey: string, team = false): CharacterRuleModule | undefined {
  const character = combatCharacter(characterKey)
  if (!character) return undefined
  const rules = team ? TEAM_RULES : CHARACTER_RULES
  return Object.hasOwn(rules, character.ruleKey) ? rules[character.ruleKey] : undefined
}

export function teamAvailable(characterKey: string): boolean {
  const character = combatCharacter(characterKey)
  return character !== undefined && Object.hasOwn(TEAM_RULES, character.ruleKey)
}

export function weaponName(weapon: Pick<Weapon, "key"> | undefined): string {
  if (!weapon) return ""
  if (Object.hasOwn(combat.weapons, weapon.key)) return combat.weapons[weapon.key] ?? ""
  return Object.hasOwn(WEAPON_NAMES, weapon.key) ? (WEAPON_NAMES[weapon.key] ?? "") : ""
}

export function artifactSetName(setKey: string): string {
  return Object.hasOwn(combat.artifactSets, setKey) ? (combat.artifactSets[setKey] ?? "") : ""
}

export function hasArtifactRule(setName: string): boolean {
  return setName !== "" && Object.hasOwn(ARTIFACT_RULES, setName)
}

/** miao-plugin's weapon skill arrays have six entries; refinements use the first five. */
function step(start: number, increment = 0) {
  const size = increment || start / 4
  const values: number[] = []
  for (let index = 0; index <= 5; index++) values.push(start + size * index)
  return values
}

function staticStep(key: string, start: number, increment?: number): DamageBuff {
  return {
    title: `${key}提高[key]`,
    isStatic: true,
    refine: { [key]: step(start, increment) },
  }
}

let weaponRuleCache: Record<string, BuffEntry | readonly DamageBuff[]> | undefined

function weaponRules(): Record<string, BuffEntry | readonly DamageBuff[]> {
  if (!weaponRuleCache) {
    const merged: Record<string, BuffEntry | readonly DamageBuff[]> = {}
    for (const factory of Object.values(WEAPON_RULE_FACTORIES)) {
      Object.assign(merged, factory(step, staticStep))
    }
    weaponRuleCache = merged
  }
  return weaponRuleCache
}

function asBuffs(entry: BuffEntry | readonly DamageBuff[] | undefined): DamageBuff[] {
  if (!entry) return []
  if (Array.isArray(entry)) return entry.filter((buff): buff is DamageBuff => Boolean(buff))
  if (typeof entry === "object") return [entry as DamageBuff]
  return []
}

/** The static and conditional buffs a weapon's rule gives, with refinement values resolved. */
function weaponBuffs(weapon: Pick<Weapon, "key" | "refinement"> | undefined) {
  const name = weaponName(weapon)
  const staticBuffs: DamageBuff[] = []
  const conditionalBuffs: DamageBuff[] = []
  if (!name) return { staticBuffs, conditionalBuffs }
  const rules = weaponRules()
  const raw = Object.hasOwn(rules, name) ? asBuffs(rules[name]) : []
  for (const rule of raw) {
    if (rule.isStatic) {
      staticBuffs.push({
        ...rule,
        refine: rule.refine ? { ...rule.refine } : undefined,
        data: rule.data ? { ...rule.data } : undefined,
      })
      continue
    }
    const buff: DamageBuff = {
      ...rule,
      data: rule.data ? { ...rule.data } : {},
      refine: rule.refine ? { ...rule.refine } : undefined,
    }
    const title = buff.title
    const hasColon = typeof title === "string" && title.includes("：")
    if (typeof title === "string" && !hasColon) buff.title = `${name}：${title}`
    if (buff.refine) {
      for (const [key, values] of Object.entries(buff.refine)) {
        buff.data ??= {}
        buff.data[key] = ({ refine }) =>
          (typeof values === "number" ? values : (values[refine] ?? 0)) * (buff.buffCount ?? 1)
      }
    }
    conditionalBuffs.push(buff)
  }
  return { staticBuffs, conditionalBuffs }
}

/** The static buffs a weapon's passive gives the panel, with refinement values still arrays. */
export function weaponStaticBuffs(weapon: Pick<Weapon, "key" | "refinement"> | undefined) {
  return weaponBuffs(weapon).staticBuffs
}

/** The static buffs a character's own rule gives the panel. */
export function characterStaticBuffs(characterKey: string): DamageBuff[] {
  const rule = characterRule(characterKey)
  if (!rule?.buffs) return []
  return rule.buffs.flatMap(entry => {
    if (!entry || typeof entry !== "object" || !entry.isStatic) return []
    return [{ ...entry, data: entry.data ? { ...entry.data } : undefined }]
  })
}

/** The set counts miao-plugin's buff loader works with: 2 for two or three pieces, 4 for four. */
export function setCounts(artifacts: readonly Artifact[]): Map<string, 2 | 4> {
  const counts = new Map<string, number>()
  for (const artifact of artifacts) {
    counts.set(artifact.setKey, (counts.get(artifact.setKey) ?? 0) + 1)
  }
  const sets = new Map<string, 2 | 4>()
  for (const [key, count] of counts) if (count >= 2) sets.set(key, count >= 4 ? 4 : 2)
  return sets
}

function artifactSetBuffs(setName: string, count: number): DamageBuff[] {
  const set: ArtifactRuleSet | undefined = Object.hasOwn(ARTIFACT_RULES, setName)
    ? ARTIFACT_RULES[setName]
    : undefined
  if (!set) return []
  const value = set[count]
  if (!value || typeof value === "string") return []
  if (Array.isArray(value)) return value.filter((buff): buff is DamageBuff => Boolean(buff))
  return [value as DamageBuff]
}

type ArtifactBuff = { name: string; count: 2 | 4; buff: DamageBuff }

function artifactBuffs(artifacts: readonly Artifact[]) {
  const staticBuffs: ArtifactBuff[] = []
  const conditionalBuffs: ArtifactBuff[] = []
  for (const [setKey, count] of setCounts(artifacts)) {
    const name = artifactSetName(setKey)
    if (!name) continue
    const counts: (2 | 4)[] = count === 4 ? [2, 4] : [2]
    for (const number of counts) {
      for (const rule of artifactSetBuffs(name, number)) {
        if (rule.isStatic) {
          staticBuffs.push({ name, count: number, buff: rule })
          continue
        }
        const buff: DamageBuff = {
          ...rule,
          data: rule.data ? { ...rule.data } : undefined,
        }
        if (typeof buff.title === "string") buff.title = `${name}${number}：${buff.title}`
        conditionalBuffs.push({ name, count: number, buff })
      }
    }
  }
  return { staticBuffs, conditionalBuffs }
}

/** Static artifact buffs (two- and four-piece) for the panel. */
export function artifactStaticBuffs(artifacts: readonly Artifact[]) {
  return artifactBuffs(artifacts).staticBuffs
}

function reactionBuff(reaction: string): DamageBuff {
  const title = REACTION_TITLES[reaction]
  if (title) {
    return {
      title: `元素精通：${title}伤害提高[_${reaction}]%`,
      mastery: reaction,
      sort: 9,
    }
  }
  const catalyze = CATALYZE_TITLES[reaction]
  if (catalyze) {
    return {
      title: `元素精通：${catalyze}伤害提高[_${reaction}]%，造成的伤害值提升[_${reaction}num]`,
      mastery: reaction,
      sort: 9,
    }
  }
  throw new Error(`unsupported reaction buff ${reaction}`)
}

function normalizeBuff(entry: BuffEntry): DamageBuff | undefined {
  if (!entry) return undefined
  if (typeof entry === "string") return reactionBuff(entry)
  return {
    ...entry,
    data: entry.data ? { ...entry.data } : undefined,
  }
}

/**
 * The rule's conditional buffs plus the weapon's and the artifact sets', sorted the way
 * miao-plugin sorts them. Static buffs are left out here; the panel already has them.
 */
export function damageBuffs(
  characterKey: string,
  team: boolean,
  weapon: Pick<Weapon, "key" | "refinement"> | undefined,
  artifacts: readonly Artifact[],
): DamageBuff[] {
  const rule = characterRule(characterKey, team)
  const entries: BuffEntry[] = [
    ...(rule?.buffs ?? []),
    ...weaponBuffs(weapon).conditionalBuffs,
    ...artifactBuffs(artifacts).conditionalBuffs.map(entry => entry.buff),
  ]
  const buffs: DamageBuff[] = []
  for (const entry of entries) {
    const buff = normalizeBuff(entry)
    if (!buff) continue
    if (buff.sort === undefined) buff.sort = 1
    buffs.push(buff)
  }
  return buffs.sort((left, right) => (left.sort ?? 1) - (right.sort ?? 1))
}
