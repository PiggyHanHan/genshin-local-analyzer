// SPDX-License-Identifier: MIT
// Copyright (c) 2026 Capybara_sea

//! Portable mode: a `portable` file next to the executable keeps every app
//! directory, the webview data included, in `app-data` beside it.

use std::fs;
use std::path::{Path, PathBuf};
use std::thread;
use std::time::Duration;

use tauri::utils::config::AppDirectoriesOverride;

pub const MARKER: &str = "portable";
pub const DATA_DIR: &str = "app-data";

pub struct Mode {
    pub portable: bool,
}

/// The executable's directory, when the marker file sits next to it.
pub fn detect() -> Option<PathBuf> {
    let exe = std::env::current_exe().ok()?;
    let dir = exe.parent()?;
    dir.join(MARKER).is_file().then(|| dir.to_path_buf())
}

/// Must run before the app is built: Tauri resolves its directories once.
pub fn apply<R: tauri::Runtime>(context: &mut tauri::Context<R>, exe_dir: &Path) {
    context.config_mut().app.app_directories_override =
        Some(AppDirectoriesOverride::Root(exe_dir.join(DATA_DIR)));
}

pub fn writable(dir: &Path) -> bool {
    let probe = dir.join(".wangsheng-write-test");
    let ok = fs::write(&probe, b"").is_ok();
    // A leftover empty file does no harm.
    let _ = fs::remove_file(&probe);
    ok
}

/// Whether the data folder in `exe_dir` can be written, or, before the first
/// start, `exe_dir` itself. WebView2 fails with "the resource is in use"
/// (0x800700AA) on a data folder it cannot write.
pub fn data_writable(exe_dir: &Path) -> bool {
    let data = exe_dir.join(DATA_DIR);
    writable(if data.is_dir() { &data } else { exe_dir })
}

fn old_path(exe: &Path) -> PathBuf {
    exe.with_extension("exe.old")
}

/// Deletes the executable an update moved aside. It stays locked until the
/// old process has exited, which may be a moment after this one started.
pub fn remove_old_exe() {
    let Ok(exe) = std::env::current_exe() else {
        return;
    };
    let old = old_path(&exe);
    if !old.exists() {
        return;
    }
    thread::spawn(move || {
        for _ in 0..30 {
            if fs::remove_file(&old).is_ok() || !old.exists() {
                return;
            }
            thread::sleep(Duration::from_secs(1));
        }
        tracing::warn!("the previous executable could not be deleted");
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("wangsheng-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn a_folder_that_exists_is_writable() {
        let dir = temp_dir("writable");
        assert!(writable(&dir));
        assert!(!writable(&dir.join("missing")));
        fs::remove_dir_all(dir).unwrap();
    }
}
