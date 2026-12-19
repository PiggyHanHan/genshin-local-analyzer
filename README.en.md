<div align="center">

[简体中文](README.md) · **English**

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/en/banner-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/en/banner-light.webp">
  <img src="assets/screenshots/en/banner-light.webp" alt="Wangsheng: a local Genshin Impact account analyzer">
</picture>

Windows 10/11 (64-bit) · Free · 简体中文 / English · MIT

</div>

## What this is

Wangsheng (往生堂) is a local Genshin Impact account analyzer. While the game runs, it reads the network data the game sends, saves the account as local snapshots and records changes over time. It is a personal fork of [Moongazer](https://github.com/Capybara-sea/moongazer) 0.6.5: it keeps and extends Moongazer's local features, removes its online features and adds artifact panel scoring, a custom-panel simulator and damage calculation based on miao-plugin rules.

The project is currently open as source only; there are no prebuilt installers. The interface and interaction keep Moongazer's clean design; only the name, wording, logo and app icons were replaced.

## Features

- **Auto sync**: reads network data while you play and saves snapshots; multiple accounts, per-login change history, background operation and Windows notifications. It needs administrator rights and installs a sync helper that only reads network data. Auto sync needs game keys you supply; see [Game keys](#game-keys).
- **Overview, characters, weapons, artifacts, inventory**: synced automatically, with filters, sorting and comparison with the previous snapshot.
- **Game data**: built-in character, weapon and artifact set lookup that needs no account or snapshot; search, filter and read talents, constellations, passives and set effects offline.
- **Wishes**: local wish records, banners, pity and history, UIGF import/export and a resource estimate; wish history is no longer read from the game automatically.
- **Planner**: set goals for characters and weapons, see missing and craftable materials; includes the custom panel simulation.
- **Collection**: achievements, traveler's tales, furnishing sets, Radiant Spincrystals and cooking.
- **Reminders**: per-account reminders for resin, commissions, the Spiral Abyss and more, in the message center and as Windows notifications.
- **Panel analysis**: artifact scoring, effective rolls and crit value on miao-plugin's 66-point scale; swap weapons, artifacts, affixes and constellations and recalculate live (drafts stay in memory and never change the account snapshot).
- **Damage calculation**: miao-plugin's character, weapon and artifact rules list damage entries (expected/crit) with adjustable enemy level and resistance, plus the conditions and buffs in effect; a preset-team toggle uses miao-plugin's team presets, and results use the current panel or the simulation draft.
- **Icons**: downloaded by name from the public Snap Hutao, Enka.Network and Project Amber hosts and cached locally; the requests carry no account data.

The upstream auto updater, official notices, online wish reading, Snap Hutao cloud restore, Npcap auto-download, WebView2 online install, QQ group and CNB mirror have been removed.

## Data and privacy

- Account data (UID, characters, weapons, artifacts, wish records and the rest) stays on this computer. Nothing is uploaded, no third-party account is required and there is no telemetry.
- The only background network request is **downloading public game icons by a fixed icon name**; it sends only the icon name and a User-Agent, never a UID, account or captured traffic. Every other network action opens your system browser after you click it (npcap.com, uigf.org, the project's Issues page, and so on).
- Installed builds keep data in `%LOCALAPPDATA%\io.github.piggyhanhan.wangsheng`; portable builds keep it in `app-data` beside the program. The database is `wangsheng.db`. Installed builds can change the data location in Settings.
- Before upgrading from Moongazer, turn off auto sync and remove the administrator grant there, quit it, then install Wangsheng. The first launch adopts the old data folder and database file; uninstall the old program afterwards.
- Logs do not record UIDs by default. They can contain local paths and error messages, so check a log before attaching it to an issue.
- See [SECURITY.md](SECURITY.md) for security and vulnerability reporting.

## Game keys

This repository contains **no game keys** and no prebuilt complete client. Auto sync needs the Genshin client's two RSA private keys and `gi.json`. Supply your own and place them at (these paths are ignored by `.gitignore`; do not commit them):

```text
vendor/teyvat.me-capture/apps/desktop/keys/gi.json
vendor/teyvat.me-capture/crates/protocol/keys/private_key_4.pem
vendor/teyvat.me-capture/crates/protocol/keys/private_key_5.pem
```

Without them the Rust code still builds (the protocol crate treats missing keys as empty), but auto sync cannot decrypt anything and `cargo xtask pack` reports the missing `gi.json`. After putting your keys there, run `cargo xtask pack` and build again. The keys you supply are embedded in the binary you build; if you do not want to redistribute them, do not publish such a binary in a public release.

## Building

Requires Windows 10/11 x64, Rust stable (1.100 or newer), Node.js 24, pnpm (version in `package.json`) and 7-Zip (on PATH or in its default location). For Linux, see `build-linux.sh`.

```sh
pnpm install --frozen-lockfile   # also installs the Git hooks
cargo xtask gen-data             # generates the game data and UI font (not in git)
cargo xtask pack                 # embeds your game keys and the auto-sync data (needs the keys above)
cargo xtask check                # everything CI checks
pnpm --filter @wangsheng/desktop tauri dev
```

This fork uses the teyvat.me-capture source in the `vendor` directory (mapped in the root `Cargo.toml`'s `[patch]`), but its key files are not in the repository. The generator's source cache is in `tools/datagen/.cache` (not in git); the first run may need network access.

## Risks and licenses

- The code, and the logo and app icons newly designed for this repository, are released under the [MIT](LICENSE) license. Moongazer's code is MIT as well; its copyright notices remain in `LICENSE` and the source headers. Moongazer's own logo and icons are not included in this repository.
- Adapted third-party code is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md); the in-app About → Third-party licenses page lists the dependencies shipped with the program and their credits. The artifact scoring and damage calculation rules come from [miao-plugin](https://github.com/yoimiya-kokomi/miao-plugin) (MIT, Copyright (c) 2023 Yoimiya).
- **Game keys and game data**: this repository contains no game client keys; Teyvat.me Capture's own repository carries them and states they are not covered by its MIT license. Keys you add locally, and the data generated from [DimbreathBot/AnimeGameData](https://github.com/DimbreathBot/AnimeGameData) (no license) and embedded in a build, are not covered by the MIT license above. Whether it is appropriate to redistribute them is your decision for your own use case.
- Auto sync reads network traffic between the game and this computer with administrator rights; it never sends data to the game and never modifies game files. This is an unofficial tool and may not comply with the game's terms of service. Use it, and decide whether to publish builds with auto sync, at your own risk.
- This project is an unofficial fan-made tool. It is not affiliated with, endorsed by or sponsored by miHoYo or COGNOSPHERE PTE. LTD. (HoYoverse). Genshin Impact and the names, images and data from the game are trademarks or copyrights of miHoYo and COGNOSPHERE PTE. LTD.

## Credits

- [Moongazer](https://github.com/Capybara-sea/moongazer): the upstream this project is forked from, MIT.
- [Teyvat.me Capture](https://github.com/tawan475/teyvat.me-capture): the Leyline format and the decoding behind auto sync.
- [DimbreathBot/AnimeGameData](https://github.com/DimbreathBot/AnimeGameData): game data.
- [Snap.Metadata](https://github.com/SnapHutaoRemasteringProject/Snap.Metadata): game data.
- [Genshin Optimizer](https://github.com/frzyc/genshin-optimizer): the GOOD format.
- [Snap Hutao](https://github.com/DGP-Studio/Snap.Hutao), [Enka.Network](https://enka.network) and [Project Amber](https://gi.yatta.moe): game icons; Snap Hutao's settings-import code (MIT).
- [miao-plugin](https://github.com/yoimiya-kokomi/miao-plugin): artifact scoring rules, damage calculation rules and data tables, MIT.
- [Sarasa Gothic](https://github.com/be5invis/Sarasa-Gothic): UI font, SIL Open Font License 1.1.
- [原神游逸旅闻](https://www.bilibili.com/toy/genshin-travelers-tales) by Bilibili creator 栖霆杨: where each anecdote is met, what brings the hidden ones on and what comes first; drawn on with the author's permission.

Questions and suggestions: use [GitHub Issues](https://github.com/PiggyHanHan/genshin-local-analyzer/issues). This project does not provide or host any game account or login credential.
