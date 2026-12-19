// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/**
 * The game data lists behind the wiki: every playable character, every
 * weapon and every artifact set, with the names, icons and fields the lists
 * filter and sort by. Built from the bundled tables only, never an account.
 */

import type { Element, WeaponType } from "@/domain/elements"
import { builds, names } from "@/domain/gameData"
import {
  artifactSetData,
  characterDataStatic,
  type SetEffect,
  setEffects,
  weaponData,
} from "@/domain/names"
import { compareRelease } from "@/domain/release"
import { lang } from "@/i18n"

export type WikiCharacter = {
  key: string
  name: string
  icon?: string
  rarity?: number
  element?: Element
  weapon?: WeaponType
  /** When it became obtainable, in milliseconds since the epoch. */
  release?: number
}

export type WikiWeapon = {
  key: string
  name: string
  icon?: string
  rarity?: number
  type?: WeaponType
  /** The version it first appeared in. */
  release?: string
}

export type WikiArtifactSet = {
  key: string
  name: string
  icon?: string
  /** The highest rarity its pieces have. */
  rarity?: number
  /** The version it first appeared in. */
  release?: string
  effects: readonly SetEffect[]
}

/** The level and ascension the wiki shows base stats at. */
export const WIKI_LEVEL = 90
export const WIKI_ASCENSION = 6

const collator = new Intl.Collator(lang)

function byName(a: { key: string; name: string }, b: { key: string; name: string }) {
  return collator.compare(a.name, b.name) || a.key.localeCompare(b.key)
}

function characterList(): WikiCharacter[] {
  return Object.keys(names.characters)
    .filter(key => Object.hasOwn(builds.characterStats, key))
    .map(key => ({ key, ...characterDataStatic(key) }))
}

function weaponList(): WikiWeapon[] {
  return Object.keys(names.weapons).map(key => {
    const { name, icon, rarity, type, release } = weaponData(key)
    return { key, name, icon, rarity, type, release }
  })
}

function artifactSetList(): WikiArtifactSet[] {
  return Object.keys(names.artifactSets).map(key => ({
    key,
    ...artifactSetData(key),
    effects: setEffects(key),
  }))
}

/** The characters with playable data, by name. */
export const WIKI_CHARACTERS: readonly WikiCharacter[] = characterList().sort(byName)
/** Every weapon in the bundled data, by name. */
export const WIKI_WEAPONS: readonly WikiWeapon[] = weaponList().sort(byName)
/** Every artifact set in the bundled data, by name. */
export const WIKI_ARTIFACT_SETS: readonly WikiArtifactSet[] = artifactSetList().sort(byName)

const characterKeys = new Set(WIKI_CHARACTERS.map(item => item.key))
const weaponKeys = new Set(WIKI_WEAPONS.map(item => item.key))
const artifactSetKeys = new Set(WIKI_ARTIFACT_SETS.map(item => item.key))

export function hasWikiCharacter(key: string) {
  return characterKeys.has(key)
}

export function hasWikiWeapon(key: string) {
  return weaponKeys.has(key)
}

export function hasWikiArtifactSet(key: string) {
  return artifactSetKeys.has(key)
}

export type WikiSort = "release" | "name" | "rarity"

export type WikiCharacterFilter = {
  query: string
  element: Element | null
  weapon: WeaponType | null
  rarity: number | null
  sort: WikiSort
}

export type WikiWeaponFilter = {
  query: string
  type: WeaponType | null
  rarity: number | null
  sort: WikiSort
}

function matches(query: string, name: string) {
  return query === "" || name.toLowerCase().includes(query)
}

function sorted<T extends { key: string; name: string; rarity?: number }>(
  items: T[],
  sort: WikiSort,
  release: (item: T) => string | number | undefined,
) {
  return items.toSorted(
    sort === "rarity"
      ? (a, b) => (b.rarity ?? 0) - (a.rarity ?? 0) || byName(a, b)
      : sort === "release"
        ? (a, b) =>
            compareRelease(release(a), release(b)) ||
            (b.rarity ?? 0) - (a.rarity ?? 0) ||
            byName(a, b)
        : byName,
  )
}

export function filterWikiCharacters(
  items: readonly WikiCharacter[],
  filter: WikiCharacterFilter,
): WikiCharacter[] {
  const query = filter.query.trim().toLowerCase()
  return sorted(
    items.filter(
      item =>
        (filter.element === null || item.element === filter.element) &&
        (filter.weapon === null || item.weapon === filter.weapon) &&
        (filter.rarity === null || item.rarity === filter.rarity) &&
        matches(query, item.name),
    ),
    filter.sort,
    item => item.release,
  )
}

export function filterWikiWeapons(
  items: readonly WikiWeapon[],
  filter: WikiWeaponFilter,
): WikiWeapon[] {
  const query = filter.query.trim().toLowerCase()
  return sorted(
    items.filter(
      item =>
        (filter.type === null || item.type === filter.type) &&
        (filter.rarity === null || item.rarity === filter.rarity) &&
        matches(query, item.name),
    ),
    filter.sort,
    item => item.release,
  )
}

export function filterWikiArtifactSets(
  items: readonly WikiArtifactSet[],
  filter: { query: string; sort: WikiSort },
): WikiArtifactSet[] {
  const query = filter.query.trim().toLowerCase()
  return sorted(
    items.filter(item => matches(query, item.name)),
    filter.sort,
    item => item.release,
  )
}

/** The rarities the items have, highest first. */
export function raritiesOf(items: readonly { rarity?: number }[]): number[] {
  return [...new Set(items.flatMap(item => (item.rarity === undefined ? [] : [item.rarity])))].sort(
    (a, b) => b - a,
  )
}
