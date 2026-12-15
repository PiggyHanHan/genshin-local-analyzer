// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

import { create } from "zustand"
import { type AppInfo, getAppInfo, toBackendError } from "@/lib/backend"

type AppInfoState = {
  info: AppInfo | null
  loadError: string | null
  load: () => Promise<void>
}

/** The app's version and build mode, read once at startup from the Rust side. */
export const useAppInfoStore = create<AppInfoState>(set => ({
  info: null,
  loadError: null,
  async load() {
    try {
      set({ info: await getAppInfo(), loadError: null })
    } catch (error) {
      set({ loadError: toBackendError(error).message })
    }
  },
}))
