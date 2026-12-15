// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

//! Npcap for the player who picks it: this fork downloads nothing, so the
//! app only opens npcap.com's download page for them to install it by hand,
//! and checks whether it is installed now.

use serde::Serialize;

use super::backend::npcap_installed;
use super::service::AutoSync;

/// Where the player downloads Npcap.
const DOWNLOAD_PAGE: &str = "https://npcap.com/#download";

#[derive(Debug, Serialize)]
#[serde(tag = "kind", content = "message", rename_all = "camelCase")]
pub enum NpcapError {
    Failed(String),
}

#[tauri::command]
pub fn open_npcap_page() -> Result<(), NpcapError> {
    tauri_plugin_opener::open_url(DOWNLOAD_PAGE, None::<&str>)
        .map_err(|err| NpcapError::Failed(err.to_string()))
}

/// Whether Npcap is installed now; when it is, a failed capture retries.
#[tauri::command]
pub fn check_npcap(sync: tauri::State<'_, AutoSync>) -> bool {
    let installed = npcap_installed();
    if installed {
        sync.npcap_installed();
    }
    installed
}
