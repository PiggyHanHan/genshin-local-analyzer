// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { GameIcon } from "@/components/GameIcon"
import { Panel } from "@/components/Panel"
import { RarityChip } from "@/components/RarityChip"
import { artifactSetWiki } from "@/domain/wiki/artifact"
import { WikiDetailHeader, WikiNotFound } from "@/features/wiki/components/WikiDetailHeader"
import { text } from "@/i18n"

const t = text.wiki
const PANEL = "gap-3 px-4.5 py-4"

/** One artifact set's bundled data: effects and the five piece icons. */
export function ArtifactSetWikiDetail({ setKey }: { setKey: string }) {
  const detail = artifactSetWiki(setKey)
  if (!detail) return <WikiNotFound section="artifacts" id={setKey} />
  return (
    <div className="mx-auto flex w-full max-w-[900px] flex-col gap-4">
      <WikiDetailHeader section="artifacts" name={detail.name} />
      <Panel className="flex-row flex-wrap items-center gap-5 rounded-[18px]">
        <GameIcon
          icon={detail.icon}
          label={detail.name}
          className="size-24 rounded-[20px] bg-surface-secondary text-[32px]"
        />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <h1 className="min-w-0 font-semibold text-[24px] leading-[1.3]">{detail.name}</h1>
          {detail.rarity !== undefined && (
            <RarityChip rarity={detail.rarity} className="px-[7px] text-[12px]" />
          )}
        </div>
      </Panel>
      <Panel aria-label={t.artifact.effects} className={PANEL}>
        <h2 className="font-semibold text-[15px]">{t.artifact.effects}</h2>
        {detail.effects.length === 0 ? (
          <p className="text-[13px] text-muted">{t.artifact.noEffects}</p>
        ) : (
          detail.effects.map(effect => (
            <div
              key={effect.need}
              className="grid grid-cols-[minmax(56px,max-content)_minmax(0,1fr)] gap-2 text-[13px]"
            >
              <span className="whitespace-nowrap font-semibold text-(--accent-text)">
                {text.setEffects.pieces(effect.need)}
              </span>
              <span className="whitespace-pre-line leading-[1.7]">{effect.text}</span>
            </div>
          ))
        )}
      </Panel>
      <Panel aria-label={t.artifact.pieces} className={PANEL}>
        <h2 className="font-semibold text-[15px]">{t.artifact.pieces}</h2>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(96px,1fr))] gap-2">
          {detail.pieces.map(piece => (
            <div
              key={piece.slot}
              className="glass-inset flex flex-col items-center gap-1.5 rounded-[10px] bg-surface-secondary p-2"
            >
              <GameIcon
                icon={piece.icon}
                label={text.game.slots[piece.slot]}
                className="size-[52px] rounded-[12px] text-[18px]"
              />
              <span className="text-[12px] text-muted">{text.game.slots[piece.slot]}</span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
