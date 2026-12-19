// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"
import { ClearFilters, EmptyState } from "@/components/EmptyState"
import { GameIcon } from "@/components/GameIcon"
import { LabeledSelect } from "@/components/LabeledSelect"
import { CARD_CLICK } from "@/components/Panel"
import { iconTone, RarityChip } from "@/components/RarityChip"
import { SearchBox } from "@/components/SearchBox"
import { ShownCount } from "@/components/ShownCount"
import type { WeaponType } from "@/domain/elements"
import {
  filterWikiWeapons,
  raritiesOf,
  WIKI_WEAPONS,
  type WikiSort,
  type WikiWeapon,
} from "@/domain/wiki/catalog"
import { RarityFilter, WeaponTypeFilter } from "@/features/wiki/components/Filters"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"
import { navigate } from "@/lib/route"

const t = text.wiki
const SORTS: readonly WikiSort[] = ["release", "rarity", "name"]

/** Every weapon, searched and filtered without touching an account. */
export function WeaponWikiList() {
  const [query, setQuery] = useState("")
  const [type, setType] = useState<WeaponType | null>(null)
  const [rarity, setRarity] = useState<number | null>(null)
  const [sort, setSort] = useState<WikiSort>("release")
  const rarities = useMemo(() => raritiesOf(WIKI_WEAPONS), [])
  const shown = useMemo(
    () => filterWikiWeapons(WIKI_WEAPONS, { query, type, rarity, sort }),
    [query, type, rarity, sort],
  )
  const reset = () => {
    setQuery("")
    setType(null)
    setRarity(null)
  }
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <WeaponTypeFilter value={type} onChange={setType} />
          <RarityFilter rarities={rarities} value={rarity} onChange={setRarity} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SearchBox value={query} label={t.search.weapons} onChange={setQuery} />
          <LabeledSelect
            label={t.sort}
            value={sort}
            options={SORTS.map(option => ({ value: option, label: t.sorts[option] }))}
            onChange={value => {
              const picked = SORTS.find(option => option === value)
              if (picked) setSort(picked)
            }}
          />
          <ShownCount shown={shown.length} total={WIKI_WEAPONS.length} format={t.shown} />
        </div>
      </div>
      {shown.length === 0 ? (
        <EmptyState action={<ClearFilters onPress={reset} />}>{t.none.weapons}</EmptyState>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(240px,1fr))] gap-3">
          {shown.map(item => (
            <WeaponCard key={item.key} item={item} />
          ))}
        </div>
      )}
    </>
  )
}

function WeaponCard({ item }: { item: WikiWeapon }) {
  return (
    <button
      type="button"
      onClick={() => navigate("wiki", "weapons", item.key)}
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
          className={cn("size-[52px] rounded-[12px] text-[20px]", iconTone(item.rarity))}
        />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-[15px] leading-[1.3]">{item.name}</span>
          {item.rarity !== undefined && <RarityChip rarity={item.rarity} />}
        </span>
        <span className="truncate text-[12px] text-muted">
          {item.type && text.game.weaponTypes[item.type]}
        </span>
      </span>
      <ChevronRight aria-hidden size={16} className="flex-none text-muted" />
    </button>
  )
}
