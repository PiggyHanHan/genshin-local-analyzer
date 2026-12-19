// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import type { ReactNode } from "react"
import { GameIcon } from "@/components/GameIcon"
import { Panel } from "@/components/Panel"
import { RarityChip } from "@/components/RarityChip"
import { formatStat, statName } from "@/domain/builds"
import { BASE_STATS } from "@/domain/stats"
import { WIKI_LEVEL } from "@/domain/wiki/catalog"
import { characterWiki } from "@/domain/wiki/character"
import { WikiCharacterAvatar } from "@/features/wiki/components/WikiCharacterAvatar"
import { WikiDetailHeader, WikiNotFound } from "@/features/wiki/components/WikiDetailHeader"
import { text } from "@/i18n"

const t = text.wiki
const TALENT_KEYS = ["auto", "skill", "burst"] as const
const PANEL = "gap-3 px-4.5 py-4"
/** White game icons; the light theme inverts them. */
const ICON =
  "size-9 flex-none rounded-full border border-border bg-surface-secondary text-[12px] [&:has(img)>span]:invisible [.light_&]:[&_img]:invert"

/** One character's bundled data: identity, base stats, talents and constellations. */
export function CharacterWikiDetail({ characterKey }: { characterKey: string }) {
  const detail = characterWiki(characterKey)
  if (!detail) return <WikiNotFound section="characters" id={characterKey} />
  const { data, profile, base, talents, passives, constellations } = detail
  const traits = [
    profile &&
      data.element &&
      text.characterDetail.vision(
        profile.vision || text.characterDetail.visionDefault,
        text.game.elementLong(text.game.elements[data.element]),
      ),
    profile && text.characterDetail.constellationName(profile.constellation),
    data.weapon && text.game.weaponTypes[data.weapon],
  ].filter(trait => typeof trait === "string")
  return (
    <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-4">
      <WikiDetailHeader section="characters" name={data.name} />
      <Panel className="flex-row flex-wrap items-center gap-5 rounded-[18px]">
        <WikiCharacterAvatar characterKey={detail.key} size="hero" />
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="min-w-0 font-semibold text-[24px] leading-[1.3]">{data.name}</h1>
            {data.rarity !== undefined && (
              <RarityChip rarity={data.rarity} className="px-[7px] text-[12px]" />
            )}
          </div>
          {profile?.title && <span className="text-[13px] text-muted">{profile.title}</span>}
          {traits.length > 0 && (
            <span className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
              {traits.map(trait => (
                <span key={trait}>{trait}</span>
              ))}
            </span>
          )}
        </div>
      </Panel>
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
          <DataPanel title={t.character.stats} badge={t.level(WIKI_LEVEL)}>
            {base ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {BASE_STATS.map(key => (
                    <Tile key={key} label={statName(key)}>
                      {formatStat(key, base[key])}
                    </Tile>
                  ))}
                </div>
                <div className="flex items-baseline justify-between gap-3 border-(--separator) border-t pt-2 text-[13px]">
                  <span className="text-muted">{t.character.ascension}</span>
                  <span className="tabular font-semibold">
                    {base.stat.value > 0
                      ? `${statName(base.stat.key)} ${formatStat(base.stat.key, base.stat.value)}`
                      : t.missing}
                  </span>
                </div>
              </>
            ) : (
              <Missing>{t.character.noStats}</Missing>
            )}
          </DataPanel>
          <DataPanel title={t.character.constellations}>
            {constellations.length === 0 ? (
              <Missing>{t.character.noConstellations}</Missing>
            ) : (
              <>
                {profile?.constellation && (
                  <span className="-mt-1 text-[13px] text-muted">{profile.constellation}</span>
                )}
                <div className="flex flex-col gap-4">
                  {constellations.map((item, index) => (
                    <Entry
                      key={item.name}
                      icon={item.icon}
                      note={t.character.constellationLevel(index + 1)}
                      name={item.name}
                      body={item.text}
                    />
                  ))}
                </div>
              </>
            )}
          </DataPanel>
        </div>
        <div className="flex min-w-0 flex-[1.4_1_460px] flex-col gap-4">
          <DataPanel title={t.character.talents}>
            {talents ? (
              <div className="flex flex-col gap-4">
                {TALENT_KEYS.map(key => {
                  const talent = talents[key]
                  return (
                    <Entry
                      key={key}
                      icon={talent.icon}
                      note={text.game.talents[key]}
                      name={talent.name}
                      body={talent.text}
                    />
                  )
                })}
              </div>
            ) : (
              <Missing>{t.character.noTalents}</Missing>
            )}
          </DataPanel>
          <DataPanel title={t.character.passives}>
            {passives.length === 0 ? (
              <Missing>{t.character.noPassives}</Missing>
            ) : (
              <div className="flex flex-col gap-4">
                {passives.map(passive => (
                  <Entry
                    key={passive.name}
                    icon={passive.icon}
                    note={
                      passive.ascension > 0
                        ? t.character.unlockAt(passive.ascension)
                        : t.character.unlockDefault
                    }
                    name={passive.name}
                    body={passive.text}
                  />
                ))}
              </div>
            )}
          </DataPanel>
        </div>
      </div>
    </div>
  )
}

function DataPanel({
  title,
  badge,
  children,
}: {
  title: string
  badge?: string
  children: ReactNode
}) {
  return (
    <Panel aria-label={title} className={PANEL}>
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="font-semibold text-[15px]">{title}</h2>
        {badge && <span className="text-[12px] text-muted">{badge}</span>}
      </div>
      {children}
    </Panel>
  )
}

function Tile({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="glass-inset flex min-w-0 flex-col rounded-[8px] bg-surface-secondary px-2 py-1.5">
      <span className="text-[11px] text-muted">{label}</span>
      <span className="truncate tabular font-semibold text-[14px]">{children}</span>
    </div>
  )
}

function Missing({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-muted">{children}</p>
}

function Entry({
  icon,
  note,
  name,
  body,
}: {
  icon: string
  note: string
  name: string
  body: string
}) {
  return (
    <div className="flex gap-3">
      <GameIcon icon={icon} label={name} className={ICON} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="text-[11px] text-muted">{note}</span>
        <span className="font-semibold text-[13px]">{name}</span>
        <p className="whitespace-pre-line text-[13px] leading-[1.7]">{body}</p>
      </div>
    </div>
  )
}
