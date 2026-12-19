// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// The damage calculation entry point: select a character's rule, assemble its talents, weapon,
// panel and artifacts, apply the buffs, and evaluate each of the rule's damage entries the way
// miao-plugin's ProfileDmg does. The result is a list the UI shows, or a reason it cannot.

import { talentLevels } from "@/domain/builds"
import type { Artifact, Character, Weapon } from "@/domain/good"
import { characterData, weaponData } from "@/domain/names"
import { calcAttr, createAttr, getDs } from "./attr"
import { getDmgFn } from "./calc"
import { WEAPON_TYPE_NAMES } from "./elements"
import { characterPanel } from "./panel"
import {
  characterRule,
  combatCharacter,
  damageBuffs,
  setCounts,
  teamAvailable,
  weaponName,
} from "./rules"
import type {
  CharacterPanel,
  DamageEntry,
  DamageError,
  DamageResult,
  DetailEntry,
  RuleContext,
  RuleDetail,
  RuleMeta,
  RuleWeapon,
  TalentData,
  TalentTables,
} from "./types"

export const DEFAULT_ENEMY_LEVEL = 103
export const DEFAULT_ENEMY_RESISTANCE = 10

export type DamageInput = {
  character: Character
  weapon?: Weapon
  artifacts: readonly Artifact[]
  /** The panel the UI already computed, if any. */
  panel?: CharacterPanel
  enemyLevel?: number
  enemyResistance?: number
  /** Use miao-plugin's team preset rule when the character has one. */
  team?: boolean
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(Math.max(value, minimum), maximum)
}

function finite(value: number, fallback: number) {
  return Number.isFinite(value) ? value : fallback
}

function selectTalents(
  data: TalentData,
  levels: { a: number; e: number; q: number },
): TalentTables {
  const tables: TalentTables = { a: {}, e: {}, q: {} }
  for (const kind of ["a", "e", "q"] as const) {
    const rows = data[kind]
    if (!rows) continue
    for (const [name, values] of Object.entries(rows)) {
      if (!Array.isArray(values) || values.length === 0) continue
      const level = Math.min(Math.max(levels[kind], 1), values.length)
      tables[kind][name] = values[level - 1]
    }
  }
  return tables
}

function ruleWeapon(weapon: Weapon | undefined): RuleWeapon {
  return {
    name: weaponName(weapon),
    affix: weapon?.refinement ?? 1,
    level: weapon?.level ?? 0,
  }
}

function mergeParams(...sources: (Record<string, unknown> | undefined)[]) {
  const result: Record<string, unknown> = {}
  for (const source of sources) {
    if (!source) continue
    for (const [key, value] of Object.entries(source)) {
      const previous = result[key]
      if (
        typeof value === "object" &&
        value !== null &&
        !Array.isArray(value) &&
        typeof previous === "object" &&
        previous !== null &&
        !Array.isArray(previous)
      ) {
        result[key] = mergeParams(
          previous as Record<string, unknown>,
          value as Record<string, unknown>,
        )
      } else {
        result[key] = value
      }
    }
  }
  return result
}

function titleOf(detail: RuleDetail | undefined) {
  if (!detail) return undefined
  return typeof detail.title === "string" ? detail.title : undefined
}

function output(value: unknown): number | string | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string") return value
  return undefined
}

function unavailable(teamAvailableForCharacter: boolean): DamageResult {
  return {
    available: false,
    teamAvailable: teamAvailableForCharacter,
    usedTeamRule: false,
    entries: [],
    defaultIndex: 0,
    errors: [],
  }
}

export function computeDamage(input: DamageInput): DamageResult {
  const { character, weapon, artifacts } = input
  const teamAvailableForCharacter = teamAvailable(character.key)
  const useTeam = Boolean(input.team) && teamAvailableForCharacter
  const rule = characterRule(character.key, useTeam)
  const data = combatCharacter(character.key)
  if (!rule || !data) return unavailable(teamAvailableForCharacter)

  const info = characterData(character.key)
  const weaponType = info.weapon ?? (weapon ? weaponData(weapon.key).type : undefined)
  const weaponTypeName = weaponType ? WEAPON_TYPE_NAMES[weaponType] : ""
  const panel = input.panel ?? characterPanel(character, weapon, artifacts)
  if (!panel) return unavailable(teamAvailableForCharacter)

  const meta: RuleMeta = {
    characterName: data.name,
    level: character.level,
    cons: character.constellation,
    exCons: 0,
    talent: selectTalents(data.talentData, {
      a: talentLevels(character).auto.total,
      e: talentLevels(character).skill.total,
      q: talentLevels(character).burst.total,
    }),
    trees: {},
    weapon: ruleWeapon(weapon),
  }
  const enemyLevel = Math.round(
    clamp(finite(input.enemyLevel ?? DEFAULT_ENEMY_LEVEL, DEFAULT_ENEMY_LEVEL), 1, 200),
  )
  const enemyResistance = clamp(
    finite(input.enemyResistance ?? DEFAULT_ENEMY_RESISTANCE, DEFAULT_ENEMY_RESISTANCE),
    -100,
    100,
  )

  const entries: DamageEntry[] = []
  const errors: DamageError[] = []
  try {
    const baseAttr = createAttr(panel.attr, meta.weapon, {
      element: info.element,
      weaponTypeName,
    })
    // miao-plugin starts at 10% resistance. The rules add their resistance reductions to kx, and
    // swirl reads fykx, so the chosen base resistance belongs in both starting values.
    baseAttr.kx = 10 - enemyResistance
    baseAttr.fykx = 10 - enemyResistance

    const artis = { sets: Object.fromEntries(setCounts(artifacts)) }
    const buffs = damageBuffs(character.key, useTeam, weapon, artifacts)
    const defParams =
      typeof rule.defParams === "function" ? (rule.defParams(meta) ?? {}) : (rule.defParams ?? {})
    const defDmgIdx = typeof rule.defDmgIdx === "function" ? rule.defDmgIdx(meta) : rule.defDmgIdx
    const defDmgKey = typeof rule.defDmgKey === "function" ? rule.defDmgKey(meta) : rule.defDmgKey
    const profile = {
      id: data.id,
      name: data.name,
      elem: info.element,
      level: character.level,
      cons: character.constellation,
      weapon: meta.weapon,
      artis,
      attr: baseAttr,
      talent: meta.talent,
    }

    const details = rule.details ?? []
    for (const [detailIndex, rawDetail] of details.entries()) {
      try {
        let detail: RuleDetail | undefined
        const resolved: DetailEntry = rawDetail
        if (typeof resolved === "function") {
          const pre = calcAttr({ base: baseAttr, buffs, meta, artis })
          const ds: RuleContext = {
            ...getDs(pre.attr, meta, {}),
            attr: pre.attr,
            artis,
            profile,
          }
          detail = resolved(ds)
        } else {
          detail = resolved
        }
        if (!detail || detail.isStatic) continue
        if (detail.cons !== undefined && meta.cons < detail.cons) continue
        if (!detail.dmg) continue

        const detailParams =
          typeof detail.params === "function" ? (detail.params(meta) ?? {}) : (detail.params ?? {})
        const params = mergeParams(defParams, detailParams)
        const { attr, msg } = calcAttr({
          base: baseAttr,
          buffs,
          meta,
          params,
          talent: detail.talent ?? "",
          artis,
        })
        const ds: RuleContext = {
          ...getDs(attr, meta, params),
          artis,
        }
        if (detail.check && !detail.check(ds)) continue

        const dmg = getDmgFn({ ds, attr, level: character.level, enemyLv: enemyLevel })
        const result = detail.dmg(ds, dmg)
        const title = typeof detail.title === "function" ? detail.title(ds) : (detail.title ?? "")
        entries.push({
          index: entries.length,
          detailIndex,
          title,
          avg: output(result?.avg),
          crit: output(result?.dmg),
          buffs: msg,
          ...(detail.dmgKey === undefined ? {} : { dmgKey: detail.dmgKey }),
        })
      } catch (error) {
        errors.push({
          detailIndex,
          title: titleOf(typeof rawDetail === "function" ? undefined : rawDetail),
          message: error instanceof Error ? error.message : String(error),
        })
      }
    }

    let defaultIndex = 0
    if (defDmgKey) {
      const found = entries.findIndex(entry => entry.dmgKey === defDmgKey)
      if (found >= 0) defaultIndex = found
    } else if (defDmgIdx !== undefined && defDmgIdx >= 0) {
      const found = entries.findIndex(entry => entry.detailIndex === defDmgIdx)
      if (found >= 0) defaultIndex = found
    }

    return {
      available: true,
      teamAvailable: teamAvailableForCharacter,
      usedTeamRule: useTeam,
      entries,
      defaultIndex,
      errors,
      ruleKey: data.ruleKey,
    }
  } catch (error) {
    return {
      available: true,
      teamAvailable: teamAvailableForCharacter,
      usedTeamRule: useTeam,
      entries: [],
      defaultIndex: 0,
      errors: [
        {
          detailIndex: -1,
          message: error instanceof Error ? error.message : String(error),
        },
      ],
      ruleKey: data.ruleKey,
    }
  }
}
