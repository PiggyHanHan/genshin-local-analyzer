// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { X } from "lucide-react"
import { useCallback, useMemo, useState } from "react"
import { summarizeUgc, ugcPoolOf } from "@/domain/ugcWishes"
import {
  POOLS,
  type PoolKey,
  type PoolSummary,
  pullsByPool,
  type WishRecord,
} from "@/domain/wishes"
import { text } from "@/i18n"
import { toBackendError } from "@/lib/backend"
import { revealFile } from "@/lib/backend/wishes"
import { cn } from "@/lib/cn"
import { shownUid } from "@/lib/format"
import { useAppearanceStore } from "@/stores/appearanceStore"
import { useWishStore, type WishNotice } from "@/stores/wishStore"
import { FullRecords } from "./FullRecords"
import { poolHidden } from "./items"
import { PoolDeck } from "./PoolDeck"
import { PoolDisplay } from "./PoolDisplay"
import { type CardKey, poolCard, ugcCard } from "./poolCards"

const t = text.wishes

type Props = {
  uid: number
  name: string
  records: readonly WishRecord[]
  pools: readonly PoolSummary[]
}

/** The records: each pool's card in a stack, with the view's buttons above them. */
export function RecordsView({ uid, name, records, pools }: Props) {
  const hideEmpty = useWishStore(s => s.hideEmpty)
  const hideNovice = useWishStore(s => s.hideNovice)
  const ugc = useWishStore(s => s.ugc)
  const [full, setFull] = useState<PoolKey | "all" | null>(null)
  const shown = pools.filter(pool => !poolHidden(pool, hideEmpty, hideNovice))
  const cards = useMemo(() => {
    const pulls = pullsByPool(records)
    const genshin = pools
      .filter(pool => !poolHidden(pool, hideEmpty, hideNovice))
      .map(pool => poolCard(pool, pulls[pool.key]))
    if (ugc.length === 0) return genshin
    const odes = summarizeUgc(ugc).map(pool =>
      ugcCard(
        pool,
        ugc.filter(record => ugcPoolOf(record.op) === pool.key),
      ),
    )
    return [...genshin, ...odes]
  }, [records, pools, hideEmpty, hideNovice, ugc])
  const onFull = useCallback((key: CardKey) => {
    const pool = POOLS.find(p => p === key)
    if (pool) setFull(pool)
  }, [])
  return (
    <>
      <NoticeBar uid={uid} />
      <PoolDeck
        cards={cards}
        onFull={onFull}
        tools={<PoolDisplay pools={pools} uid={uid} name={name} records={records} />}
      />
      <FullRecords
        pool={full}
        name={name}
        records={records}
        shown={shown.map(pool => pool.key)}
        onPool={setFull}
        onClose={() => setFull(null)}
      />
    </>
  )
}

export function NoticeBar({ uid }: { uid: number }) {
  const notice = useWishStore(s => s.notice)
  const masked = useAppearanceStore(s => s.maskUid)
  if (!notice) return null
  const lines = noticeLines(notice, uid, masked)
  return (
    <div
      role="status"
      className="glass flex items-center gap-2.5 rounded-[10px] border border-border bg-surface py-2 pr-2 pl-3.5 text-[13px]"
    >
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        {lines.map((line, index) => (
          <span key={line} className={cn(index > 0 && "text-[12px] text-muted")}>
            {line}
          </span>
        ))}
      </span>
      {notice.kind === "export" && (
        <button
          type="button"
          onClick={() => void revealFile(notice.path).catch(() => {})}
          className={NOTICE_BUTTON}
        >
          {t.notice.reveal}
        </button>
      )}
      {notice.kind === "import" && notice.misfiled > 0 && <FixButton />}
      <button
        type="button"
        aria-label={t.notice.close}
        onClick={() => useWishStore.getState().setNotice(null)}
        className="flex size-7 flex-none cursor-pointer items-center justify-center rounded-[6px] text-muted hover:bg-default/60"
      >
        <X aria-hidden size={15} />
      </button>
    </div>
  )
}

const NOTICE_BUTTON =
  "h-8 flex-none cursor-pointer rounded-[8px] border border-border px-3 text-[12px] hover:bg-default/60 disabled:cursor-default disabled:opacity-60"

/** Moves the records the import found on the wrong character banner to the right one. */
function FixButton() {
  const [busy, setBusy] = useState(false)
  const fix = async () => {
    setBusy(true)
    const store = useWishStore.getState()
    try {
      store.setNotice({ kind: "refiled", count: await store.refile() })
    } catch (error) {
      store.setNotice({
        kind: "error",
        message: text.withReason(t.notice.refileFailed, toBackendError(error).message),
      })
    } finally {
      setBusy(false)
    }
  }
  return (
    <button type="button" disabled={busy} onClick={() => void fix()} className={NOTICE_BUTTON}>
      {t.notice.fix}
    </button>
  )
}

function noticeLines(notice: WishNotice, uid: number, masked: boolean): string[] {
  switch (notice.kind) {
    case "import": {
      const lines: string[] = []
      for (const result of notice.results) {
        const ugc = result.ugcAdded + result.ugcKnown
        if (result.uid !== uid) {
          lines.push(
            t.notice.importedOther(shownUid(result.uid, masked), result.added + result.ugcAdded),
          )
          continue
        }
        if (ugc > 0) lines.unshift(t.notice.importedUgc(result.ugcAdded, result.ugcKnown))
        // A file of Miliastra Wonderland's records alone has no line of its own.
        if (result.added + result.known > 0 || ugc === 0) {
          lines.unshift(t.notice.imported(result.added, result.known))
        }
      }
      const unknown = notice.results.reduce((sum, r) => sum + r.unknownItems, 0)
      const otherBanners = notice.results.reduce((sum, r) => sum + r.otherBanners, 0)
      const unreadable = notice.results.reduce((sum, r) => sum + r.unreadable, 0)
      if (unknown > 0) lines.push(t.notice.unknownItems(unknown))
      if (otherBanners > 0) lines.push(t.notice.otherBanners(otherBanners))
      if (unreadable > 0) lines.push(t.notice.unreadable(unreadable))
      if (notice.results.some(r => r.gap)) lines.push(t.notice.gap)
      if (notice.misfiled > 0) lines.push(t.notice.misfiled(notice.misfiled))
      return lines
    }
    case "refiled":
      return [t.notice.refiled(notice.count)]
    case "export": {
      const file = notice.path.split(/[\\/]/).at(-1) ?? notice.path
      return [t.notice.exported(notice.count, file)]
    }
    case "error":
      return [notice.message]
  }
}
