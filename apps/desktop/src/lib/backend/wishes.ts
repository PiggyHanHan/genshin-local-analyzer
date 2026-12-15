// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

/** The wish history's commands and events. */

import type { UgcRecord } from "@/domain/ugcWishes"
import type { WishRecord } from "@/domain/wishes"
import { call, isNumber, isRecord, protocolError } from "@/lib/backend/shared"

/** The records as stored; the store gives each its rank. */
export type StoredWishes = {
  records: Omit<WishRecord, "rank">[]
  /** Miliastra Wonderland's; the store gives the unranked their rank. */
  ugc: UgcRecord[]
}
export type FileAccount = { uid: number; records: number }
export type WishImport = {
  uid: number
  added: number
  known: number
  /** Miliastra Wonderland's records new to the account, and those it had. */
  ugcAdded: number
  ugcKnown: number
  unknownItems: number
  otherBanners: number
  unreadable: number
  gap: boolean
}
export function parseStoredWishes(text: unknown): StoredWishes {
  if (typeof text !== "string") throw protocolError("wish records")
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    throw protocolError("wish records")
  }
  if (!isRecord(value) || !Array.isArray(value.records)) {
    throw protocolError("wish records")
  }
  const records = value.records.map(row => {
    if (!Array.isArray(row)) throw protocolError("wish record")
    const [id, gachaType, itemId, time, name] = row
    if (
      typeof id !== "string" ||
      !isNumber(gachaType) ||
      !isNumber(itemId) ||
      !isNumber(time) ||
      typeof name !== "string"
    ) {
      throw protocolError("wish record")
    }
    return { id, gachaType, itemId, time, name }
  })
  const ugc = (Array.isArray(value.ugc) ? value.ugc : []).map(row => {
    if (!Array.isArray(row)) throw protocolError("wish record")
    const [id, op, itemId, time, rank, name] = row
    if (
      typeof id !== "string" ||
      !isNumber(op) ||
      !isNumber(itemId) ||
      !isNumber(time) ||
      !isNumber(rank) ||
      typeof name !== "string"
    ) {
      throw protocolError("wish record")
    }
    return { id, op, itemId, time, rank, name }
  })
  return { records, ugc }
}

function parseFileAccounts(value: unknown): FileAccount[] {
  if (!Array.isArray(value)) throw protocolError("wish file")
  return value.map(item => {
    if (isRecord(item) && isNumber(item.uid) && isNumber(item.records)) {
      return { uid: item.uid, records: item.records }
    }
    throw protocolError("wish file")
  })
}

function parseImports(value: unknown): WishImport[] {
  if (!Array.isArray(value)) throw protocolError("wish import")
  return value.map(item => {
    if (
      isRecord(item) &&
      isNumber(item.uid) &&
      isNumber(item.added) &&
      isNumber(item.known) &&
      isNumber(item.ugcAdded) &&
      isNumber(item.ugcKnown) &&
      isNumber(item.unknownItems) &&
      isNumber(item.otherBanners) &&
      isNumber(item.unreadable) &&
      typeof item.gap === "boolean"
    ) {
      return {
        uid: item.uid,
        added: item.added,
        known: item.known,
        ugcAdded: item.ugcAdded,
        ugcKnown: item.ugcKnown,
        unknownItems: item.unknownItems,
        otherBanners: item.otherBanners,
        unreadable: item.unreadable,
        gap: item.gap,
      }
    }
    throw protocolError("wish import")
  })
}

export async function getWishes(uid: number) {
  return parseStoredWishes(await call("wish_records", { uid }))
}

export async function getWishUids(): Promise<number[]> {
  const value = await call("wish_uids")
  if (Array.isArray(value) && value.every(uid => Number.isSafeInteger(uid) && uid > 0)) {
    return value
  }
  throw protocolError("wish account list")
}

export type ArchiveDeleteResult = "deleted" | "changed" | "reading"

/** A compare-and-delete of the exact local records the user reviewed, never cloud data. */
export async function deleteWishArchive(
  uid: number,
  ordinary: string[],
  ugc: string[],
): Promise<ArchiveDeleteResult> {
  const result = await call("delete_wish_archive", { uid, ordinary, ugc })
  if (result === "deleted" || result === "changed" || result === "reading") return result
  throw protocolError("deleted wish archive")
}

/** Moves the account's records `ids` from the character event's first banner (301) to its second (400). */
export async function refileWishes(uid: number, ids: string[]) {
  const moved = await call("refile_wishes", { uid, ids })
  if (!isNumber(moved)) throw protocolError("refiled wishes")
  return moved
}

/**
 * Asks for a UIGF file: its text and accounts, null when the user cancels.
 * Fails with `read`, `notJson`, `notUigf` or `oldVersion`.
 */
export async function readWishFile(): Promise<{ text: string; accounts: FileAccount[] } | null> {
  const value = await call("read_wish_file")
  if (value === null) return null
  if (isRecord(value) && typeof value.text === "string") {
    return { text: value.text, accounts: parseFileAccounts(value.accounts) }
  }
  throw protocolError("wish file")
}

export async function importWishFile(text: string, uids: number[]) {
  return parseImports(await call("import_wish_file", { text, uids }))
}

/**
 * Writes the account's UIGF file where the user picks: where, and how many
 * records it holds; null when they cancel. `items`: each item's name and type
 * in `lang`, and rank, by item id.
 */
export async function exportWishFile(
  uid: number,
  items: Record<number, [string, string, number]>,
  ugcRanks: Record<number, number>,
  lang: string,
  fileName: string,
): Promise<{ path: string; count: number } | null> {
  const value = await call("export_wish_file", { uid, items, ugcRanks, lang, fileName })
  if (value === null) return null
  if (isRecord(value) && typeof value.path === "string" && isNumber(value.count)) {
    return { path: value.path, count: value.count }
  }
  throw protocolError("wish export")
}

export async function revealFile(path: string) {
  await call("reveal_file", { path })
}

export async function openUigf() {
  await call("open_uigf")
}
