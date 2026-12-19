// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { Button } from "@heroui/react"
import { type ReactNode, useState } from "react"
import { GameIcon } from "@/components/GameIcon"
import { Notice } from "@/components/Notice"
import { Panel } from "@/components/Panel"
import { Tip } from "@/components/Tip"
import type { Account } from "@/domain/account"
import { artifactIcon, formatStat, statName, talentLevels } from "@/domain/builds"
import type { Artifact, Character, Weapon } from "@/domain/good"
import { characterData, lookup } from "@/domain/names"
import { characterPanel } from "@/domain/panel/damage/panel"
import {
  type AffixRow,
  type PanelScore,
  type ScoredArtifact,
  type ScoredSubstat,
  scorePanel,
} from "@/domain/panel/score"
import { draftArtifacts, draftCharacter, draftFrom, type PanelDraft } from "@/domain/panel/simulate"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"
import { CharacterAvatar } from "./CharacterAvatar"
import { DamageCard } from "./DamageCard"
import { PanelSimulator } from "./PanelSimulator"
import { StatsCard } from "./StatsCard"

const t = text.panel
const charText = text.characterDetail

/** Grade colors: mild for the low grades, warm through red for the top ones. */
const GRADE_TEXT: Record<string, string> = {
  D: "text-muted",
  C: "text-muted",
  B: "text-muted",
  A: "text-(--accent-text)",
  S: "text-(--gold-fg)",
  SS: "text-(--warn)",
  SSS: "text-(--err)",
  ACE: "text-(--err)",
  MAX: "text-(--err)",
}

type Props = {
  account: Account
  character: Character
  weapon?: Weapon
  artifacts: readonly Artifact[]
}

/**
 * The panel analysis tab: miao-plugin's artifact score for the character's
 * equipped pieces, with the panel stats, the total and grade, the effective
 * affix summary, and each piece's main stat, substats and score.
 */
export function PanelAnalysis({ account, character, weapon, artifacts }: Props) {
  const [draftState, setDraftState] = useState<{ key: string; draft: PanelDraft } | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)
  // A draft belongs to the character it was made for; switching characters drops it.
  const draft = draftState?.key === character.key ? draftState.draft : null
  const changeDraft = (next: PanelDraft | null) =>
    setDraftState(next ? { key: character.key, draft: next } : null)
  const resetDraft = () => {
    changeDraft(null)
    setEditorOpen(false)
  }
  const openEditor = () => {
    if (!draft) changeDraft(draftFrom(character, weapon, artifacts))
    setEditorOpen(true)
  }

  const info = characterData(character.key)
  const shownCharacter = draft ? draftCharacter(character, draft) : character
  const shownWeapon = draft ? draft.weapon : weapon
  const shownArtifacts = draft ? draftArtifacts(draft) : artifacts
  const panel = characterPanel(shownCharacter, shownWeapon, shownArtifacts)
  const stats = panel?.stats
  const element = info.element
  const score =
    stats && element
      ? scorePanel({
          characterKey: character.key,
          element,
          constellation: shownCharacter.constellation,
          weapon: shownWeapon && { key: shownWeapon.key, refinement: shownWeapon.refinement },
          artifacts: shownArtifacts,
          stats,
        })
      : undefined
  const uid = account.player?.uid
  const editing = editorOpen && draft !== null
  const roundedSubstats = shownArtifacts.some(
    artifact => artifact.substatPrecision === "rounded" && artifact.substats.length > 0,
  )

  if (editing && draft) {
    return (
      <div className="flex flex-col gap-4">
        <Header character={shownCharacter} uid={uid} icon={info.icon} name={info.name} />
        <Notice
          tone="warn"
          title={t.sim.badge}
          detail={t.sim.notice}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="px-3.5 font-normal text-[13px]"
                onPress={() => setEditorOpen(false)}
              >
                {t.sim.back}
              </Button>
              <Button
                variant="outline"
                className="px-3.5 font-normal text-[13px]"
                onPress={resetDraft}
              >
                {t.sim.reset}
              </Button>
            </div>
          }
        />
        <div className="flex flex-wrap items-start gap-4">
          <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
            {score ? (
              <>
                <ScoreCard
                  score={score}
                  count={shownArtifacts.length}
                  simulated
                  roundedSubstats={roundedSubstats}
                />
                <AffixCard rows={score.affixes} />
              </>
            ) : (
              <Panel>
                <p className="text-[13px] text-muted">{charText.noStats}</p>
              </Panel>
            )}
            {stats && (
              <StatsCard
                character={shownCharacter}
                weapon={shownWeapon}
                artifacts={shownArtifacts}
              />
            )}
            {stats && (
              <DamageCard
                key={shownCharacter.key}
                character={shownCharacter}
                weapon={shownWeapon}
                artifacts={shownArtifacts}
                panel={panel}
              />
            )}
          </div>
          <div className="flex min-w-0 flex-[1.4_1_480px] flex-col gap-4">
            <PanelSimulator
              account={account}
              character={character}
              draft={draft}
              onChange={changeDraft}
            />
          </div>
        </div>
        <p className="text-center text-[11px] text-muted">{t.footer}</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Header
        character={shownCharacter}
        uid={uid}
        icon={info.icon}
        name={info.name}
        action={
          <Button variant="outline" className="px-3.5 font-normal text-[13px]" onPress={openEditor}>
            {draft ? t.sim.resume : t.sim.start}
          </Button>
        }
      />
      {draft && (
        <Notice
          tone="warn"
          title={t.sim.badge}
          detail={t.sim.notice}
          actions={
            <Button
              variant="outline"
              className="px-3.5 font-normal text-[13px]"
              onPress={resetDraft}
            >
              {t.sim.reset}
            </Button>
          }
        />
      )}
      {score && shownArtifacts.length > 0 ? (
        <>
          <StatsCard character={shownCharacter} weapon={shownWeapon} artifacts={shownArtifacts} />
          <div className="flex flex-wrap items-start gap-4">
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <ScoreCard
                score={score}
                count={shownArtifacts.length}
                simulated={draft !== null}
                roundedSubstats={roundedSubstats}
              />
              <AffixCard rows={score.affixes} />
              <DamageCard
                key={shownCharacter.key}
                character={shownCharacter}
                weapon={shownWeapon}
                artifacts={shownArtifacts}
                panel={panel}
              />
            </div>
            <div className="flex min-w-0 flex-[1.4_1_440px] flex-col gap-4">
              <PieceList score={score} />
            </div>
          </div>
          <p className="text-center text-[11px] text-muted">{t.footer}</p>
        </>
      ) : (
        <>
          <Panel>
            <p className="text-[13px] text-muted">
              {score ? t.score.noArtifacts : charText.noStats}
            </p>
          </Panel>
          {stats && (
            <>
              <StatsCard
                character={shownCharacter}
                weapon={shownWeapon}
                artifacts={shownArtifacts}
              />
              <DamageCard
                key={shownCharacter.key}
                character={shownCharacter}
                weapon={shownWeapon}
                artifacts={shownArtifacts}
                panel={panel}
              />
            </>
          )}
        </>
      )}
    </div>
  )
}

type HeaderProps = {
  character: Character
  uid: number | undefined
  icon: string | undefined
  name: string
  action?: ReactNode
}

function Header({ character, uid, icon, name, action }: HeaderProps) {
  const talents = talentLevels(character)
  return (
    <Panel aria-label={name} className="gap-2 px-4.5 py-4">
      <div className="flex flex-wrap items-center gap-4">
        <CharacterAvatar characterKey={character.key} size="hero" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="font-semibold text-[22px]">{name}</h2>
            {uid !== undefined && (
              <span className="tabular text-[13px] text-muted">{t.header.uid(uid)}</span>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
            <span className="rounded-[6px] bg-surface-secondary px-1.5 py-px text-[12px]">
              {t.header.level(character.level)}
            </span>
            <span className="rounded-[6px] bg-surface-secondary px-1.5 py-px text-[12px]">
              {t.header.cons(character.constellation)}
            </span>
            <span className="text-muted">{t.header.talents}</span>
            <span className="tabular font-semibold">
              {talents.auto.total} / {talents.skill.total} / {talents.burst.total}
            </span>
          </div>
        </div>
        {action && <div className="flex flex-none items-center gap-2">{action}</div>}
        {icon !== undefined && (
          <GameIcon
            icon={icon}
            label={name}
            className="hidden size-16 rounded-[16px] text-[22px]"
          />
        )}
      </div>
    </Panel>
  )
}

function ScoreCard({
  score,
  count,
  simulated,
  roundedSubstats,
}: {
  score: PanelScore
  count: number
  simulated?: boolean
  roundedSubstats?: boolean
}) {
  return (
    <Panel aria-label={t.score.total} className="gap-3 px-4.5 py-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-[12px] text-muted">
            {t.score.total}
            {simulated && (
              <span className="rounded-[5px] border border-(--warn)/45 px-1.5 py-px text-[10px] text-(--warn)">
                {t.sim.badge}
              </span>
            )}
          </div>
          <div className="tabular font-bold text-[34px] leading-tight">
            {score.total.toFixed(1)}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[12px] text-muted">{t.score.grade}</div>
          <div className={cn("font-black text-[28px] leading-tight", GRADE_TEXT[score.grade])}>
            {score.grade}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-(--separator) border-t pt-2.5 text-[12px]">
        <span className="text-muted">
          {t.score.rule} <span className="font-semibold text-foreground">{score.title}</span>
        </span>
        <span className="text-muted">
          {t.score.crit}{" "}
          <span className="tabular font-semibold text-foreground">{score.crit.toFixed(1)}</span>
        </span>
        <span className="text-muted">
          {t.score.validRolls}{" "}
          <span className="tabular font-semibold text-foreground">
            {score.validRolls.toFixed(1)}
            {t.score.rollUnit}
          </span>
        </span>
      </div>
      {count < 5 && <p className="text-[12px] text-(--warn)">{t.score.partial(count)}</p>}
      {roundedSubstats && <p className="text-[12px] text-(--warn)">{t.score.roundedSubstats}</p>}
      <p className="text-[11px] text-muted leading-[1.6]">{t.score.disclaimer}</p>
    </Panel>
  )
}

function AffixCard({ rows }: { rows: readonly AffixRow[] }) {
  return (
    <Panel aria-label={t.affixes.title} className="gap-2 px-4.5 py-4">
      <h2 className="font-semibold text-[15px]">{t.affixes.title}</h2>
      {rows.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          {rows.map(row => (
            <div key={row.key} className="flex items-baseline gap-2 text-[13px]">
              <span className="tabular w-11 flex-none font-semibold">{row.rolls.toFixed(1)}</span>
              <span className="min-w-0 flex-1 text-muted">{statName(row.key)}</span>
              <span className="tabular font-semibold">+{formatStat(row.key, row.value)}</span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-[13px] text-muted">{t.affixes.empty}</p>
      )}
      <p className="text-[11px] text-muted leading-[1.6]">{t.affixes.hint}</p>
    </Panel>
  )
}

function PieceList({ score }: { score: PanelScore }) {
  return (
    <Panel aria-label={t.pieces.title} className="gap-3 px-4.5 py-4">
      <h2 className="font-semibold text-[15px]">{t.pieces.title}</h2>
      <div className="flex flex-col gap-2.5">
        {score.artifacts.map(piece => (
          <PieceRow key={piece.slot} piece={piece} />
        ))}
      </div>
    </Panel>
  )
}

function PieceRow({ piece }: { piece: ScoredArtifact }) {
  const { artifact, slot } = piece
  const set = lookup("artifactSets", artifact.setKey).name
  return (
    <div className="glass-inset flex flex-col gap-2 rounded-[12px] bg-surface-secondary px-3 py-2.5">
      <div className="flex items-center gap-2.5">
        <GameIcon
          icon={artifactIcon(artifact.setKey, slot)}
          label={set}
          className="size-8.5 rounded-[8px] text-[14px]"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold text-[13px]">{set}</div>
          <div className="truncate text-[11px] text-muted">
            {text.game.slots[slot]} · +{artifact.level}
          </div>
        </div>
        <div className="flex flex-none flex-col items-end">
          <span className="tabular font-semibold text-[15px]">
            {t.pieces.score(piece.score.toFixed(1))}
          </span>
          <span className={cn("font-bold text-[12px]", GRADE_TEXT[piece.grade])}>
            {piece.grade}
          </span>
        </div>
      </div>
      <div className="flex items-baseline justify-between gap-2 border-(--separator) border-t pt-1.5 text-[12px]">
        <span className="text-muted">
          {t.pieces.main} · {statName(piece.main.key)}
        </span>
        <span className="tabular font-semibold">
          +{formatStat(piece.main.key, piece.main.value)}
        </span>
      </div>
      {piece.substats.length > 0 && (
        <ul className="flex flex-col gap-0.5 text-[12px]">
          {piece.substats.map(sub => (
            <SubstatRow key={sub.key} sub={sub} />
          ))}
        </ul>
      )}
    </div>
  )
}

/** A substat: its name (tinted by how much the character values it), rolls, value and effective rolls. */
function SubstatRow({ sub }: { sub: ScoredSubstat }) {
  const count = sub.weight >= 79.9 ? "great" : sub.weight > 0 ? "useful" : "nouse"
  return (
    <li className="flex items-baseline gap-1.5">
      <span
        className={cn(
          "min-w-0 flex-1 truncate",
          count === "great" && "font-semibold text-(--err)",
          count === "useful" && "text-foreground",
          count === "nouse" && "text-muted",
        )}
      >
        {statName(sub.key)}
        {sub.upgrades > 1 && (
          <Tip content={t.pieces.upgradesTip(sub.upgrades)} className="ml-1 text-[10px] text-muted">
            <span className="tabular">↑{sub.upgrades}</span>
          </Tip>
        )}
      </span>
      <span className="tabular flex-none font-semibold">+{formatStat(sub.key, sub.value)}</span>
      <span
        className={cn(
          "tabular w-14 flex-none text-right text-[11px]",
          sub.weight > 0 ? "text-muted" : "text-muted/70",
        )}
      >
        {sub.weight > 0 ? t.pieces.effective(sub.rolls.toFixed(1)) : t.pieces.notCounted}
      </span>
    </li>
  )
}
