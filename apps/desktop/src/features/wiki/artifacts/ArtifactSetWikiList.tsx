// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"
import { ClearFilters, EmptyState } from "@/components/EmptyState"
import { GameIcon } from "@/components/GameIcon"
import { LabeledSelect } from "@/components/LabeledSelect"
import { CARD_CLICK } from "@/components/Panel"
import { RarityChip } from "@/components/RarityChip"
import { SearchBox } from "@/components/SearchBox"
import { ShownCount } from "@/components/ShownCount"
import {
  filterWikiArtifactSets,
  WIKI_ARTIFACT_SETS,
  type WikiArtifactSet,
  type WikiSort,
} from "@/domain/wiki/catalog"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"
import { navigate } from "@/lib/route"

const t = text.wiki
const SORTS: readonly WikiSort[] = ["release", "rarity", "name"]

/** Every artifact set, searched without touching an account. */
export function ArtifactSetWikiList() {
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<WikiSort>("release")
  const shown = useMemo(
    () => filterWikiArtifactSets(WIKI_ARTIFACT_SETS, { query, sort }),
    [query, sort],
  )
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[12px] text-muted">
          <ShownCount shown={shown.length} total={WIKI_ARTIFACT_SETS.length} format={t.shown} />
        </span>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={query} label={t.search.artifacts} onChange={setQuery} />
          <LabeledSelect
            label={t.sort}
            value={sort}
            options={SORTS.map(option => ({ value: option, label: t.sorts[option] }))}
            onChange={value => {
              const picked = SORTS.find(option => option === value)
              if (picked) setSort(picked)
            }}
          />
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyState action={<ClearFilters onPress={() => setQuery("")} />}>
          {t.none.artifacts}
        </EmptyState>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {shown.map(item => (
            <ArtifactSetCard key={item.key} item={item} />
          ))}
        </div>
      )}
    </>
  )
}

function ArtifactSetCard({ item }: { item: WikiArtifactSet }) {
  const summary =
    item.effects.length > 0
      ? item.effects.map(effect => text.setEffects.pieces(effect.need)).join(" · ")
      : t.missing
  return (
    <button
      type="button"
      onClick={() => navigate("wiki", "artifacts", item.key)}
      className={cn(
        "glass flex min-w-0 items-center gap-3 rounded-[14px] border border-border bg-surface p-3.5",
        CARD_CLICK,
      )}
    >
      {/* Hidden: the name next to it says the same. */}
      <span aria-hidden className="contents">
        <GameIcon
          icon={item.icon}
          label={item.name}
          className="size-[52px] rounded-[12px] bg-surface-secondary text-[20px]"
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-[15px] leading-[1.3]">{item.name}</span>
          {item.rarity !== undefined && <RarityChip rarity={item.rarity} />}
        </span>
        <span className="truncate text-[12px] text-muted">{summary}</span>
      </span>
      <ChevronRight aria-hidden size={16} className="flex-none text-muted" />
    </button>
  )
}
