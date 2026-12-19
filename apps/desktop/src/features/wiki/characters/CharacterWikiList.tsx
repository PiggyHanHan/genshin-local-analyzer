// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"
import { ClearFilters, EmptyState } from "@/components/EmptyState"
import { LabeledSelect } from "@/components/LabeledSelect"
import { CARD_CLICK } from "@/components/Panel"
import { RarityChip } from "@/components/RarityChip"
import { SearchBox } from "@/components/SearchBox"
import { ShownCount } from "@/components/ShownCount"
import type { Element, WeaponType } from "@/domain/elements"
import {
  filterWikiCharacters,
  raritiesOf,
  WIKI_CHARACTERS,
  type WikiCharacter,
  type WikiSort,
} from "@/domain/wiki/catalog"
import { ElementFilter, RarityFilter, WeaponTypeFilter } from "@/features/wiki/components/Filters"
import { WikiCharacterAvatar } from "@/features/wiki/components/WikiCharacterAvatar"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"
import { navigate } from "@/lib/route"

const t = text.wiki
const SORTS: readonly WikiSort[] = ["release", "rarity", "name"]

/** Every playable character, searched and filtered without touching an account. */
export function CharacterWikiList() {
  const [query, setQuery] = useState("")
  const [element, setElement] = useState<Element | null>(null)
  const [weapon, setWeapon] = useState<WeaponType | null>(null)
  const [rarity, setRarity] = useState<number | null>(null)
  const [sort, setSort] = useState<WikiSort>("release")
  const rarities = useMemo(() => raritiesOf(WIKI_CHARACTERS), [])
  const shown = useMemo(
    () =>
      filterWikiCharacters(WIKI_CHARACTERS, {
        query,
        element,
        weapon,
        rarity,
        sort,
      }),
    [query, element, weapon, rarity, sort],
  )
  const reset = () => {
    setQuery("")
    setElement(null)
    setWeapon(null)
    setRarity(null)
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <ElementFilter value={element} onChange={setElement} />
          <RarityFilter rarities={rarities} value={rarity} onChange={setRarity} />
          <WeaponTypeFilter value={weapon} onChange={setWeapon} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={query} label={t.search.characters} onChange={setQuery} />
          <LabeledSelect
            label={t.sort}
            value={sort}
            options={SORTS.map(option => ({ value: option, label: t.sorts[option] }))}
            onChange={value => {
              const picked = SORTS.find(option => option === value)
              if (picked) setSort(picked)
            }}
          />
          <ShownCount shown={shown.length} total={WIKI_CHARACTERS.length} format={t.shown} />
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyState action={<ClearFilters onPress={reset} />}>{t.none.characters}</EmptyState>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {shown.map(item => (
            <CharacterCard key={item.key} item={item} />
          ))}
        </div>
      )}
    </>
  )
}

function CharacterCard({ item }: { item: WikiCharacter }) {
  return (
    <button
      type="button"
      onClick={() => navigate("wiki", "characters", item.key)}
      className={cn(
        "glass flex min-w-0 items-center gap-3 rounded-[14px] border border-border bg-surface p-3.5",
        CARD_CLICK,
      )}
    >
      {/* Hidden: the name next to it says the same. */}
      <span aria-hidden className="contents">
        <WikiCharacterAvatar characterKey={item.key} size="card" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-[15px] leading-[1.3]">{item.name}</span>
          {item.rarity !== undefined && <RarityChip rarity={item.rarity} />}
        </span>
        <span className="truncate text-[12px] text-muted">
          {[
            item.element && text.game.elementLong(text.game.elements[item.element]),
            item.weapon && text.game.weaponTypes[item.weapon],
          ]
            .filter(part => part)
            .join(" · ")}
        </span>
      </span>
      <ChevronRight aria-hidden size={16} className="flex-none text-muted" />
    </button>
  )
}
