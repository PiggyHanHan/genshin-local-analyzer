// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { Panel } from "@/components/Panel"
import { text } from "@/i18n"
import { ImportButton } from "./ImportExport"

const t = text.wishes

/** An account without records: import one from a file. */
export function EmptyWishes({ uid }: { uid: number }) {
  return (
    <div className="flex flex-col gap-3">
      <Panel>
        <h2 className="font-semibold text-[15px]">{t.empty.importTitle}</h2>
        <p className="text-[13px] leading-[1.6]">{t.empty.importBody}</p>
        <span className="mt-auto self-start">
          <ImportButton uid={uid} primary />
        </span>
      </Panel>
      <p className="text-[12px] text-muted">{t.empty.footnote}</p>
    </div>
  )
}
