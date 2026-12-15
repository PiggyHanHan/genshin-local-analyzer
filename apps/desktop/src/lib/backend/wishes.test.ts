// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { describe, expect, it } from "vitest"
import { BackendError } from "./shared"
import { parseStoredWishes } from "./wishes"

const ordinary = ["9007199254740993", 301, 11301, 1, ""]
const ugc = ["9007199254740995", 1000, 200001, 2, 4, ""]

describe("stored wish records", () => {
  it("reads the records and Miliastra Wonderland's without a last-read time", () => {
    const parsed = parseStoredWishes(JSON.stringify({ records: [ordinary], ugc: [ugc] }))
    expect(parsed).toEqual({
      records: [{ id: ordinary[0], gachaType: 301, itemId: 11301, time: 1, name: "" }],
      ugc: [{ id: ugc[0], op: 1000, itemId: 200001, time: 2, rank: 4, name: "" }],
    })
  })

  it("treats missing Miliastra Wonderland's records as none", () => {
    expect(parseStoredWishes(JSON.stringify({ records: [] }))).toEqual({ records: [], ugc: [] })
  })

  it("rejects a malformed record", () => {
    expect(() => parseStoredWishes(JSON.stringify({ records: [[]] }))).toThrow(BackendError)
    expect(() => parseStoredWishes(JSON.stringify({ ugc: [] }))).toThrow(BackendError)
  })
})
