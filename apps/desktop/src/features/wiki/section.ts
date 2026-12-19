// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/** The wiki's sections, in their tab order. */
export const WIKI_SECTIONS = ["characters", "weapons", "artifacts"] as const
export type WikiSection = (typeof WIKI_SECTIONS)[number]

export function isWikiSection(value: unknown): value is WikiSection {
  return WIKI_SECTIONS.some(section => section === value)
}
