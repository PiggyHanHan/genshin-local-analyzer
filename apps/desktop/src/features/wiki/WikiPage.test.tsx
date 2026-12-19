// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { weaponWiki } from "@/domain/wiki/weapon"
import { text } from "@/i18n"

// The page reads its section and entry from the route.
vi.mock("@/lib/route", () => ({
  navigate: () => {},
  usePage: () => "wiki",
  useRoute: () => ({ page: "wiki", param: "weapons", sub: "EngulfingLightning" }),
}))

const { WikiPage } = await import("./WikiPage")

describe("WikiPage", () => {
  it("shows the three sections and opens the entry a deep link names", () => {
    const html = renderToStaticMarkup(<WikiPage />)
    expect(html).toContain(text.wiki.title)
    expect(html).toContain(text.wiki.tabs.characters)
    expect(html).toContain(text.wiki.tabs.weapons)
    expect(html).toContain(text.wiki.tabs.artifacts)
    expect(html).toContain(weaponWiki("EngulfingLightning")?.name)
    expect(html).toContain(text.wiki.weapon.passive)
  })
})
