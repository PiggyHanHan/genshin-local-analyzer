// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// The shapes the ported miao-plugin damage rules and engine use. The rule files are plain
// JavaScript, so these types describe the objects at the boundary; the engine casts the loaded
// modules to them. A few fields are deliberately loose: the rules are data and helper functions
// supplied by miao-plugin, not code this project writes.

import type { Element } from "@/domain/elements"
import type { CharacterStats } from "@/domain/stats"

export type AttrItem = { base: number; plus: number; pct: number; inc: number }

export type SkillAttr = {
  pct: number
  multi: number
  plus: number
  dmg: number
  enemydmg: number
  cpct: number
  cdmg: number
  elevated: number
  merrymakes: number
  def: number
  ignore: number
}

export type StaticAttrValue = { base: number; plus: number; pct: number }

export type RuleWeapon = { name: string; affix: number; level: number }

export type DamageAttr = {
  atk: AttrItem
  def: AttrItem
  hp: AttrItem
  mastery: AttrItem
  recharge: AttrItem
  cpct: AttrItem
  cdmg: AttrItem
  heal: AttrItem
  dmg: AttrItem
  phy: AttrItem
  coloringDmg: AttrItem
  shield: AttrItem
  a: SkillAttr
  a2: SkillAttr
  a3: SkillAttr
  e: SkillAttr
  e2: SkillAttr
  q: SkillAttr
  q2: SkillAttr
  q3: SkillAttr
  t: SkillAttr
  t2: SkillAttr
  me: SkillAttr
  xe: SkillAttr
  xe2: SkillAttr
  mt: SkillAttr
  dot: SkillAttr
  break: SkillAttr
  nightsoul: SkillAttr
  enemy: { def: number; ignore: number; phy: number }
  weapon: RuleWeapon
  weaponTypeName: string
  element: string
  refine: number
  staticAttr: Record<string, StaticAttrValue>
  multi: number
  kx: number
  fykx: number
  fyplus: number
  fypct: number
  elevated: number
  characterName: string
  [key: string]: unknown
}

export type TalentData = Record<string, Record<string, unknown>>
export type TalentTables = Record<"a" | "e" | "q", Record<string, unknown>>

export type RuleMeta = {
  characterName: string
  level: number
  cons: number
  exCons: number
  talent: TalentTables
  trees: Record<string, boolean>
  weapon: RuleWeapon
  uid?: number
  mastery?: string
}

export type RuleContext = RuleMeta & {
  attr: DamageAttr
  params: Record<string, unknown>
  calc: (item: Partial<AttrItem>) => number
  refine: number
  element: string
  weaponTypeName: string
  artis?: unknown
  currentTalent?: string
  profile?: unknown
}

export type BuffValue = number | ((ds: RuleContext) => unknown) | null | undefined

export type DamageBuff = {
  title?: string | ((ds: RuleContext) => string)
  data?: Record<string, BuffValue>
  sort?: number
  check?: (ds: RuleContext) => boolean
  cons?: number
  maxCons?: number
  tree?: number
  mastery?: string
  refine?: Record<string, number | readonly number[]>
  buffCount?: number
  isStatic?: boolean
  elem?: string
  idx?: string | number
  key?: string
  [key: string]: unknown
}

export type BuffEntry = DamageBuff | string | false | null | undefined

export type DamageMode = "talent" | "basic"

export type DynamicData = {
  dynamicDmg?: number
  dynamicPhy?: number
  dynamicCpct?: number
  dynamicCdmg?: number
  dynamicEnemydmg?: number
}

export type DamageOutput = {
  avg?: number | string
  dmg?: number | string
  [key: string]: unknown
}

export type DamageFunction = {
  (
    pctNum?: number,
    talent?: string | false,
    ele?: string | false,
    basicNum?: number,
    mode?: DamageMode,
    dynamicData?: DynamicData | false,
    params?: Record<string, unknown> | false,
  ): DamageOutput
  basic: (
    basicNum?: number,
    talent?: string | false,
    ele?: string | false,
    dynamicData?: DynamicData | false,
    params?: Record<string, unknown> | false,
  ) => DamageOutput
  reaction: (
    ele?: string | false,
    params?: Record<string, unknown> | false,
    talent?: string,
  ) => DamageOutput
  dynamic: (
    pctNum?: number,
    talent?: string | false,
    dynamicData?: DynamicData | false,
    ele?: string | false,
    params?: Record<string, unknown> | false,
  ) => DamageOutput
  heal: (num: number) => DamageOutput
  shield: (num: number) => DamageOutput
  swirl: () => DamageOutput
}

export type Params = Record<string, unknown>

export type RuleDetail = {
  title?: string | ((ds: RuleContext) => string)
  dmg?: (ds: RuleContext, dmg: DamageFunction) => DamageOutput | undefined
  dmgKey?: string
  params?: Params | ((meta: RuleMeta) => Params)
  cons?: number
  check?: (ds: RuleContext) => boolean
  isStatic?: boolean
  talent?: string
  showDetail?: boolean
}

export type DetailEntry = RuleDetail | ((ds: RuleContext) => RuleDetail)

export type CharacterRuleModule = {
  details?: readonly DetailEntry[]
  buffs?: readonly BuffEntry[]
  defParams?: Params | ((meta: RuleMeta) => Params)
  defDmgIdx?: number | ((meta: RuleMeta) => number)
  defDmgKey?: string | ((meta: RuleMeta) => string)
  mainAttr?: string
  enemyName?: string
  createdBy?: string
  [key: string]: unknown
}

export type StepFunction = (start: number, step?: number) => number[]
export type StaticStepFunction = (key: string, start: number, step?: number) => DamageBuff
export type WeaponRuleFactory = (
  step: StepFunction,
  staticStep: StaticStepFunction,
) => Record<string, BuffEntry | readonly DamageBuff[]>

export type ArtifactRuleSet = {
  2?: BuffEntry | readonly DamageBuff[]
  4?: BuffEntry | readonly DamageBuff[]
  [key: string]: unknown
}
export type ArtifactRuleMap = Record<string, ArtifactRuleSet>

export type CombatCharacterData = {
  ruleKey: string
  name: string
  id?: number
  talentData: TalentData
}

export type CombatData = {
  sources: { miaoPlugin: string }
  characters: Record<string, CombatCharacterData>
  weapons: Record<string, string>
  artifactSets: Record<string, string>
}

export type DamagePanelAttr = {
  hp: number
  hpBase: number
  atk: number
  atkBase: number
  def: number
  defBase: number
  mastery: number
  recharge: number
  cpct: number
  cdmg: number
  heal: number
  dmg: number
  phy: number
  coloringDmg: number
  shield: number
  staticAttr: Record<string, StaticAttrValue>
}

export type CharacterPanel = {
  stats: CharacterStats
  attr: DamagePanelAttr
  element?: Element
}

export type DamageEntry = {
  index: number
  detailIndex: number
  title: string
  avg?: number | string
  crit?: number | string
  buffs: readonly string[]
  dmgKey?: string
}

export type DamageError = { detailIndex: number; title?: string; message: string }

export type DamageResult = {
  available: boolean
  teamAvailable: boolean
  usedTeamRule: boolean
  entries: DamageEntry[]
  defaultIndex: number
  errors: DamageError[]
  ruleKey?: string
}
