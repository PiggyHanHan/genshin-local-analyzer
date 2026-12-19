// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { artifactIcon } from "@/domain/builds"
import { SLOTS, type SlotKey } from "@/domain/good"
import { hasWikiArtifactSet, WIKI_ARTIFACT_SETS, type WikiArtifactSet } from "./catalog"

export type ArtifactSetPiece = {
  slot: SlotKey
  icon?: string
}

export type ArtifactSetWikiDetail = WikiArtifactSet & {
  pieces: readonly ArtifactSetPiece[]
}

/** An artifact set's bundled data and its five slot icons; none for unknown keys. */
export function artifactSetWiki(key: string): ArtifactSetWikiDetail | undefined {
  if (!hasWikiArtifactSet(key)) return undefined
  const set = WIKI_ARTIFACT_SETS.find(item => item.key === key)
  if (!set) return undefined
  return {
    ...set,
    pieces: SLOTS.map(slot => ({ slot, icon: artifactIcon(key, slot) })),
  }
}
