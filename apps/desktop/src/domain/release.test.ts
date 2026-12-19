// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import { compareRelease, releaseOrder } from "./release"

describe("releaseOrder", () => {
  it("reads a version, a timestamp and nothing else", () => {
    expect(releaseOrder("7.3")).toBe(7003)
    expect(releaseOrder("10.0")).toBe(10000)
    expect(releaseOrder(1_700_000_000_000)).toBe(1_700_000_000_000)
    expect(releaseOrder("7.3.1")).toBeUndefined()
    expect(releaseOrder("Luna I")).toBeUndefined()
    expect(releaseOrder(undefined)).toBeUndefined()
  })
})

describe("compareRelease", () => {
  it("puts newer first and items without a release last", () => {
    expect(compareRelease("7.3", "7.2")).toBeLessThan(0)
    expect(compareRelease("7.2", "7.3")).toBeGreaterThan(0)
    expect(compareRelease("7.3", "7.3")).toBe(0)
    expect(compareRelease("7.3", undefined)).toBeLessThan(0)
    expect(compareRelease(undefined, "7.3")).toBeGreaterThan(0)
    expect(compareRelease(undefined, undefined)).toBe(0)
  })
})
