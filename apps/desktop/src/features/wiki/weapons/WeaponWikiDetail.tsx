// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { type ReactNode, useState } from "react"
import { GameIcon } from "@/components/GameIcon"
import { Panel } from "@/components/Panel"
import { iconTone, RarityChip } from "@/components/RarityChip"
import { Segmented } from "@/components/Segmented"
import { formatStat, statName } from "@/domain/builds"
import { WIKI_LEVEL } from "@/domain/wiki/catalog"
import {
  type WeaponWikiDetail as WeaponDetail,
  WIKI_REFINEMENTS,
  weaponWiki,
} from "@/domain/wiki/weapon"
import { WikiDetailHeader, WikiNotFound } from "@/features/wiki/components/WikiDetailHeader"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"

const t = text.wiki
const PANEL = "gap-3 px-4.5 py-4"

/** One weapon's bundled data: base stats, passive at each refinement and description. */
export function WeaponWikiDetail({ weaponKey }: { weaponKey: string }) {
  const detail = weaponWiki(weaponKey)
  if (!detail) return <WikiNotFound section="weapons" id={weaponKey} />
  return <WeaponDetailView detail={detail} />
}

function WeaponDetailView({ detail }: { detail: WeaponDetail }) {
  const [refinement, setRefinement] = useState(1)
  const passive = detail.passives[refinement - 1]
  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
      <WikiDetailHeader section="weapons" name={detail.name} />
      <Panel className="flex-row flex-wrap items-center gap-5 rounded-[18px]">
        <GameIcon
          icon={detail.icon}
          label={detail.name}
          className={cn("size-24 rounded-[20px] text-[32px]", iconTone(detail.rarity))}
        />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="min-w-0 font-semibold text-[24px] leading-[1.3]">{detail.name}</h1>
            {detail.rarity !== undefined && (
              <RarityChip rarity={detail.rarity} className="px-[7px] text-[12px]" />
            )}
          </div>
          {detail.type && (
            <span className="text-[13px] text-muted">{text.game.weaponTypes[detail.type]}</span>
          )}
        </div>
      </Panel>
      <Panel aria-label={t.weapon.stats} className={PANEL}>
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold text-[15px]">{t.weapon.stats}</h2>
          <span className="text-[12px] text-muted">{t.level(WIKI_LEVEL)}</span>
        </div>
        {detail.stats ? (
          <div className="grid grid-cols-2 gap-2">
            <Tile label={t.weapon.baseAtk}>{formatStat("atk", detail.stats.atk)}</Tile>
            <Tile label={t.weapon.subStat}>
              {detail.stats.sub
                ? `${statName(detail.stats.sub.key)} ${formatStat(detail.stats.sub.key, detail.stats.sub.value)}`
                : t.missing}
            </Tile>
          </div>
        ) : (
          <p className="text-[13px] text-muted">{t.weapon.noStats}</p>
        )}
      </Panel>
      <Panel aria-label={t.weapon.passive} className={PANEL}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-[15px]">{t.weapon.passive}</h2>
          <Segmented
            label={t.weapon.refinement}
            value={String(refinement)}
            options={WIKI_REFINEMENTS.map(value => ({
              value: String(value),
              label: text.characters.refinement(value),
            }))}
            onPick={value => setRefinement(Number(value))}
          />
        </div>
        {passive ? (
          <>
            <div className="font-semibold text-[13px] text-(--accent-text)">{passive.name}</div>
            <p className="whitespace-pre-line text-[13px] leading-[1.8]">
              {passive.segments.map((segment, index) => (
                <span
                  // biome-ignore lint/suspicious/noArrayIndexKey: a passive's segments never reorder
                  key={index}
                  className={cn(segment.highlight && "font-semibold text-(--accent-text)")}
                >
                  {segment.text}
                </span>
              ))}
            </p>
          </>
        ) : (
          <p className="text-[13px] text-muted">{t.weapon.noPassive}</p>
        )}
      </Panel>
      <Panel aria-label={t.weapon.flavor} className={PANEL}>
        <h2 className="font-semibold text-[15px]">{t.weapon.flavor}</h2>
        {detail.flavor ? (
          <p className="whitespace-pre-line text-[13px] leading-[1.8]">{detail.flavor}</p>
        ) : (
          <p className="text-[13px] text-muted">{t.weapon.noFlavor}</p>
        )}
      </Panel>
    </div>
  )
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="glass-inset flex min-w-0 flex-col rounded-[8px] bg-surface-secondary px-3 py-2">
      <span className="text-[11px] text-muted">{label}</span>
      <span className="tabular font-semibold text-[14px]">{children}</span>
    </div>
  )
}
