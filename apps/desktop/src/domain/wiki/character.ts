// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import {
  type CharacterData,
  type Constellation,
  characterDataStatic,
  characterProfile,
  characterTalents,
  constellations,
  type PassiveTalent,
  type Profile,
  type Talent,
} from "@/domain/names"
import { type CharacterBaseStats, characterBaseStats } from "@/domain/stats"
import { hasWikiCharacter, WIKI_ASCENSION, WIKI_LEVEL } from "./catalog"

/** What the wiki shows of a character: identity, base stats, talents and constellations. */
export type CharacterWikiDetail = {
  key: string
  data: CharacterData
  profile?: Profile
  base?: CharacterBaseStats
  talents?: { auto: Talent; skill: Talent; burst: Talent }
  passives: readonly PassiveTalent[]
  constellations: readonly Constellation[]
}

/** A playable character's bundled data; none for keys the wiki does not list. */
export function characterWiki(key: string): CharacterWikiDetail | undefined {
  if (!hasWikiCharacter(key)) return undefined
  const { talents, passives } = characterTalents(key)
  return {
    key,
    data: characterDataStatic(key),
    profile: characterProfile(key),
    base: characterBaseStats(key, WIKI_LEVEL, WIKI_ASCENSION),
    talents,
    passives,
    constellations: constellations(key),
  }
}
