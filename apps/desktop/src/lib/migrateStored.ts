// SPDX-License-Identifier: MIT
// Copyright (c) 2026 PiggyHanHan

/**
 * Copies UI preferences saved by upstream Moongazer (`moongazer:*`) to this
 * fork's prefix (`wangsheng:*`). Imported first in main.tsx, before the
 * language and stores read localStorage.
 */
try {
  const legacy: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (key?.startsWith("moongazer:")) legacy.push(key)
  }
  for (const key of legacy) {
    const value = localStorage.getItem(key)
    const next = `wangsheng:${key.slice("moongazer:".length)}`
    if (value !== null && localStorage.getItem(next) === null) {
      localStorage.setItem(next, value)
    }
  }
} catch {
  // Storage unavailable: defaults apply, as on a first run.
}
