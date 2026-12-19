// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { useSyncExternalStore } from "react"

/** The page lives in the URL hash: #/home, #/overview, #/characters/<key>, #/collection/<part>, #/wishes/<view>, #/planner, #/settings. */
export const PAGE_KEYS = [
  "home",
  "overview",
  "characters",
  "weapons",
  "artifacts",
  "materials",
  "collection",
  "wishes",
  "planner",
  "wiki",
  "settings",
  "about",
] as const
export type PageKey = (typeof PAGE_KEYS)[number]

/**
 * A page and what it shows inside, such as the character a detail page is
 * about. `sub` is the third part, for a page with sections inside sections
 * such as #/wiki/characters/<key>.
 */
export type Route = { page: PageKey; param?: string; sub?: string }

export function isPageKey(value: string): value is PageKey {
  return PAGE_KEYS.some(key => key === value)
}

export function parseRoute(hash: string): Route {
  const [page = "", param, sub] = hash.replace(/^#\/?/, "").split("/")
  if (!isPageKey(page)) return { page: "home" }
  if (!param) return { page }
  let decoded: string
  try {
    decoded = decodeURIComponent(param)
  } catch {
    // A malformed escape: show the page itself.
    return { page }
  }
  const route: Route = { page, param: decoded }
  if (!sub) return route
  try {
    route.sub = decodeURIComponent(sub)
  } catch {
    // A malformed escape in the third part: show the page section.
  }
  return route
}

let current = parseRoute(location.hash)
const listeners = new Set<() => void>()

addEventListener("hashchange", () => {
  const next = parseRoute(location.hash)
  if (next.page !== current.page || next.param !== current.param || next.sub !== current.sub) {
    current = next
    for (const listener of listeners) listener()
  }
})

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  return () => {
    listeners.delete(onChange)
  }
}

export function useRoute() {
  return useSyncExternalStore(subscribe, () => current)
}

export function usePage() {
  return useRoute().page
}

/** Shows another page, through the hashchange above. */
export function navigate(page: PageKey, param?: string, sub?: string) {
  const parts: string[] = [page]
  if (param !== undefined) parts.push(encodeURIComponent(param))
  if (param !== undefined && sub !== undefined) parts.push(encodeURIComponent(sub))
  location.hash = `#/${parts.join("/")}`
}
