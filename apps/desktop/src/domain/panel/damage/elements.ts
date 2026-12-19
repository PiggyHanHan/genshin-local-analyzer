// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// miao-plugin's names for the game's elements and weapon types. Its rules compare elements and
// weapon types with these names, while this app keeps GOOD's English keys.

import type { Element, WeaponType } from "@/domain/elements"

export const ELEMENT_NAMES: Record<Element, string> = {
  pyro: "火",
  hydro: "水",
  anemo: "风",
  electro: "雷",
  dendro: "草",
  cryo: "冰",
  geo: "岩",
}

const ELEMENT_BY_NAME: Record<string, Element> = {
  pyro: "pyro",
  hydro: "hydro",
  anemo: "anemo",
  electro: "electro",
  dendro: "dendro",
  cryo: "cryo",
  geo: "geo",
  火: "pyro",
  水: "hydro",
  风: "anemo",
  雷: "electro",
  电: "electro",
  草: "dendro",
  冰: "cryo",
  岩: "geo",
}

/** The GOOD element key for an English or miao Chinese element name, if known. */
export function elementKey(value: string | undefined): Element | undefined {
  if (value === undefined) return undefined
  return Object.hasOwn(ELEMENT_BY_NAME, value.toLowerCase())
    ? ELEMENT_BY_NAME[value.toLowerCase()]
    : undefined
}

/** The Chinese element name miao-plugin's rules compare with. */
export function elementName(value: string | Element | undefined, fallback = ""): string {
  const key = elementKey(value)
  return key ? ELEMENT_NAMES[key] : fallback
}

/** Whether a rule's element or element list contains the character's element. */
export function matchesElement(value: string | undefined, element: Element | undefined) {
  if (value === undefined) return true
  return element !== undefined && elementKey(value) === element
}

export const WEAPON_TYPE_NAMES: Record<WeaponType, string> = {
  sword: "单手剑",
  claymore: "双手剑",
  polearm: "长柄武器",
  bow: "弓",
  catalyst: "法器",
}
