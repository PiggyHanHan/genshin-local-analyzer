// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { FilterChip } from "@/components/FilterChip"
import { GameIcon } from "@/components/GameIcon"
import { GlyphIcon } from "@/components/GlyphIcon"
import {
  ELEMENT_ICONS,
  ELEMENTS,
  type Element,
  WEAPON_TYPE_ICONS,
  WEAPON_TYPES,
  type WeaponType,
} from "@/domain/elements"
import { ELEMENT_CHIP } from "@/features/wiki/elementStyles"
import { text } from "@/i18n"

type Nullable<T> = T | null

export function ElementFilter({
  value,
  onChange,
}: {
  value: Nullable<Element>
  onChange: (value: Nullable<Element>) => void
}) {
  return (
    <fieldset aria-label={text.wiki.filters.byElement} className="flex flex-wrap gap-1.5">
      <FilterChip pressed={value === null} onPress={() => onChange(null)}>
        {text.wiki.all}
      </FilterChip>
      {ELEMENTS.map(element => {
        const name = text.game.elementLong(text.game.elements[element])
        return (
          <FilterChip
            key={element}
            pressed={value === element}
            onPress={() => onChange(element)}
            selected={ELEMENT_CHIP[element]}
            label={name}
            className="w-[34px] justify-center px-0"
          >
            <span aria-hidden>
              <GameIcon
                icon={ELEMENT_ICONS[element]}
                label={name}
                className="size-[18px] text-[10px]"
                glyph
              />
            </span>
          </FilterChip>
        )
      })}
    </fieldset>
  )
}

export function RarityFilter({
  rarities,
  value,
  onChange,
}: {
  rarities: readonly number[]
  value: Nullable<number>
  onChange: (value: Nullable<number>) => void
}) {
  return (
    <fieldset aria-label={text.wiki.filters.byRarity} className="flex gap-1.5">
      {rarities.map(rarity => (
        <FilterChip
          key={rarity}
          pressed={value === rarity}
          onPress={() => onChange(value === rarity ? null : rarity)}
        >
          {text.game.rarity(rarity)}
        </FilterChip>
      ))}
    </fieldset>
  )
}

export function WeaponTypeFilter({
  value,
  onChange,
}: {
  value: Nullable<WeaponType>
  onChange: (value: Nullable<WeaponType>) => void
}) {
  return (
    <fieldset aria-label={text.wiki.filters.byWeaponType} className="flex flex-wrap gap-1.5">
      <FilterChip pressed={value === null} onPress={() => onChange(null)}>
        {text.wiki.all}
      </FilterChip>
      {WEAPON_TYPES.map(type => (
        <FilterChip key={type} pressed={value === type} onPress={() => onChange(type)}>
          <GlyphIcon icon={WEAPON_TYPE_ICONS[type]} className="size-5" />
          {text.game.weaponTypes[type]}
        </FilterChip>
      ))}
    </fieldset>
  )
}
