// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { useMemo, useState } from "react"
import { Notice } from "@/components/Notice"
import { Panel } from "@/components/Panel"
import { Segmented } from "@/components/Segmented"
import type { Artifact, Character, Weapon } from "@/domain/good"
import {
  computeDamage,
  DEFAULT_ENEMY_LEVEL,
  DEFAULT_ENEMY_RESISTANCE,
} from "@/domain/panel/damage/engine"
import type { CharacterPanel } from "@/domain/panel/damage/types"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"

const t = text.panel.damage

type Props = {
  character: Character
  weapon?: Weapon
  artifacts: readonly Artifact[]
  panel?: CharacterPanel
}

function formatDamage(value: number | string | undefined) {
  if (value === undefined) return "—"
  if (typeof value === "string") return value
  return Math.round(value).toLocaleString("en-US")
}

const numberInput =
  "tabular h-8 w-20 rounded-[6px] border bg-field px-1 text-center font-semibold text-[13px] text-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"

/**
 * miao-plugin's damage entries for the character's current panel, with the conditions behind the
 * selected entry visible. Enemy level and resistance are the two inputs the formula takes.
 */
export function DamageCard({ character, weapon, artifacts, panel }: Props) {
  const [team, setTeam] = useState(false)
  const [enemyLevel, setEnemyLevel] = useState(DEFAULT_ENEMY_LEVEL)
  const [enemyResistance, setEnemyResistance] = useState(DEFAULT_ENEMY_RESISTANCE)
  const [selected, setSelected] = useState<number | null>(null)

  const result = useMemo(
    () =>
      computeDamage({
        character,
        weapon,
        artifacts,
        panel,
        enemyLevel,
        enemyResistance,
        team,
      }),
    [character, weapon, artifacts, panel, enemyLevel, enemyResistance, team],
  )

  const activeIndex = selected !== null && result.entries[selected] ? selected : result.defaultIndex
  const active = result.entries[activeIndex]
  const heading = (
    <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
      <h2 className="font-semibold text-[15px]">{t.title}</h2>
      <span className="text-[12px] text-muted">{t.hint}</span>
    </div>
  )

  if (!result.available) {
    return (
      <Panel aria-label={t.title} className="min-w-0 gap-2 px-4.5 py-4">
        {heading}
        <p className="text-[13px] text-muted">{t.notAvailable}</p>
      </Panel>
    )
  }

  return (
    <Panel aria-label={t.title} className="min-w-0 gap-3 px-4.5 py-4">
      {heading}
      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-[12px] text-muted">
          {t.enemyLevel}
          <input
            type="number"
            min={1}
            max={200}
            aria-label={t.enemyLevel}
            value={enemyLevel}
            onChange={event => {
              const next = event.currentTarget.valueAsNumber
              if (Number.isFinite(next)) setEnemyLevel(next)
            }}
            className={numberInput}
          />
        </label>
        <label className="flex flex-col gap-1 text-[12px] text-muted">
          {t.enemyResistance}
          <span className="flex items-center gap-1">
            <input
              type="number"
              min={-100}
              max={100}
              aria-label={t.enemyResistance}
              value={enemyResistance}
              onChange={event => {
                const next = event.currentTarget.valueAsNumber
                if (Number.isFinite(next)) setEnemyResistance(next)
              }}
              className={numberInput}
            />
            <span>%</span>
          </span>
        </label>
        {result.teamAvailable && (
          <div className="flex flex-col gap-1 text-[12px] text-muted">
            <span>{t.mode}</span>
            <Segmented
              label={t.mode}
              value={team ? "team" : "solo"}
              options={[
                { value: "solo", label: t.solo },
                { value: "team", label: t.team },
              ]}
              onPick={value => {
                setTeam(value === "team")
                setSelected(null)
              }}
            />
          </div>
        )}
      </div>
      {result.usedTeamRule && <Notice tone="info" title={t.teamBadge} detail={t.teamNotice} />}
      {result.errors.length > 0 && (
        <Notice
          tone="warn"
          title={t.errors(result.errors.length)}
          detail={result.errors[0]?.message}
        />
      )}
      {result.entries.length === 0 ? (
        <p className="text-[13px] text-muted">{t.noEntries}</p>
      ) : (
        <>
          <fieldset
            aria-label={t.entries}
            className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0"
          >
            {result.entries.map(entry => {
              const on = entry.index === activeIndex
              return (
                <button
                  key={entry.index}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setSelected(entry.index)}
                  className={cn(
                    "flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[8px] border px-2.5 py-2 text-left text-[13px] transition-colors",
                    on
                      ? "border-(--accent) bg-surface-secondary/60"
                      : "border-(--separator) bg-surface-secondary/25 hover:border-(--accent)/60",
                  )}
                >
                  <span className="min-w-0 flex-1 break-words">{entry.title}</span>
                  <span className="tabular text-[12px] text-muted">
                    {t.expected}{" "}
                    <span className="font-semibold text-foreground">{formatDamage(entry.avg)}</span>
                  </span>
                  {entry.crit !== undefined && (
                    <span className="tabular text-[12px] text-muted">
                      {t.crit}{" "}
                      <span className="font-semibold text-foreground">
                        {formatDamage(entry.crit)}
                      </span>
                    </span>
                  )}
                </button>
              )
            })}
          </fieldset>
          {active && (
            <div className="flex flex-col gap-1.5 rounded-[8px] border border-(--separator) bg-surface-secondary/30 px-3 py-2.5">
              <h3 className="text-[12px] font-semibold text-muted">{t.buffs}</h3>
              {active.buffs.length > 0 ? (
                <ul className="flex list-disc flex-col gap-1 pl-4 text-[12px] text-foreground">
                  {active.buffs.map(buff => (
                    <li key={buff}>{buff}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-[12px] text-muted">{t.noBuffs}</p>
              )}
            </div>
          )}
        </>
      )}
      <p className="text-[11px] text-muted">{t.disclaimer}</p>
    </Panel>
  )
}
