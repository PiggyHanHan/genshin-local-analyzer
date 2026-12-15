// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { ExternalLink } from "lucide-react"
import { useEffect } from "react"
import { text } from "@/i18n"
import { type CaptureMethod, openNpcapPage } from "@/lib/backend/sync"
import { useCaptureMethodStore } from "@/stores/captureMethodStore"
import { Row, Segments } from "./parts"

const t = text.settings

const METHODS: readonly CaptureMethod[] = ["auto", "pktmon", "compatible", "npcap"]
const OPTIONS = METHODS.map(value => ({ value, label: t.captureMethods[value] }))

/** How the sync helper captures, and a pointer to Npcap's download when it is picked. */
export function CaptureMethodRows() {
  const method = useCaptureMethodStore(s => s.method)
  const error = useCaptureMethodStore(s => s.error)
  useEffect(() => {
    void useCaptureMethodStore.getState().load()
  }, [])
  return (
    <>
      <Segments
        label={t.captureMethod}
        value={method ?? "auto"}
        options={OPTIONS}
        onPick={picked => void useCaptureMethodStore.getState().setMethod(picked)}
        hint={
          error
            ? text.withReason(t.saveFailed, error)
            : `${t.captureMethodHints[method ?? "auto"]}${t.captureMethodNote}`
        }
        disabledHint={method === null && !error ? t.captureMethodHints.auto : undefined}
      />
      {method === "npcap" && <NpcapRow />}
    </>
  )
}

function NpcapRow() {
  const installed = useCaptureMethodStore(s => s.npcapInstalled)
  // Notices an install done by hand from npcap.com.
  useEffect(() => {
    if (installed) return
    const timer = window.setInterval(() => void useCaptureMethodStore.getState().recheck(), 3000)
    return () => window.clearInterval(timer)
  }, [installed])
  return (
    <Row
      title={t.npcap}
      hint={t.npcapHint}
      detail={
        installed ? (
          t.npcapInstalled
        ) : (
          <span className="block">
            {t.npcapMissing}
            <button
              type="button"
              onClick={() => void openNpcapPage().catch(() => {})}
              className="ml-1 inline-flex cursor-pointer items-center gap-1 text-(--accent-text) hover:underline"
            >
              {t.npcapOpenPage}
              <ExternalLink aria-hidden className="size-3" />
            </button>
          </span>
        )
      }
    />
  )
}
