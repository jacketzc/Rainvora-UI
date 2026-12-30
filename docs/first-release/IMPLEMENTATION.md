# Rainvora 0.1.0 首版实施报告

> 本文记录早期候选。最新 Windows 工作请查看 [R26 交付报告](r26/REPORT.md) 与 [跨机器续接书](r26/CONTINUE.md)。

2026-12-28 · Windows x64 候选 · [完整任务书](Rainvora-First.md) · [原始验收表](ACCEPTANCE.md) · [验收用例索引](COVERAGE.md)

**用户已确认 Windows 版 Agent 接入通过。** 默认方式改为在 Rainvora 弹窗中核对并允许，客户端自动取得令牌。手动令牌入口继续保留。P1–P4 的开发工作已集成，原生产品整体验收、Linux 实机验收和正式发行仍未完成。

| 记录 | 对应版本 |
| --- | --- |
| 产品候选 | [`91ce29319062c1d05b69c0906d21eb23ed77c9ca`](https://github.com/jacketzc/Rainvora/commit/91ce29319062c1d05b69c0906d21eb23ed77c9ca)，Git 树 `fc428e49e5512c1b9f6d567290490a1fa5a2ca8d` |
| 产品分支 | [handoff/windows-cd91ba9ee17a](https://github.com/jacketzc/Rainvora/tree/handoff/windows-cd91ba9ee17a)，在交接提交上[增加 11 个提交](https://github.com/jacketzc/Rainvora/compare/cd91ba9ee17a25d3a6a2afaa050b2b5ccdf3d1f3...91ce29319062c1d05b69c0906d21eb23ed77c9ca)。产品主分支保持原状 |
| 交互基线 | [U4 R2.1 原型](https://github.com/jacketzc/Rainvora-UI/tree/2b75180d83d66ef2959c15c5827237812f51ac43)已通过原型人工验收。[18 张参考图](visual/README.md)保留原设计 |
| 实施依据 | 本次提交的[技术架构](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/docs/Rainvora-Architecture.md)与[模块说明](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/docs/Rainvora-Modules.md) |
| 验证环境 | Windows x64，Go 1.27.5，MyGo v1.0.0-beta.16。原生窗口使用隔离桌面和合成资料，数据库使用专用测试实例 |

## 接入流程发生了什么变化

[原型中的本机命令行](visual/07-localcli-light.png)要求先创建令牌。实际试用时，有的客户端会先匿名请求工具列表，另一些客户端没有可供用户粘贴令牌的保密输入框。现在 [Rainvora 引导](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/agentui/README.md)默认启动通用授权流程。

1. 用户选择工具权限，保留「在 Rainvora 授权（推荐）」。也可以先让所有工具不可见。权限对全部令牌生效。
2. 用户把只含服务地址和接入说明的提示词发给正在使用的 Agent。由客户端发起 MCP OAuth 登录，打开浏览器授权页。
3. 用户在 Rainvora 查看回调地址和权限，核对两处的六位数字，确认由自己发起后点击「允许」。客户端自动取得独立令牌。拒绝或按 Esc 不发放令牌，可以重新授权或改用手动方式。
4. Rainvora 收到本次令牌成功读取工具列表的请求后，才显示「Agent 已接入」。工具列表可以为空。点「完成」保留引导中的原会话和原有工作区布局。

[服务实现](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/mcpserver/README.md)支持动态客户端注册、授权码和 PKCE S256。登录等待 5 分钟，用户确认限时 2 分钟，客户端在允许后 1 分钟内兑换。用户可在「全局设置 → Agent 与 MCP」停用或撤销已签发的令牌。不会要求用户修改系统环境变量或把令牌发进聊天。

**兼容范围**　客户端须支持上述授权流程，浏览器也须能访问服务和回调地址。发现授权方式时，客户端可能在底层收到 HTTP 401。实测代理路径中，登录前没有匿名读取工具列表的请求。重复查看客户端状态可能只读到缓存。必要时请让客户端刷新工具列表。缺少自动授权能力时，可以选择手动令牌，并使用客户端专用的保密输入栏。

## P1–P4 当前完成情况

| 阶段与任务 | 已集成内容 | 有记录的验证与限制 |
| --- | --- | --- |
| P1 · A1–A5 | [原生桌面](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/desktop/README.md)、语言、主题、[工作区与分屏](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/workspaceui/README.md)、内部数据、恢复、本地终端 | 修复向导拖动、退出入口与系统按钮重叠、Shell 标题未居中和图标缺失。中英文、100% 与 125% 应用缩放共 4 组，6 个阶段各做拖动、最大化和还原。退出引导与系统关闭分别核对。原生桌面为 96 DPI |
| P2 · B1–B5 | [组件](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/components/README.md)、SSH、[传输](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/transfer/README.md)、端口映射、文件管理、编辑和轻量浏览器 | Windows PowerShell 5.1 及独立版 7.7.1 均能加载 PSReadLine、从用户主目录开始并完成历史与行编辑。商店版执行别名仍走兼容回退。SSH PTY、本地 OpenSSH 和隔离 WebView2 合成页面有运行记录。多机中转与整套桌面操作仍需按实际部署验收 |
| P3 · C1–C4 | 数据库引擎、[查询界面](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/queryui/README.md)、十项 MCP 工具与三档全局权限、本机及远程的命令行和网页引导 | MySQL 8.0.46、MariaDB 10.11.14、PostgreSQL 16.16 两轮实连通过，测试对象计数均回到零。本地 SQLite 单独验证。SQL 运行与下拉按钮通过 192 种离屏几何组合。Agent 接入取得用户确认 |
| P4 · D1–D3 | [备份和恢复](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/backup/README.md)、[更新回滚](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/internal/update/README.md)、[打包](https://github.com/jacketzc/Rainvora/blob/91ce29319062c1d05b69c0906d21eb23ed77c9ca/build/README.md)和交付复核 | 备份与凭据回滚、日志脱敏轮换和更新故障路径有自动化记录。两种 Windows 隔离安装试件均只自动启动一个实例，跳过首次引导后状态保留。发行安装器只读核对载荷，未改动真实系统安装 |

原始任务书要求两端同步复验。后续安排优先处理 Windows 实测反馈，Linux amd64 本轮只完成交叉构建和归档。原型、产品和发布各自保留独立的验收结论。

## 本次提交的验证记录

本报告整理自候选交付前的现有记录。按验收编号可查阅[30 个主项、11 项补查及 4 组连续操作](COVERAGE.md)。各专项与全量检查有重叠，以下数字不相加。

| 范围 | 已记录结果 |
| --- | --- |
| 全量与竞态 | 两轮均为 49 个测试包通过，另有 2 个包无测试文件。常规 1,447 个顶层测试通过，竞态 1,446 个通过，各含另行统计的 2 个模糊测试种子目标。分别跳过的 4 项、5 项环境依赖测试均有专项通过记录。未报告数据竞争 |
| 交付程序的默认端口 | 端口空闲后，Full ZIP 和 Full 安装试件在 `127.0.0.1:17890` 完成 8 个授权场景与 7 个手动场景。真实 Edge 回调覆盖拒绝、重试和允许。权限全隐藏时返回 0 项，仅开放浏览器时返回 4 项。验证未执行任何业务工具 |
| 独立客户端复核 | 使用 Codex CLI 0.179.0 和 0.180.0 的 app-server 接口及合成线程，普通和竞态构建的主矩阵各通过 16/16。确认同线程拒绝后重试、首次授权和重启后复用凭据。另做两组各 16 项缓存及重新发现观察。未向真实模型发送会话 |
| 独立引导复核 | 20 组用例分别完成常规 60/60、竞态 40/40。覆盖 4 种浏览器布局、9 种浏览器流程、手动回退、远程映射和原分屏保留。真实跨主机浏览器回调及其他厂商的 Agent 尚未逐一验收 |
| 独立交付复核 | 固定内嵌授权页的 LF 换行。三种 Git 检出设置下分别核对 37 个内嵌文件。9 份分发文件与干净检出重建结果逐字节一致。两种 Windows 发行安装器的压缩载荷分别与对应隔离试件一致 |

原生 Edge 的拒绝后重试场景保留了同一个 Rainvora 和 Shell，每次登录启动独立测试客户端。同一客户端进程内重试的结论来自独立客户端复核。

## 资源观察与交付边界

| 对应 8.29 的场景 | 本次观察 |
| --- | --- |
| 10 个本地终端 | Windows 测试宿主、CMD 和 conhost 工作集合计从 12,324 KiB 增至 180,624 KiB，关闭后为 19,268 KiB。CMD 和 conhost 数量均回到 0 |
| SSH 和暂存 | 10 个暂存 SSH 会话共享 1 条已认证的回环连接，关闭后通道与引擎均释放。另一次 20 个会话的工作区负载检查中，暂存后仍为 20 个，关闭后为 0 |
| 编辑器与数据库 | 10 个 32 KiB 文件暂存时测试进程的 Go 堆分配量为 943,432 字节，释放后为 519,080 字节。32 次工具发现未启动数据库引擎。5 个 SQLite 连接关闭后，连接与引擎子进程计数均归零 |

以上数字按各测试宿主单独采样。Standard 与 Full 的完整冷热启动、日常桌面进程树、真实网页负载及残余内存仍待同一口径的整机对比。

**仍待确认**

- 隔离桌面出现托盘图标注册失败。需在日常桌面确认托盘菜单、多窗口隐藏与恢复，以及长会话下的组合操作。
- Linux amd64 未做同提交的原生运行验收。两次正式发行之间的在线升级和生产签名尚未验证。
- 本批为未签名候选。Windows Full ZIP 的 SHA-256 为 `8cee9d31c4b4555045fed6f58ca0485d08ebe9fae0e45d60b7a8b54756ac579d`。未创建正式版本标签或公开发行。
