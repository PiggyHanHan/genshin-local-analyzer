# Security and privacy

Wangsheng is a local desktop tool. It does not collect telemetry, does not require a game or third-party account, and does not upload account data.

## Where data lives

- Account snapshots, settings and wish records are kept locally: `%LOCALAPPDATA%\io.github.piggyhanhan.wangsheng` for installed builds, or `app-data` beside the executable for portable builds.
- The only background network request is downloading public game icons by name from Snap Hutao, Enka.Network and Project Amber. Requests contain an icon name and a User-Agent, no UID or captured data.
- Auto sync reads network traffic between the game and this computer with administrator rights. It never sends data to the game and never modifies game files.
- Game client keys are not part of this repository. If you supply your own for a local auto-sync build, keep them untracked (`.gitignore` already covers the expected paths) and do not publish a binary that embeds them unless you intend to redistribute them.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting (Security → Report a vulnerability) on this repository instead of opening a public issue. Do not include real account data, UIDs, wish-history exports or unredacted logs in a report; redact them first.

Out-of-scope reports include:

- the inherent behavior of the game client or its network protocol;
- questions about the legality of redistributing game keys or game data (see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md));
- reports that require a modified game client or an account you do not own.
