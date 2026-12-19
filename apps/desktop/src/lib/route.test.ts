// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it, vi } from "vitest"

// The module reads the hash and listens for changes when loaded; tests run without a window.
vi.stubGlobal("location", { hash: "" })
vi.stubGlobal("addEventListener", () => {})
const { parseRoute } = await import("./route")

describe("parseRoute", () => {
  it("reads the page and what it shows", () => {
    expect(parseRoute("#/overview")).toEqual({ page: "overview" })
    expect(parseRoute("#/characters/FakeHero")).toEqual({ page: "characters", param: "FakeHero" })
    expect(parseRoute("#/characters/Caf%C3%A9")).toEqual({ page: "characters", param: "Café" })
  })

  it("reads a section and an entry inside it", () => {
    expect(parseRoute("#/wiki")).toEqual({ page: "wiki" })
    expect(parseRoute("#/wiki/characters")).toEqual({ page: "wiki", param: "characters" })
    expect(parseRoute("#/wiki/characters/hutao")).toEqual({
      page: "wiki",
      param: "characters",
      sub: "hutao",
    })
    expect(parseRoute("#/wiki/weapons/Engulfing%20Lightning")).toEqual({
      page: "wiki",
      param: "weapons",
      sub: "Engulfing Lightning",
    })
  })

  it("falls back to home, and to the page itself on a bad escape", () => {
    expect(parseRoute("")).toEqual({ page: "home" })
    expect(parseRoute("#/nowhere")).toEqual({ page: "home" })
    expect(parseRoute("#/characters/%E6")).toEqual({ page: "characters" })
    expect(parseRoute("#/wiki/characters/%E6")).toEqual({ page: "wiki", param: "characters" })
  })
})
