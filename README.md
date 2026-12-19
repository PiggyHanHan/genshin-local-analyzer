<div align="center">

**简体中文** · [English](README.en.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/screenshots/zh/banner-dark.webp">
  <source media="(prefers-color-scheme: light)" srcset="assets/screenshots/zh/banner-light.webp">
  <img src="assets/screenshots/zh/banner-light.webp" alt="往生堂（Wangsheng）：本地运行的原神账号分析器">
</picture>

Windows 10/11（64 位）· 免费 · 简体中文 / English · MIT

</div>

## 这是什么

往生堂（Wangsheng）是一个在本机运行的原神账号分析器：游戏运行时读取游戏发送的网络数据，把账号保存为本地快照，并按时间记录变化。它是 [望月（Moongazer）](https://github.com/Capybara-sea/moongazer) 0.6.5 的个人分支，保留并延续了望月的本地能力，移除了其中的联网功能，并加入了圣遗物面板评分、自定义模拟与基于 miao-plugin 规则的伤害计算。

本项目目前以源码形式开放，不提供预编译安装包。界面和交互沿用望月的简约设计，只更换了名称、语义、logo 与应用图标。

## 功能

- **自动同步**：登录游戏时读取网络数据并保存快照；支持多账号、按登录记录变化、后台运行与系统通知。需要管理员权限，并会安装一个只负责读取网络数据的同步助手。自动同步需要自备游戏密钥，见下方[游戏密钥](#游戏密钥)。
- **总览、角色、武器、圣遗物、背包**：自动同步，支持筛选、排序和与上一份快照比较。
- **游戏资料**：内置的角色、武器与圣遗物数据查询，不依赖账号或快照，可离线搜索、筛选并查看天赋、命座、被动与套装效果。
- **祈愿**：查看本地祈愿记录、按卡池查看历史与保底、UIGF 导入导出、估算资源能抽到什么；不再联网自动读取祈愿历史。
- **养成规划**：为角色和武器设目标，计算材料缺口和需先合成的材料；支持自定义面板模拟。
- **收集**：成就、游逸旅闻、摆设套装、旋曜玉帛、料理。
- **提醒**：按账号设置树脂、委托、深境螺旋等提醒；在消息中心和 Windows 通知中显示。
- **面板分析**：按 miao-plugin 的 66 分制规则计算圣遗物评分、有效词条和双暴分；可在页面内替换武器、圣遗物、词条和命座，实时重算（草稿只在内存，不改账号快照）。
- **伤害计算**：按 miao-plugin 的角色、武器与圣遗物规则列出伤害条目（期望/暴击），可调敌人等级与抗性，并显示本次生效的条件与增益；可切换到 miao-plugin 的预设队伍增益，结果基于当前面板或模拟草稿。
- **图标**：按名称从 Snap Hutao、Enka.Network、Project Amber 三个公开图床下载并缓存到本机，不携带账号数据。

已移除上游的自动更新、官方公告、祈愿联网读取、Snap Hutao 云恢复、Npcap 自动下载、WebView2 联网安装，以及望月的 QQ 群和 CNB 镜像发布。

## 数据与隐私

- 游戏账号数据（UID、角色、武器、圣遗物、祈愿记录等）只保存在这台电脑上，不上传、不登录任何第三方账号、不接遥测。
- 程序唯一的后台网络请求是**按固定图标名称下载公开游戏图标**；请求只带图标名和 User-Agent，不带 UID、账号或抓包内容。其余联网动作都是你主动点击后打开系统浏览器（如 npcap.com、uigf.org、项目 Issues）。
- 安装版数据默认在 `%LOCALAPPDATA%\io.github.piggyhanhan.wangsheng`；便携版在程序旁的 `app-data`。数据库名为 `wangsheng.db`。安装版也可在设置中改数据位置。
- 从望月升级前，请先在望月里关闭自动同步并移除管理员授权，退出望月，再安装往生堂。首次启动会自动接管旧的数据目录与数据库文件；之后可以卸载旧版程序。
- 日志默认不记录 UID。日志里可能包含本机路径和错误信息，提交问题前请自行检查。
- 漏洞报告说明见 [SECURITY.md](SECURITY.md)。

## 游戏密钥

本仓库**不包含游戏密钥**，也不提供预编译的完整客户端。自动同步需要原神客户端的两个 RSA 私钥和 `gi.json`；请自行准备，放到以下位置（这些路径已被 `.gitignore` 忽略，不要提交）：

```text
vendor/teyvat.me-capture/apps/desktop/keys/gi.json
vendor/teyvat.me-capture/crates/protocol/keys/private_key_4.pem
vendor/teyvat.me-capture/crates/protocol/keys/private_key_5.pem
```

没有密钥时，Rust 代码仍可构建（协议 crate 会把缺失的密钥当作空值），但自动同步无法解密，`cargo xtask pack` 也会提示缺少 `gi.json`。放好密钥后重新运行 `cargo xtask pack` 和构建。你自己提供的密钥会被嵌进你构建出的二进制；如果你不希望再分发密钥，请不要把这种二进制发到公开的 Release。

## 构建

需要：Windows 10/11 x64、Rust stable（1.100 以上）、Node.js 24、pnpm（版本见 `package.json`）、7-Zip（在 PATH 上或装在默认位置）。构建 Linux 版见 `build-linux.sh`。

```sh
pnpm install --frozen-lockfile   # 同时装好 Git 钩子
cargo xtask gen-data             # 生成前端要用的游戏数据和界面字体（不在 git 里）
cargo xtask pack                 # 装入自备的游戏密钥和自动同步数据（需要上方密钥）
cargo xtask check                # CI 跑的全部检查
pnpm --filter @wangsheng/desktop tauri dev
```

本分支使用 vendor 目录中的 teyvat.me-capture 源码（根 `Cargo.toml` 的 `[patch]` 映射），但密钥文件不在仓库里；`cargo xtask gen-data` 的源数据缓存在 `tools/datagen/.cache`（不在 git 里），首次运行可能需要网络。

## 风险与许可

- 代码、本仓库新设计的 logo 和应用图标以 [MIT](LICENSE) 许可证发布。上游望月的代码同样以 MIT 发布，其版权声明保留在 `LICENSE` 和源文件头部；上游的 logo 与图标不包含在本项目中。
- 本项目改编了第三方代码，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)；程序内“关于 → 第三方许可”会列出随程序分发的依赖和权限说明。圣遗物评分与伤害计算规则来自 [miao-plugin](https://github.com/yoimiya-kokomi/miao-plugin)（MIT，Copyright (c) 2023 Yoimiya）。
- **游戏密钥与游戏数据**：本仓库不包含游戏客户端密钥；Teyvat.me Capture 自己的仓库带有这些密钥并注明不受其 MIT 许可覆盖。你在本地放入的密钥、以及构建时从 [DimbreathBot/AnimeGameData](https://github.com/DimbreathBot/AnimeGameData)（无许可证）生成并打进程序的数据，都不在上述 MIT 许可范围内；是否再分发需要你按自己的使用场景判断。
- 自动同步会以管理员权限读取游戏与本机之间的网络数据，不向游戏发送数据，也不修改游戏文件。它属于非官方工具，可能不符合游戏的服务条款；是否使用、是否发布带自动同步的构建，请自行评估并承担风险。
- 本项目是非官方爱好者工具，与米哈游、COGNOSPHERE PTE. LTD.（HoYoverse）均无关联，也未得到其认可或赞助。《原神》及游戏里的名称、图片和数据，商标和著作权归米哈游和 COGNOSPHERE PTE. LTD. 所有。

## 致谢

- [望月 Moongazer](https://github.com/Capybara-sea/moongazer)：本项目的上游，MIT。
- [Teyvat.me Capture](https://github.com/tawan475/teyvat.me-capture)：Leyline 格式，以及自动同步背后的解码。
- [DimbreathBot/AnimeGameData](https://github.com/DimbreathBot/AnimeGameData)：游戏数据。
- [Snap.Metadata](https://github.com/SnapHutaoRemasteringProject/Snap.Metadata)：游戏数据。
- [Genshin Optimizer](https://github.com/frzyc/genshin-optimizer)：GOOD 格式。
- [Snap Hutao](https://github.com/DGP-Studio/Snap.Hutao)、[Enka.Network](https://enka.network)、[Project Amber](https://gi.yatta.moe)：游戏图标；Snap Hutao 的数据导入代码（MIT）。
- [miao-plugin](https://github.com/yoimiya-kokomi/miao-plugin)：圣遗物评分与伤害计算规则及数据表，MIT。
- [更纱黑体 Sarasa Gothic](https://github.com/be5invis/Sarasa-Gothic)：界面字体，SIL Open Font License 1.1。
- B 站 UP 主栖霆杨的[「原神游逸旅闻」](https://www.bilibili.com/toy/genshin-travelers-tales)：游逸旅闻的地点、前置和隐藏逸闻触发方式，经作者同意参考。

问题与建议请使用 [GitHub Issues](https://github.com/PiggyHanHan/genshin-local-analyzer/issues)。本项目不提供、也不代管任何游戏账号或登录凭据。
