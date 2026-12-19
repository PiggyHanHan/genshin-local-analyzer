// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { GameIcon } from "@/components/GameIcon"
import { ELEMENT_ICONS } from "@/domain/elements"
import { characterDataStatic } from "@/domain/names"
import { ELEMENT_TINT } from "@/features/wiki/elementStyles"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"

const SIZES = {
  card: {
    box: "size-[52px] rounded-[12px] text-[18px]",
    badge: "size-[22px]",
    icon: "size-[14px]",
  },
  hero: { box: "size-24 rounded-[20px] text-[32px]", badge: "size-8", icon: "size-[18px]" },
} as const

type Props = { characterKey: string; size: keyof typeof SIZES; className?: string }

/**
 * A character's icon on its element's tint, with the element in the bottom
 * right corner. The icon is the bundled one, never the shown account's.
 */
export function WikiCharacterAvatar({ characterKey, size, className }: Props) {
  const data = characterDataStatic(characterKey)
  const sizes = SIZES[size]
  return (
    <span className={cn("relative flex-none", className)}>
      <GameIcon
        icon={data.icon}
        label={data.name}
        className={cn(
          "border",
          sizes.box,
          data.element ? ELEMENT_TINT[data.element] : "border-border bg-surface-secondary",
        )}
      />
      {data.element && (
        <span
          className={cn(
            "absolute -right-1 -bottom-1 flex items-center justify-center rounded-full bg-background",
            sizes.badge,
          )}
        >
          <GameIcon
            icon={ELEMENT_ICONS[data.element]}
            label={text.game.elementLong(text.game.elements[data.element])}
            className={cn("text-[9px]", sizes.icon)}
            glyph
          />
        </span>
      )}
    </span>
  )
}
