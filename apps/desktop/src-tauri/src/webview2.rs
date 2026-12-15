// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

//! Checking the WebView2 runtime. The installer handles a missing one itself,
//! but the portable build can land on an older Windows 10 without it; and a
//! runtime whose updates were stopped (one PC's stayed at 100, 2026-12-02)
//! shows only the page's background.
//!
//! The check runs before Tauri starts, so the user sees our message instead
//! of Tauri's own English error. This fork downloads nothing: when the
//! runtime is missing or too old the app says so, with the download link,
//! and quits.

use crate::{text, win};

/// The oldest runtime the page runs on: Tailwind 4 needs Chromium 111, and the linear() easing of the springs needs 113.
const MIN_MAJOR: u32 = 113;

/// False when the app has to quit: the runtime is missing or too old, which
/// is shown with the download link.
pub fn check() -> bool {
    let text = text::text();
    let message = match tauri::webview_version() {
        Ok(version) if major(&version).is_none_or(|major| major >= MIN_MAJOR) => return true,
        Ok(version) => text.webview2_outdated.replace("{version}", &version),
        Err(_) => text.webview2_ask.to_owned(),
    };
    win::error_box(
        text.app_name,
        &format!("{message}\n{}", text.webview2_manual),
    );
    false
}

/// The major version of a runtime version such as `100.0.1185.36`.
fn major(version: &str) -> Option<u32> {
    version.split('.').next()?.parse().ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_runtime_version_is_read_by_its_major_number() {
        assert_eq!(major("100.0.1185.36"), Some(100));
        assert_eq!(major("142.0.3595.53"), Some(142));
        assert_eq!(major("beta"), None);
    }
}
