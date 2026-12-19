# Changelog

This project is a fork of Moongazer 0.6.5. Version 0.7.0 is the first version of this branch; the full history of 0.6.5 and earlier is in the upstream repository.

## [Unreleased]

### Added

- Panel damage calculation: damage entries, expected/crit values, enemy level and resistance, preset-team buffs and the active conditions, from miao-plugin's character, weapon and artifact rules.
- Game data (wiki): account-free character, weapon and artifact set lookup with search, filters, sorting, details and three sections.

### Changed

- Panel stats now include weapon passives, character passives and set stat bonuses; damage rules and tables are generated from a pinned miao-plugin commit.
- Character, weapon and artifact set lists in the game data now sort by release, rarity and name by default, and account character and weapon lists by level, rarity, release and name. Characters use their release date; weapons and artifact sets use their release version.

## [0.7.0] - 2026-12-15

### Added

- Character panel analysis: artifact scoring on the 66-point scale (rules from miao-plugin, MIT), effective rolls and crit value.
- Custom panel simulation: change the weapon, artifacts, affixes and constellations on the character page and recalculate live; drafts stay in memory.
- On-demand and prefetched game icons from three public hosts (Snap Hutao, Enka.Network and Project Amber).

### Changed

- The app is renamed to Wangsheng, with a new original logo, app icons and installer sidebar; the data folder, database name, protocol, log prefix and UI text follow the new name.
- Upgrading from Moongazer adopts the old data folder and database file, keeping existing snapshots.
- The panel-analysis explanation no longer names miao-plugin in the UI; the attribution required by its license is on About → Third-party licenses.
- Game client keys are no longer shipped in the repository; auto sync needs keys you supply at the paths in the README, then `cargo xtask pack`. The code still builds without them, but auto sync cannot decrypt.
- Rewrote the READMEs, changelog, third-party notices and build notes, and removed upstream download, QQ group and CNB mirror links.

### Removed

- Auto updates, official notices, online wish reading, Snap Hutao cloud restore, Npcap auto-download and WebView2 online install.
- The QQ group, the CNB mirror workflow and the upstream release download page.

[unreleased]: https://github.com/PiggyHanHan/genshin-local-analyzer/compare/v0.7.0...HEAD
[0.7.0]: https://github.com/PiggyHanHan/genshin-local-analyzer/releases/tag/v0.7.0
