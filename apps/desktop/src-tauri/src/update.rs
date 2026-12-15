// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

//! What the app still needs from its former updater: its build metadata and
//! the way it restarts itself with arguments. This fork checks for no
//! updates and never downloads any: it is a local tool.

use std::ffi::OsString;
use std::process::Command;
use std::sync::mpsc;

use serde::Serialize;
use tauri::{AppHandle, State};

use crate::portable;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    version: String,
    portable: bool,
    updates_enabled: bool,
    /// Whether an update is downloaded and put in place on restart, rather
    /// than only pointing to the download page.
    updates_in_place: bool,
    /// Whether this is a test build: one made with its own identifier, so
    /// its data stays apart from the release's.
    test_build: bool,
}

/// The release's identifier, as in tauri.conf.json.
const RELEASE_IDENTIFIER: &str = "io.github.piggyhanhan.wangsheng";

/// Another identifier than the release's makes a test build, except the dev
/// branch's (".dev"), which has its own badge.
pub fn is_test_build(identifier: &str) -> bool {
    identifier != RELEASE_IDENTIFIER && !identifier.ends_with(".dev")
}

#[tauri::command]
pub fn app_info(app: AppHandle, mode: State<'_, portable::Mode>) -> AppInfo {
    AppInfo {
        version: app.package_info().version.to_string(),
        portable: mode.portable,
        // This fork has no update feed: checks and downloads are removed.
        updates_enabled: false,
        updates_in_place: false,
        test_build: is_test_build(&app.config().identifier),
    }
}

/// Starts the program again with `args` and exits this one; stays when the
/// new one cannot be started.
pub fn relaunch(app: &AppHandle, args: &[OsString]) -> std::io::Result<()> {
    let exe = std::env::current_exe()?;
    // Released first, or the new program finds this one's single-instance
    // lock, hands over its arguments and exits. The lock is a mutex and a
    // window that only the main thread, which made them, can release, and
    // commands run elsewhere.
    let (released, wait) = mpsc::channel();
    let handle = app.clone();
    let queued = app.run_on_main_thread(move || {
        tauri_plugin_single_instance::destroy(&handle);
        let _ = released.send(());
    });
    if queued.is_err() || wait.recv().is_err() {
        tracing::warn!("the single-instance lock was not released");
    }
    Command::new(&exe).args(args).spawn()?;
    app.exit(0);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn only_another_identifier_than_the_releases_makes_a_test_build() {
        assert!(!is_test_build("io.github.piggyhanhan.wangsheng"));
        assert!(is_test_build("io.github.piggyhanhan.wangsheng.v02test"));
        assert!(!is_test_build("io.github.piggyhanhan.wangsheng.dev"));
    }
}
