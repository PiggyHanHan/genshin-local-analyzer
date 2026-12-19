// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

// The small part of miao-plugin's helpers its damage rules import. The rules use Format.percent
// in a few places and lodash.forEach in one; everything else they need is plain JavaScript.

import { elementKey, elementName } from "./elements"

function number(value: unknown) {
  return Number(value)
}

function comma(value: unknown, fix = 0) {
  return number(value).toLocaleString("en-US", {
    minimumFractionDigits: fix,
    maximumFractionDigits: fix,
  })
}

export const Format = {
  comma,
  int: (value: unknown) => Number.parseInt(String(value), 10),
  pct: (value: unknown, fix = 1) => `${number(value).toFixed(fix)}%`,
  percent: (value: unknown, fix = 1) => `${(number(value) * 100).toFixed(fix)}%`,
  elem: (value: string | undefined, fallback = "") => elementKey(value) ?? fallback,
  elemName: (value: string | undefined, fallback = "") => elementName(value, fallback),
  isElem: (value: string | undefined) => elementKey(value) !== undefined,
  sameElem: (left: string | undefined, right: string | undefined) => {
    const a = elementKey(left)
    return a !== undefined && a === elementKey(right)
  },
}

function forEach(collection: unknown, iteratee: (value: unknown, key: string | number) => unknown) {
  if (collection === null || collection === undefined) return
  if (typeof collection === "string") {
    for (const [index, value] of [...collection].entries()) iteratee(value, index)
    return
  }
  if (Array.isArray(collection)) {
    for (const [index, value] of collection.entries()) iteratee(value, index)
    return
  }
  if (typeof collection === "object") {
    for (const [key, value] of Object.entries(collection as Record<string, unknown>)) {
      iteratee(value, key)
    }
  }
}

export const lodash = { forEach }
