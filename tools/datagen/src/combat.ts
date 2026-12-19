// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// Damage rules and talent tables from miao-plugin, pinned in sources.json. The rule files are
// copied unchanged except for their imports, which point at our small compatibility module, and
// are written under the generated directory as .js modules for the desktop app to import.

import { mkdir, rm, writeFile } from "node:fs/promises"
import { dirname, join } from "node:path"
import { CHARACTER_KEYS, WEAPON_NAMES } from "../../../apps/desktop/src/domain/panel/weights.ts"
import { download, repoTree } from "./download.ts"

export type CombatSource = { repo: string; commit: string }

export type CombatTables = {
  characters: Record<string, { name: string; element?: string }>
  weapons: Record<string, { name: string }>
  artifactSets: Record<string, { name: string }>
}

export type CombatTalentData = Record<string, Record<string, unknown>>
export type CombatCharacter = {
  /** miao-plugin's directory key: usually its name, or `<name>/<element>` for a Traveler. */
  ruleKey: string
  /** The name the rules compare with `characterName`. */
  name: string
  id?: number
  talentData: CombatTalentData
}

export type CombatData = {
  sources: { miaoPlugin: string }
  characters: Record<string, CombatCharacter>
  weapons: Record<string, string>
  artifactSets: Record<string, string>
}

export type CombatBuild = {
  data: CombatData
  /** Files under the generated combat directory, keyed by their relative path. */
  ruleFiles: Map<string, string>
  /** The generated module that imports every rule, at the combat directory's index.ts. */
  index: string
}

type CharacterRule = { path: string; key: string; auto: boolean }
type WeaponRule = { path: string; type: string }

type RawCharacterData = { id?: unknown; name?: unknown; talentData?: unknown }

const CHARACTER_RULE = /^resources\/meta-gs\/character\/(.+)\/(calc|calc_auto)\.js$/
const CHARACTER_DATA = /^resources\/meta-gs\/character\/(.+)\/data\.json$/
const WEAPON_RULE = /^resources\/meta-gs\/weapon\/([^/]+)\/calc\.js$/
const ARTIFACT_RULE = "resources/meta-gs/artifact/calc.js"
const ENGINE_RULES = [{ source: "models/dmg/DmgCalcMeta.js", file: "engine/meta.js" }]

function ruleHeader(source: string, commit: string) {
  return [
    "// SPDX-License-Identifier: MIT",
    "// Copyright (c) 2023 Yoimiya (miao-plugin)",
    `// From miao-plugin ${source} at ${commit}. Do not edit by hand.`,
  ].join("\n")
}

/** miao-plugin rules are plain modules; only Format and lodash come from outside. */
function rewriteRule(text: string, source: string, commit: string) {
  let out = text
    .replace(
      /import\s*\{\s*Format\s*\}\s*from\s*['"]#miao['"]/g,
      'import { Format } from "@/domain/panel/damage/compat"',
    )
    .replace(
      /import\s+lodash\s+from\s*['"]lodash['"]/g,
      'import { lodash } from "@/domain/panel/damage/compat"',
    )
  if (/from\s*['"]#miao['"]/.test(out)) {
    throw new Error(`unsupported #miao import in ${source}`)
  }
  if (/from\s*['"]lodash['"]/.test(out)) {
    throw new Error(`unsupported lodash import in ${source}`)
  }
  out = `${ruleHeader(source, commit)}\n${out}`
  return out
}

function asNumber(value: unknown): number | undefined {
  const number = typeof value === "string" ? Number(value) : value
  return typeof number === "number" && Number.isFinite(number) ? number : undefined
}

function talentDataOf(raw: RawCharacterData): CombatTalentData {
  const value = raw.talentData
  if (!value || typeof value !== "object" || Array.isArray(value)) return {}
  const result: CombatTalentData = {}
  for (const [kind, rows] of Object.entries(value as Record<string, unknown>)) {
    if (rows && typeof rows === "object" && !Array.isArray(rows)) {
      result[kind] = rows as Record<string, unknown>
    }
  }
  return result
}

function sorted<T extends { path: string }>(items: T[]) {
  return [...items].sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

function quote(value: string) {
  return JSON.stringify(value)
}

export async function buildCombat(
  source: CombatSource,
  tables: CombatTables,
): Promise<CombatBuild> {
  const paths = await repoTree(source.repo, source.commit)
  const characterRules: CharacterRule[] = []
  const characterData = new Map<string, string>()
  const weaponRules: WeaponRule[] = []
  let artifactRule = false

  for (const path of paths) {
    const character = CHARACTER_RULE.exec(path)
    if (character) {
      characterRules.push({
        path,
        key: character[1] ?? "",
        auto: character[2] === "calc_auto",
      })
      continue
    }
    const data = CHARACTER_DATA.exec(path)
    if (data) {
      characterData.set(data[1] ?? "", path)
      continue
    }
    const weapon = WEAPON_RULE.exec(path)
    if (weapon) {
      weaponRules.push({ path, type: weapon[1] ?? "" })
      continue
    }
    if (path === ARTIFACT_RULE) artifactRule = true
  }

  if (characterRules.length === 0 || weaponRules.length === 0 || !artifactRule) {
    throw new Error(`miao-plugin ${source.repo}@${source.commit} has no damage rules`)
  }

  const ruleTexts = new Map<string, string>()
  const dataTexts = new Map<string, string>()
  const downloadOne = async (path: string, text: Map<string, string>) => {
    text.set(path, await download(source.repo, source.commit, path))
  }
  await Promise.all([
    ...characterRules.map(rule => downloadOne(rule.path, ruleTexts)),
    ...weaponRules.map(rule => downloadOne(rule.path, ruleTexts)),
    downloadOne(ARTIFACT_RULE, ruleTexts),
    ...ENGINE_RULES.map(rule => downloadOne(rule.source, ruleTexts)),
    ...[...characterData.values()].map(path => downloadOne(path, dataTexts)),
  ])

  const calcRules = new Set(characterRules.filter(rule => !rule.auto).map(rule => rule.key))
  const teamRules = new Set(characterRules.filter(rule => rule.auto).map(rule => rule.key))

  const dataByKey = new Map<string, { name?: string; id?: number; talentData: CombatTalentData }>()
  for (const [key, path] of characterData) {
    const text = dataTexts.get(path)
    if (text === undefined) throw new Error(`no downloaded data for ${path}`)
    const raw = JSON.parse(text) as RawCharacterData
    dataByKey.set(key, {
      id: asNumber(raw.id),
      name: typeof raw.name === "string" ? raw.name : undefined,
      talentData: talentDataOf(raw),
    })
  }

  const characters: Record<string, CombatCharacter> = {}
  const missing: string[] = []
  for (const [key, table] of Object.entries(tables.characters)) {
    const base = CHARACTER_KEYS[key] ?? table.name
    let ruleKey = base
    if (key.startsWith("Traveler")) {
      const element = table.element ?? key.slice("Traveler".length).toLowerCase()
      ruleKey = `${base}/${element}`
    }
    const data = dataByKey.get(ruleKey)
    if (!calcRules.has(ruleKey) || !data) {
      missing.push(key)
      continue
    }
    characters[key] = {
      ruleKey,
      name: data.name ?? base,
      ...(data.id === undefined ? {} : { id: data.id }),
      talentData: data.talentData,
    }
  }
  if (missing.length > 0) {
    console.log(`miao-plugin has no damage rule or data for: ${missing.join(", ")}`)
  }

  const weapons: Record<string, string> = {}
  for (const [key, table] of Object.entries(tables.weapons)) {
    weapons[key] = WEAPON_NAMES[key] ?? table.name
  }

  const artifactSets: Record<string, string> = {}
  for (const [key, table] of Object.entries(tables.artifactSets)) {
    artifactSets[key] = table.name
  }

  const ruleFiles = new Map<string, string>()
  for (const rule of sorted(characterRules)) {
    const text = ruleTexts.get(rule.path)
    if (text === undefined) throw new Error(`no downloaded rule for ${rule.path}`)
    const file = `rules/characters/${rule.key}/${rule.auto ? "calc_auto.js" : "calc.js"}`
    ruleFiles.set(file, rewriteRule(text, rule.path, source.commit))
  }
  for (const rule of sorted(weaponRules)) {
    const text = ruleTexts.get(rule.path)
    if (text === undefined) throw new Error(`no downloaded rule for ${rule.path}`)
    ruleFiles.set(`rules/weapons/${rule.type}/calc.js`, rewriteRule(text, rule.path, source.commit))
  }
  const artifactText = ruleTexts.get(ARTIFACT_RULE)
  if (artifactText === undefined) throw new Error(`no downloaded rule for ${ARTIFACT_RULE}`)
  ruleFiles.set("rules/artifact/calc.js", rewriteRule(artifactText, ARTIFACT_RULE, source.commit))
  for (const rule of ENGINE_RULES) {
    const text = ruleTexts.get(rule.source)
    if (text === undefined) throw new Error(`no downloaded rule for ${rule.source}`)
    ruleFiles.set(rule.file, rewriteRule(text, rule.source, source.commit))
  }

  const index = generatedIndex(source, characterRules, weaponRules)
  const data: CombatData = {
    sources: { miaoPlugin: source.commit },
    characters,
    weapons,
    artifactSets,
  }
  console.log(
    `miao-plugin ${source.repo}@${source.commit}: ${calcRules.size} character rules, ` +
      `${teamRules.size} team rules, ${weaponRules.length} weapon rule sets, ` +
      `${Object.keys(characters).length}/${Object.keys(tables.characters).length} characters mapped`,
  )

  return { data, ruleFiles, index }
}

function generatedIndex(source: CombatSource, characters: CharacterRule[], weapons: WeaponRule[]) {
  const ordered = sorted(characters)
  const lines = [
    "// @ts-nocheck",
    ruleHeader(`${source.repo} resources/meta-gs`, source.commit),
    "",
  ]

  const calc = ordered.filter(rule => !rule.auto)
  const team = ordered.filter(rule => rule.auto)
  const identifier = (prefix: string, index: number) => `${prefix}${index}`

  calc.forEach((rule, index) => {
    lines.push(
      `import * as ${identifier("c", index)} from ${quote(`./rules/characters/${rule.key}/calc.js`)}`,
    )
  })
  team.forEach((rule, index) => {
    lines.push(
      `import * as ${identifier("t", index)} from ${quote(`./rules/characters/${rule.key}/calc_auto.js`)}`,
    )
  })
  weapons.forEach((rule, index) => {
    lines.push(
      `import ${identifier("w", index)} from ${quote(`./rules/weapons/${rule.type}/calc.js`)}`,
    )
  })
  lines.push(`import a0 from "./rules/artifact/calc.js"`, "")

  const entries = (rules: CharacterRule[], prefix: string) =>
    rules.map((rule, index) => `  ${quote(rule.key)}: ${identifier(prefix, index)},`).join("\n")
  lines.push(`export const CHARACTER_RULES = {\n${entries(calc, "c")}\n}`)
  lines.push(`export const TEAM_RULES = {\n${entries(team, "t")}\n}`)
  lines.push(
    `export const WEAPON_RULE_FACTORIES = {\n${weapons
      .map((rule, index) => `  ${quote(rule.type)}: ${identifier("w", index)},`)
      .join("\n")}\n}`,
  )
  lines.push("export const ARTIFACT_RULES = a0")
  lines.push("")
  return lines.join("\n")
}

export async function writeCombat(dir: string, build: CombatBuild): Promise<void> {
  await rm(dir, { recursive: true, force: true })
  await mkdir(dir, { recursive: true })
  for (const [relative, text] of build.ruleFiles) {
    const file = join(dir, relative)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, text)
  }
  await writeFile(join(dir, "index.ts"), build.index)
  console.log(`wrote generated combat rules (${build.ruleFiles.size + 1} files)`)
}
