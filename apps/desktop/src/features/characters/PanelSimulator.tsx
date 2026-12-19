// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { Button } from "@heroui/react"
import { X } from "lucide-react"
import { type ReactNode, useState } from "react"
import { GameIcon } from "@/components/GameIcon"
import { LabeledSelect, type SelectOption } from "@/components/LabeledSelect"
import { Panel } from "@/components/Panel"
import { Segmented } from "@/components/Segmented"
import { Tip } from "@/components/Tip"
import type { Account } from "@/domain/account"
import { artifactIcon, formatStat, mainStatValue, statName } from "@/domain/builds"
import { names } from "@/domain/gameData"
import { type Artifact, type Character, SLOTS, type SlotKey, type Weapon } from "@/domain/good"
import { characterData, lookup } from "@/domain/names"
import {
  addSubstat,
  addSubstatRoll,
  artifactRollBudget,
  type CustomBuild,
  cloneArtifact,
  defaultBuild,
  isBuildComplete,
  MAIN_STAT_KEYS,
  MAX_SUBSTATS,
  type PanelDraft,
  type Roll,
  removeSubstat,
  removeSubstatRoll,
  requiredUpgrades,
  SUBSTAT_KEYS,
  sanitizeBuild,
  splitRolls,
  tierValue,
  withBuild,
  withConstellation,
  withInitialCount,
  withLevel,
  withMainStat,
  withRefinement,
  withSet,
  withSlotArtifact,
  withSubstatKey,
  withWeapon,
} from "@/domain/panel/simulate"
import { substatTiers } from "@/domain/substats"
import { text } from "@/i18n"
import { cn } from "@/lib/cn"

const p = text.panel
const t = text.panel.sim

type Props = {
  account: Account
  character: Character
  draft: PanelDraft
  onChange: (draft: PanelDraft) => void
}

const SET_OPTIONS: SelectOption[] = Object.keys(names.artifactSets)
  .map(key => ({ value: key, label: lookup("artifactSets", key).name }))
  .sort((a, b) => a.label.localeCompare(b.label))

type WeaponMeta = { name: string; icon?: string; rarity?: number }
type WeaponTableEntry = { name?: string; icon?: string; rarity?: number; type?: string }
const WEAPONS = names.weapons as Record<string, WeaponTableEntry>

function weaponMeta(key: string): WeaponMeta {
  const entry = Object.hasOwn(WEAPONS, key) ? WEAPONS[key] : undefined
  const fallback = lookup("weapons", key)
  return {
    name: entry?.name ?? fallback.name,
    icon: entry?.icon ?? fallback.icon,
    rarity: entry?.rarity,
  }
}

function weaponTypeOf(key: string): string | undefined {
  const entry = Object.hasOwn(WEAPONS, key) ? WEAPONS[key] : undefined
  return entry?.type
}

/** The holder's name for a weapon or artifact location, if it is equipped. */
function holderName(location: string): string | undefined {
  if (!location) return undefined
  const name = lookup("characters", location).name
  return name || undefined
}

function groupByRarity<T>(items: readonly T[], rarityOf: (item: T) => number | undefined) {
  const groups = new Map<number, T[]>()
  for (const item of items) {
    const rarity = rarityOf(item) ?? 0
    const list = groups.get(rarity) ?? []
    list.push(item)
    groups.set(rarity, list)
  }
  return [...groups.entries()].sort((a, b) => b[0] - a[0])
}

/**
 * The custom-panel editor: constellation, a weapon slot and five artifact
 * slots. Each slot has its own picker (bag or full list) and its current
 * piece can be edited in place; every change is a new draft the page scores.
 */
export function PanelSimulator({ account, character, draft, onChange }: Props) {
  const [open, setOpen] = useState<"weapon" | SlotKey | null>(null)
  return (
    <Panel aria-label={t.title} className="gap-3 px-4.5 py-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-semibold text-[15px]">{t.title}</h2>
        <LabeledSelect
          label={t.constellation}
          value={String(draft.constellation)}
          options={[0, 1, 2, 3, 4, 5, 6].map(n => ({
            value: String(n),
            label: p.header.cons(n),
          }))}
          onChange={value => onChange(withConstellation(draft, Number(value)))}
          className="w-30"
        />
      </div>
      <p className="text-[11px] text-muted leading-[1.6]">{t.hint}</p>
      <div className="flex flex-col gap-3">
        <WeaponSlot
          account={account}
          character={character}
          draft={draft}
          onChange={onChange}
          open={open === "weapon"}
          onToggle={() => setOpen(open === "weapon" ? null : "weapon")}
        />
        {SLOTS.map(slot => (
          <ArtifactSlot
            key={slot}
            slot={slot}
            account={account}
            draft={draft}
            onChange={onChange}
            open={open === slot}
            onToggle={() => setOpen(open === slot ? null : slot)}
          />
        ))}
      </div>
    </Panel>
  )
}

function SlotHeader({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="w-16 flex-none text-[12px] text-muted">{label}</span>
      {children}
    </div>
  )
}

type WeaponSlotProps = {
  account: Account
  character: Character
  draft: PanelDraft
  onChange: (draft: PanelDraft) => void
  open: boolean
  onToggle: () => void
}

function WeaponSlot({ account, character, draft, onChange, open, onToggle }: WeaponSlotProps) {
  const weaponType = characterData(character.key).weapon
  const weapon = draft.weapon
  const meta = weapon ? weaponMeta(weapon.key) : undefined
  const holder = weapon ? holderName(weapon.location) : undefined
  return (
    <div className="flex flex-col gap-2 rounded-[12px] border border-(--separator) p-3">
      <SlotHeader label={t.weapon}>
        {weapon ? (
          <>
            <GameIcon
              icon={meta?.icon}
              label={meta?.name ?? weapon.key}
              className="size-9 flex-none rounded-[8px] text-[15px]"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-[13px]">{meta?.name ?? weapon.key}</div>
              <div className="truncate text-[11px] text-muted">
                {[p.header.level(weapon.level), holder && t.heldBy(holder)]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            </div>
            <Button
              variant="outline"
              className="btn-s flex-none px-3 font-normal text-[12px]"
              onPress={onToggle}
            >
              {t.change}
            </Button>
            <Button
              variant="ghost"
              className="btn-s flex-none px-2 font-normal text-[12px] text-muted"
              onPress={() => onChange(withWeapon(draft, undefined))}
            >
              {t.remove}
            </Button>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 text-[13px] text-muted">{t.weaponNone}</span>
            <Button
              variant="outline"
              className="btn-s flex-none px-3 font-normal text-[12px]"
              onPress={onToggle}
            >
              {t.change}
            </Button>
          </>
        )}
      </SlotHeader>
      {weapon && (
        <div className="flex flex-wrap items-center gap-2 pl-18">
          <span className="text-[11px] text-muted">{t.refinement}</span>
          <Segmented
            label={t.refinement}
            value={String(weapon.refinement)}
            options={[1, 2, 3, 4, 5].map(n => ({ value: String(n), label: t.refine(n) }))}
            onPick={value => onChange(withRefinement(draft, Number(value)))}
          />
        </div>
      )}
      {open && (
        <WeaponPicker
          account={account}
          weaponType={weaponType}
          refinement={weapon?.refinement ?? 1}
          onPick={next => {
            onChange(withWeapon(draft, next))
            onToggle()
          }}
        />
      )}
    </div>
  )
}

type BagWeaponItem = { id: string; weapon: Weapon; meta: WeaponMeta }
type CatalogWeaponItem = { id: string; key: string; meta: WeaponMeta }

function WeaponPicker({
  account,
  weaponType,
  refinement,
  onPick,
}: {
  account: Account
  weaponType: string | undefined
  refinement: number
  onPick: (weapon: Weapon) => void
}) {
  const [tab, setTab] = useState<"bag" | "all">("bag")
  const [query, setQuery] = useState("")
  const needle = query.trim().toLowerCase()
  const matches = (key: string) => {
    const meta = weaponMeta(key)
    return (
      (weaponType === undefined || weaponTypeOf(key) === weaponType) &&
      (needle === "" || meta.name.toLowerCase().includes(needle))
    )
  }
  const bag: BagWeaponItem[] = account.weapons
    .map((weapon, index) => ({ id: `bag-${index}`, weapon, meta: weaponMeta(weapon.key) }))
    .filter(({ weapon }) => matches(weapon.key))
    .sort(
      (a, b) =>
        (b.meta.rarity ?? 0) - (a.meta.rarity ?? 0) ||
        a.meta.name.localeCompare(b.meta.name) ||
        b.weapon.level - a.weapon.level,
    )
  const all: CatalogWeaponItem[] = Object.keys(WEAPONS)
    .filter(matches)
    .map(key => ({ id: `all-${key}`, key, meta: weaponMeta(key) }))
    .sort(
      (a, b) =>
        (b.meta.rarity ?? 0) - (a.meta.rarity ?? 0) || a.meta.name.localeCompare(b.meta.name),
    )

  const pickAll = (key: string) =>
    onPick({
      key,
      level: 90,
      ascension: 6,
      refinement,
      location: "",
      lock: false,
    })

  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-(--separator) bg-surface-secondary/30 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label={t.weapon}
          value={tab}
          options={[
            { value: "bag", label: t.weaponBag },
            { value: "all", label: t.weaponAll },
          ]}
          onPick={value => setTab(value)}
        />
        <input
          type="text"
          value={query}
          onChange={event => setQuery(event.currentTarget.value)}
          placeholder={t.searchWeapon}
          aria-label={t.searchWeapon}
          className="h-8 min-w-36 flex-1 rounded-[6px] border bg-field px-2 text-[12px] text-foreground outline-none focus:border-(--accent-text)"
        />
        <span className="text-[11px] text-muted">
          {tab === "bag" ? t.weaponBagHint : t.weaponAllHint}
        </span>
      </div>
      <div className="flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
        {tab === "bag" ? (
          bag.length === 0 ? (
            <span className="text-[12px] text-muted">{t.noWeapons}</span>
          ) : (
            groupByRarity(bag, item => item.meta.rarity).map(([rarity, items]) => (
              <div key={rarity} className="flex flex-col gap-1.5">
                <span className="text-[11px] font-medium text-muted">{t.rarity(rarity)}</span>
                <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-1.5">
                  {items.map(item => {
                    const holder = holderName(item.weapon.location)
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onPick({ ...item.weapon })}
                        className="flex items-center gap-2 rounded-[8px] border border-(--separator) bg-surface px-2 py-1.5 text-left hover:border-(--accent-text)"
                      >
                        <GameIcon
                          icon={item.meta.icon}
                          label={item.meta.name}
                          className="size-8 flex-none rounded-[6px] text-[14px]"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-semibold text-[12px]">
                            {item.meta.name}
                          </span>
                          <span className="block truncate text-[11px] text-muted">
                            {[
                              p.header.level(item.weapon.level),
                              t.refine(item.weapon.refinement),
                              holder && t.heldBy(holder),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ))
          )
        ) : all.length === 0 ? (
          <span className="text-[12px] text-muted">{t.noWeapons}</span>
        ) : (
          groupByRarity(all, item => item.meta.rarity).map(([rarity, items]) => (
            <div key={rarity} className="flex flex-col gap-1.5">
              <span className="text-[11px] font-medium text-muted">{t.rarity(rarity)}</span>
              <div className="grid grid-cols-[repeat(auto-fill,minmax(170px,1fr))] gap-1.5">
                {items.map(item => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => pickAll(item.key)}
                    className="flex items-center gap-2 rounded-[8px] border border-(--separator) bg-surface px-2 py-1.5 text-left hover:border-(--accent-text)"
                  >
                    <GameIcon
                      icon={item.meta.icon}
                      label={item.meta.name}
                      className="size-8 flex-none rounded-[6px] text-[14px]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-[12px]">
                        {item.meta.name}
                      </span>
                      <span className="block truncate text-[11px] text-muted">
                        {p.header.level(90)}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}

type ArtifactSlotProps = {
  slot: SlotKey
  account: Account
  draft: PanelDraft
  onChange: (draft: PanelDraft) => void
  open: boolean
  onToggle: () => void
}

function ArtifactSlot({ slot, account, draft, onChange, open, onToggle }: ArtifactSlotProps) {
  const [pendingBuild, setPendingBuild] = useState<CustomBuild | null>(null)
  const piece = draft.artifacts[slot]
  const build = draft.builds[slot]
  const setInfo = piece ? lookup("artifactSets", piece.setKey) : undefined
  return (
    <div className="flex flex-col gap-2 rounded-[12px] border border-(--separator) p-3">
      <SlotHeader label={text.game.slots[slot]}>
        {piece ? (
          <>
            <GameIcon
              icon={artifactIcon(piece.setKey, slot)}
              label={setInfo?.name ?? piece.setKey}
              className="size-9 flex-none rounded-[8px] text-[15px]"
            />
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-[13px]">
                {setInfo?.name ?? piece.setKey}
              </div>
              <div className="truncate text-[11px] text-muted">
                {statName(piece.mainStatKey)} · +{piece.level}
              </div>
            </div>
            <Button
              variant="outline"
              className="btn-s flex-none px-3 font-normal text-[12px]"
              onPress={onToggle}
            >
              {t.change}
            </Button>
            <Button
              variant="ghost"
              className="btn-s flex-none px-2 font-normal text-[12px] text-muted"
              onPress={() => onChange(withSlotArtifact(draft, slot, undefined))}
            >
              {t.remove}
            </Button>
          </>
        ) : (
          <>
            <span className="min-w-0 flex-1 text-[13px] text-muted">{t.artifactNone}</span>
            <Button
              variant="outline"
              className="btn-s flex-none px-3 font-normal text-[12px]"
              onPress={onToggle}
            >
              {t.change}
            </Button>
          </>
        )}
      </SlotHeader>
      {open && (
        <ArtifactPicker
          slot={slot}
          account={account}
          onPick={next => {
            setPendingBuild(null)
            onChange(withSlotArtifact(draft, slot, next))
            onToggle()
          }}
          onCustom={() => {
            setPendingBuild(defaultBuild(slot))
            onToggle()
          }}
        />
      )}
      {pendingBuild ? (
        <div className="pl-18">
          <CustomBuilder
            slot={slot}
            build={pendingBuild}
            onChange={setPendingBuild}
            onConfirm={() => {
              onChange(withBuild(draft, slot, pendingBuild))
              setPendingBuild(null)
            }}
            onCancel={() => setPendingBuild(null)}
          />
        </div>
      ) : (
        piece && (
          <div className="flex flex-col gap-2.5 pl-18">
            <div className="flex flex-wrap items-center gap-2">
              <LabeledSelect
                label={t.set}
                value={piece.setKey}
                options={SET_OPTIONS}
                onChange={setKey =>
                  build
                    ? onChange(withBuild(draft, slot, { ...build, setKey }))
                    : onChange(withSlotArtifact(draft, slot, withSet(piece, setKey)))
                }
                className="w-44"
              />
              <LabeledSelect
                label={t.mainStat}
                value={piece.mainStatKey}
                options={MAIN_STAT_KEYS[slot].map(key => ({
                  value: key,
                  label: statName(key),
                }))}
                onChange={key =>
                  build
                    ? onChange(withBuild(draft, slot, { ...build, mainStatKey: key }))
                    : onChange(withSlotArtifact(draft, slot, withMainStat(piece, key)))
                }
                className="w-32"
              />
              {build ? (
                <span className="text-[12px] text-muted">{t.level} +20</span>
              ) : (
                <label className="flex items-center gap-1.5 text-[12px] text-muted">
                  {t.level}
                  <input
                    type="number"
                    min={0}
                    max={20}
                    aria-label={t.level}
                    value={piece.level}
                    onChange={event => {
                      const next = event.currentTarget.valueAsNumber
                      if (Number.isFinite(next)) {
                        onChange(withSlotArtifact(draft, slot, withLevel(piece, next)))
                      }
                    }}
                    className="tabular h-8 w-14 rounded-[6px] border bg-field px-1 text-center font-semibold text-[13px] text-foreground [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </label>
              )}
            </div>
            {build && (
              <div className="flex flex-wrap items-center gap-2 rounded-[8px] border border-(--separator) bg-surface-secondary/40 px-2.5 py-2 text-[12px] text-muted">
                <span>
                  {t.customTitle} ·{" "}
                  {t.upgradeProgress(build.upgrades.length, requiredUpgrades(build.initial.length))}
                </span>
                <Button
                  variant="outline"
                  className="btn-s ml-auto flex-none px-3 font-normal text-[12px]"
                  onPress={() => setPendingBuild(sanitizeBuild(slot, build))}
                >
                  {t.editCustom}
                </Button>
              </div>
            )}
            <SubstatEditor
              artifact={piece}
              onChange={next => onChange(withSlotArtifact(draft, slot, next))}
            />
          </div>
        )
      )}
    </div>
  )
}

type BagArtifactItem = { id: string; artifact: Artifact }

function ArtifactPicker({
  slot,
  account,
  onPick,
  onCustom,
}: {
  slot: SlotKey
  account: Account
  onPick: (artifact: Artifact) => void
  onCustom: () => void
}) {
  const [tab, setTab] = useState<"bag" | "custom">("bag")
  const choices: BagArtifactItem[] = account.artifacts
    .map((artifact, index) => ({ id: `artifact-${index}`, artifact }))
    .filter(({ artifact }) => artifact.slotKey === slot)
    .sort(
      (a, b) =>
        b.artifact.rarity - a.artifact.rarity ||
        b.artifact.level - a.artifact.level ||
        lookup("artifactSets", a.artifact.setKey).name.localeCompare(
          lookup("artifactSets", b.artifact.setKey).name,
        ),
    )
  return (
    <div className="flex flex-col gap-2 rounded-[10px] border border-(--separator) bg-surface-secondary/30 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <Segmented
          label={t.artifact}
          value={tab}
          options={[
            { value: "bag", label: t.artifactBag },
            { value: "custom", label: t.artifactCustom },
          ]}
          onPick={value => setTab(value)}
        />
        <span className="text-[11px] text-muted">
          {tab === "bag" ? t.artifactBagHint : t.artifactCustomHint}
        </span>
      </div>
      {tab === "bag" ? (
        <div className="flex max-h-80 flex-col gap-1.5 overflow-y-auto pr-1">
          {choices.length === 0 ? (
            <span className="text-[12px] text-muted">{t.noArtifacts}</span>
          ) : (
            choices.map(({ id, artifact }) => {
              const set = lookup("artifactSets", artifact.setKey).name
              const main = mainStatValue(artifact.rarity, artifact.mainStatKey, artifact.level)
              const holder = holderName(artifact.location)
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onPick(cloneArtifact(artifact))}
                  className="flex items-start gap-2 rounded-[8px] border border-(--separator) bg-surface px-2.5 py-2 text-left hover:border-(--accent-text)"
                >
                  <GameIcon
                    icon={artifactIcon(artifact.setKey, slot)}
                    label={set}
                    className="size-9 flex-none rounded-[8px] text-[15px]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold text-[12px]">
                      {set} · {statName(artifact.mainStatKey)}
                      {main === undefined ? "" : ` ${formatStat(artifact.mainStatKey, main)}`}
                    </span>
                    <span className="block truncate text-[11px] text-muted">
                      {[
                        `+${artifact.level}`,
                        holder && t.heldBy(holder),
                        artifact.substats
                          .map(sub => `${statName(sub.key)} ${formatStat(sub.key, sub.value)}`)
                          .join(" / "),
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                </button>
              )
            })
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] text-muted">{t.artifactCustomHint}</span>
          <Button
            variant="outline"
            className="btn-s flex-none px-3 font-normal text-[12px]"
            onPress={onCustom}
          >
            {t.artifactCustomStart}
          </Button>
        </div>
      )}
    </div>
  )
}

/** The ↑N marker of the panel piece list: how many rolls a substat holds. */
function RollCount({ rolls }: { rolls: number }) {
  if (rolls <= 0) return null
  return (
    <Tip content={t.rollTip(rolls)} className="text-[10px] text-muted">
      <span className="tabular">↑{rolls}</span>
    </Tip>
  )
}

/** The tier buttons of one substat: 2.7 / 3.1 / 3.5 / 3.9 and so on. */
function TierButtons({
  statKey,
  selected,
  mode,
  disabled,
  rarity = 5,
  onPick,
}: {
  statKey: string
  selected?: number
  mode: "select" | "add"
  disabled?: boolean
  rarity?: number
  onPick: (tier: number) => void
}) {
  const label = (tier: number, value: string) =>
    mode === "select" ? t.tierOption(tier, value) : t.addTier(tier, value)
  const tierCount = substatTiers(rarity, statKey)?.length ?? 4
  return (
    <div className="flex flex-wrap items-center gap-1">
      {Array.from({ length: tierCount }, (_, index) => index + 1).map(tier => {
        const value = formatStat(statKey, tierValue(statKey, tier, rarity))
        const active = mode === "select" && selected === tier
        return (
          <button
            key={tier}
            type="button"
            disabled={disabled}
            title={label(tier, value)}
            aria-label={label(tier, value)}
            aria-pressed={mode === "select" ? active : undefined}
            onClick={() => onPick(tier)}
            className={cn(
              "tabular h-7 rounded-[6px] border px-1.5 text-[11px]",
              active
                ? "border-(--accent-text) bg-(--accent-soft) font-semibold text-(--accent-text)"
                : "border-border bg-surface text-muted hover:border-(--accent-text) hover:text-foreground",
              disabled && "cursor-not-allowed opacity-40 hover:border-border hover:text-muted",
            )}
          >
            {value}
          </button>
        )
      })}
    </div>
  )
}

function SubKeySelect({
  value,
  options,
  onChange,
}: {
  value: string
  options: readonly string[]
  onChange: (key: string) => void
}) {
  return (
    <LabeledSelect
      label={t.subKey}
      value={value}
      options={(options.includes(value) ? options : [value, ...options]).map(key => ({
        value: key,
        label: statName(key),
      }))}
      onChange={onChange}
      className="w-28"
    />
  )
}

/**
 * Stages a custom piece: initial substats and their tiers, then clicking the
 * four tier buttons under any substat adds an upgrade roll. Confirm is enabled
 * only once the exact upgrade count is in (4 with three initial substats, 5
 * with four).
 */
function CustomBuilder({
  slot,
  build,
  onChange,
  onConfirm,
  onCancel,
}: {
  slot: SlotKey
  build: CustomBuild
  onChange: (build: CustomBuild) => void
  onConfirm: () => void
  onCancel: () => void
}) {
  const safe = sanitizeBuild(slot, build)
  const initialKeys = safe.initial.map(roll => roll.key)
  const fourthKey = safe.initial.length === 3 ? safe.fourth?.key : undefined
  const finalKeys = [...initialKeys, ...(fourthKey ? [fourthKey] : [])]
  const required = requiredUpgrades(safe.initial.length)
  const complete = isBuildComplete(slot, safe)
  const remaining = Math.max(0, required - safe.upgrades.length)
  const upgradeCount = (key: string) => safe.upgrades.filter(roll => roll.key === key).length

  const updateInitial = (index: number, patch: Partial<Roll>) => {
    const next = safe.initial.map((roll, i) => (i === index ? { ...roll, ...patch } : roll))
    onChange({ ...safe, initial: next })
  }
  const updateFourth = (patch: Partial<Roll>) => {
    if (!safe.fourth) return
    onChange({ ...safe, fourth: { ...safe.fourth, ...patch } })
  }
  const addUpgrade = (key: string, tier: number) => {
    if (safe.upgrades.length >= required) return
    onChange({ ...safe, upgrades: [...safe.upgrades, { key, tier }] })
  }
  const upgradeChips = safe.upgrades.map((roll, index) => ({
    id: `upgrade-${index}-${roll.key}-${roll.tier}`,
    roll,
    index,
  }))

  return (
    <div className="flex flex-col gap-3 rounded-[10px] border border-(--separator) bg-surface-secondary/40 p-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[12px] font-medium">{t.customTitle}</span>
        <Segmented
          label={t.initialCount}
          value={safe.initial.length === 3 ? "3" : "4"}
          options={[
            { value: "3", label: t.initialCountOption(3) },
            { value: "4", label: t.initialCountOption(4) },
          ]}
          onPick={value => onChange(withInitialCount(slot, safe, value === "3" ? 3 : 4))}
        />
        <span
          className={cn("ml-auto text-[12px]", complete ? "text-(--accent-text)" : "text-(--warn)")}
        >
          {t.upgradeProgress(safe.upgrades.length, required)}
          {!complete && ` · ${t.upgradeNeeded(remaining)}`}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] text-muted">{t.initial}</span>
        {safe.initial.map((roll, index) => (
          <div key={roll.key} className="flex flex-wrap items-center gap-1.5">
            <SubKeySelect
              value={roll.key}
              options={SUBSTAT_KEYS.filter(
                key =>
                  key !== safe.mainStatKey &&
                  (key === roll.key ||
                    (!initialKeys.some((other, i) => i !== index && other === key) &&
                      key !== fourthKey)),
              )}
              onChange={key => updateInitial(index, { key })}
            />
            <TierButtons
              statKey={roll.key}
              selected={roll.tier}
              mode="select"
              onPick={tier => updateInitial(index, { tier })}
            />
            <RollCount rolls={1 + upgradeCount(roll.key)} />
          </div>
        ))}
        {safe.initial.length === 3 && safe.fourth && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="w-24 flex-none text-[11px] text-muted">{t.fourthSubstat}</span>
            <SubKeySelect
              value={safe.fourth.key}
              options={SUBSTAT_KEYS.filter(
                key =>
                  key === safe.fourth?.key ||
                  (key !== safe.mainStatKey && !initialKeys.includes(key)),
              )}
              onChange={key => updateFourth({ key })}
            />
            <TierButtons
              statKey={safe.fourth.key}
              selected={safe.fourth.tier}
              mode="select"
              onPick={tier => updateFourth({ tier })}
            />
            <RollCount rolls={1 + upgradeCount(safe.fourth.key)} />
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] text-muted">
          {t.upgrades} · {t.upgradeProgress(safe.upgrades.length, required)}
        </span>
        {finalKeys.map(key => {
          const chips = upgradeChips.filter(chip => chip.roll.key === key)
          return (
            <div
              key={key}
              className="flex flex-col gap-1.5 rounded-[8px] border border-(--separator) bg-surface px-2 py-1.5"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="w-24 truncate font-semibold text-[12px]">{statName(key)}</span>
                <RollCount rolls={1 + upgradeCount(key)} />
                <TierButtons
                  statKey={key}
                  mode="add"
                  disabled={safe.upgrades.length >= required}
                  onPick={tier => addUpgrade(key, tier)}
                />
              </div>
              {chips.length > 0 && (
                <div className="flex flex-wrap items-center gap-1">
                  {chips.map(chip => {
                    const value = formatStat(
                      chip.roll.key,
                      tierValue(chip.roll.key, chip.roll.tier),
                    )
                    const label = t.removeTier(chip.roll.tier, value)
                    return (
                      <button
                        key={chip.id}
                        type="button"
                        title={label}
                        aria-label={label}
                        onClick={() =>
                          onChange({
                            ...safe,
                            upgrades: safe.upgrades.filter((_, i) => i !== chip.index),
                          })
                        }
                        className="tabular flex h-6 items-center gap-1 rounded-full border border-(--separator) bg-surface-secondary px-1.5 text-[11px] text-muted hover:border-(--err) hover:text-(--err)"
                      >
                        {value}
                        <X aria-hidden className="size-2.5" />
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button
          variant="ghost"
          className="btn-s flex-none px-3 font-normal text-[12px] text-muted"
          onPress={onCancel}
        >
          {t.cancel}
        </Button>
        <Button
          variant="outline"
          className="btn-s flex-none px-4 font-normal text-[12px]"
          isDisabled={!complete}
          onPress={onConfirm}
        >
          {t.confirm}
        </Button>
      </div>
    </div>
  )
}

/** Direct substat edits of the piece in a slot, capped at the level's upgrade count. */
function SubstatEditor({
  artifact,
  onChange,
}: {
  artifact: Artifact
  onChange: (artifact: Artifact) => void
}) {
  const budget = artifactRollBudget(artifact)
  const canAdd =
    artifact.substats.length < MAX_SUBSTATS &&
    budget.canAdd &&
    SUBSTAT_KEYS.some(
      key =>
        key !== artifact.mainStatKey && !artifact.substats.some(substat => substat.key === key),
    )
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[12px] text-muted">
          {t.substats} · {t.upgradeProgress(budget.upgradesUsed, budget.maxUpgrades)}
        </span>
        <span className="text-[11px] text-muted">{t.directHint}</span>
      </div>
      {artifact.substats.length === 0 && (
        <span className="text-[12px] text-muted">{t.noSubstat}</span>
      )}
      {artifact.substats.map((substat, index) => (
        <SubstatRow
          key={substat.key}
          artifact={artifact}
          index={index}
          canAddRoll={budget.canAdd}
          onChange={onChange}
        />
      ))}
      <div>
        <Button
          variant="outline"
          className="btn-s flex-none px-3 font-normal text-[12px]"
          isDisabled={!canAdd}
          onPress={() => onChange(addSubstat(artifact))}
        >
          {t.addSubstat}
        </Button>
      </div>
    </div>
  )
}

function SubstatRow({
  artifact,
  index,
  canAddRoll,
  onChange,
}: {
  artifact: Artifact
  index: number
  canAddRoll: boolean
  onChange: (artifact: Artifact) => void
}) {
  const substat = artifact.substats[index]
  if (!substat) return null
  const options = SUBSTAT_KEYS.filter(
    key =>
      key === substat.key ||
      (key !== artifact.mainStatKey &&
        !artifact.substats.some((other, i) => i !== index && other.key === key)),
  )
  const rolls = splitRolls(substat.key, substat.value, artifact.rarity)
  const seen = new Map<number, number>()
  const chips = rolls.map(roll => {
    const count = (seen.get(roll.tier) ?? 0) + 1
    seen.set(roll.tier, count)
    return { ...roll, id: `${roll.tier}-${count}` }
  })
  return (
    <div className="flex flex-col gap-1.5 rounded-[8px] border border-(--separator) bg-surface px-2 py-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <SubKeySelect
          value={substat.key}
          options={options}
          onChange={key => onChange(withSubstatKey(artifact, index, key))}
        />
        <span className="tabular w-16 text-right font-semibold text-[12px]">
          {formatStat(substat.key, substat.value)}
        </span>
        <RollCount rolls={rolls.length} />
        <TierButtons
          statKey={substat.key}
          mode="add"
          disabled={!canAddRoll}
          rarity={artifact.rarity}
          onPick={tier => onChange(addSubstatRoll(artifact, index, tier))}
        />
        <Button
          variant="ghost"
          isIconOnly
          aria-label={t.removeSubstat}
          onPress={() => onChange(removeSubstat(artifact, index))}
          className="btn-xs min-w-0 flex-none text-muted hover:text-(--err)"
        >
          <X aria-hidden className="size-3.5" />
        </Button>
      </div>
      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1">
          {chips.map(chip => {
            const value = formatStat(chip.key, tierValue(chip.key, chip.tier, artifact.rarity))
            const label = t.removeTier(chip.tier, value)
            return (
              <button
                key={chip.id}
                type="button"
                title={label}
                aria-label={label}
                onClick={() => onChange(removeSubstatRoll(artifact, index, chip.tier))}
                className="tabular flex h-6 items-center gap-1 rounded-full border border-(--separator) bg-surface-secondary px-1.5 text-[11px] text-muted hover:border-(--err) hover:text-(--err)"
              >
                {value}
                <X aria-hidden className="size-2.5" />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
