// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { ChevronLeft } from "lucide-react"
import { Notice } from "@/components/Notice"
import type { WikiSection } from "@/features/wiki/section"
import { text } from "@/i18n"
import { navigate } from "@/lib/route"

/** The way back to a wiki list and the entry's name on the left. */
export function WikiDetailHeader({ section, name }: { section: WikiSection; name?: string }) {
  return (
    <nav aria-label={text.wiki.where} className="flex items-center gap-1.5 text-sm">
      <button
        type="button"
        onClick={() => navigate("wiki", section)}
        className="flex h-8 cursor-pointer items-center gap-1 rounded-[8px] pr-2 pl-1 text-muted transition-colors duration-150 hover:bg-default/60 hover:text-foreground motion-reduce:transition-none"
      >
        <ChevronLeft aria-hidden className="size-4" />
        {text.wiki.back[section]}
      </button>
      {name !== undefined && (
        <>
          <span aria-hidden className="text-muted">
            /
          </span>
          <span aria-current="page" className="font-semibold">
            {name}
          </span>
        </>
      )}
    </nav>
  )
}

/** A wiki entry the bundled data does not have. */
export function WikiNotFound({ section, id }: { section: WikiSection; id: string }) {
  return (
    <>
      <WikiDetailHeader section={section} />
      <Notice title={text.wiki.notFound(id)} />
    </>
  )
}
