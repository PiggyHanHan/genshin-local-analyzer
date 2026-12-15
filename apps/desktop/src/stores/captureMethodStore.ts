// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { create } from "zustand"
import { toBackendError } from "@/lib/backend"
import {
  type CaptureMethod,
  checkNpcap,
  getSyncSettings,
  setCaptureMethod,
} from "@/lib/backend/sync"

type CaptureMethodState = {
  /** Null until read. */
  method: CaptureMethod | null
  npcapInstalled: boolean
  /** Why the setting could not be read or saved. */
  error: string | null
  load: () => Promise<void>
  setMethod: (method: CaptureMethod) => Promise<void>
  /** Looks again whether Npcap is installed, as when the player installs it by hand. */
  recheck: () => Promise<void>
}

export const useCaptureMethodStore = create<CaptureMethodState>((set, get) => ({
  method: null,
  npcapInstalled: false,
  error: null,

  async load() {
    try {
      const settings = await getSyncSettings()
      set({ method: settings.captureMethod, npcapInstalled: settings.npcapInstalled, error: null })
    } catch (error) {
      set({ error: toBackendError(error).message })
    }
  },

  async setMethod(method) {
    const before = get().method
    set({ method, error: null })
    try {
      await setCaptureMethod(method)
    } catch (error) {
      set({ method: before, error: toBackendError(error).message })
    }
  },

  async recheck() {
    try {
      if (await checkNpcap()) set({ npcapInstalled: true })
    } catch {
      // Looked at again on the next round.
    }
  },
}))
