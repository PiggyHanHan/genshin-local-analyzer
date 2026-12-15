# 更新日志

本项目从望月（Moongazer）0.6.5 分叉而来。0.7.0 起是本分支的版本；上游 0.6.5 及更早的完整历史见上游仓库。

## [Unreleased]

## [0.7.0] - 2026-12-15

### 新增

- 角色面板分析：圣遗物 66 分制评分（规则来自 miao-plugin，MIT）、有效词条与双暴分。
- 面板自定义模拟：在角色详情页调整武器、圣遗物、词条与命座，实时重算；草稿只在内存中。
- 游戏图标按名下载与预取（Snap Hutao / Enka.Network / Project Amber 三个公开图床）。

### 变更

- 应用更名为「往生堂 / Wangsheng」，改用原创 logo、应用图标和安装器侧栏；数据目录、数据库名、协议名、日志前缀与界面文案随之更新。
- 从望月升级时自动接管旧数据目录与数据库文件，保留已有快照。
- 面板评分的说明不再在界面中显示 miao-plugin 名称；许可证要求的署名移到“关于 → 第三方许可”。
- 游戏密钥不再随仓库分发；自动同步需要自备密钥，放到 README 指定的 `vendor/` 路径后再运行 `cargo xtask pack`。没有密钥仍可构建，但自动同步不可用。
- 重写 README、更新日志、第三方许可与构建说明，去掉上游下载页、QQ 群和 CNB 镜像链接。

### 移除

- 自动更新、官方公告、祈愿联网读取、Snap Hutao 云恢复、Npcap 自动下载、WebView2 联网安装。
- 望月 QQ 群、CNB 镜像工作流和上游发布下载页。

[unreleased]: https://github.com/PiggyHanHan/genshin-local-analyzer/compare/v0.7.0...HEAD
[0.7.0]: https://github.com/PiggyHanHan/genshin-local-analyzer/releases/tag/v0.7.0
