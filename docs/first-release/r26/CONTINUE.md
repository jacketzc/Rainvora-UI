# Rainvora 0.1.0 Windows 任务续接书

从 [交付报告](REPORT.md) 和 [验收清单](checks.csv) 开始。交接点为 [0c6ef27fdfce](https://github.com/jacketzc/Rainvora/commit/0c6ef27fdfcef9024ffa4b04936e27e298ec4e42)，下文简称 C9。本轮限 Windows x64，沿用单人复核豁免。仅交接两个仓库的指定分支，不修改默认分支、不打标签、不发 PR 或正式版。

## 1　恢复两个仓库

请在新建的短路径目录中用 PowerShell 7.4 或更高版本执行。已有工作目录请另建检出，保留未提交工作。下面两次克隆都明确指定分支，直接打开仓库首页仍会看到早期版本。

```powershell
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$branch = 'handoff/r26-windows'
$sha = '0c6ef27fdfcef9024ffa4b04936e27e298ec4e42'
git clone -c core.autocrlf=false --branch $branch https://github.com/jacketzc/Rainvora.git R26
git clone -c core.autocrlf=false --branch $branch https://github.com/jacketzc/Rainvora-UI.git Rainvora-UI
if ((git -C R26 rev-parse HEAD) -cne $sha) { throw 'Read the latest handoff before building a different revision.' }
if ((git -C R26 rev-parse 'HEAD^{tree}') -cne 'ff5c4998bc8922ff992b46220e7b413e33fb0145') { throw 'Unexpected product tree.' }
if ((git -C R26 status --porcelain) -or (git -C Rainvora-UI status --porcelain)) { throw 'A checkout has local edits.' }
$base = (Get-Location).Path
$docs = Join-Path $base 'Rainvora-UI/docs/first-release/r26'
$dist = Join-Path $base 'windows-0c6ef27fdfce'
```

核对 `git log -1 --format=fuller`。新提交前后都检查作者、提交者、完整消息与暂存区，沿用本项目规定的署名。不要把测试身份、密钥、机器路径、录屏、用户反馈原文或本机测试配置写进库。

**跨机依赖分三层。** 两个仓库提供源代码、旧原型、验收索引和本交接书。若只需复编，准备下节依赖即可。严格对照另需原任务资料包 `Rainvora-Windows-R26`，放在两个仓库旁，依次读 `START.md`、`Rainvora-Taskbook.md`、`Rainvora-First-Spec.md`、`control/Runbook.md`、`acceptance/Fixtures.md` 和 `reference/Windows.md`。U11 的离线 HTML、32 幅参考与对照工具来自该包。当前 UI 仓库的 `index.html` 保留 U4 R2.1 原型，不能替代 U11。

如要复核原机截图、录像或性能数据，另行安全移交经筛选的本地证据与 `proof/STATUS.md`。先校验摘要和每个批次的源码号。旧安装路径、进程号、临时桌面、数据库配置和旧卸载器均不可复用。缺少这些材料时可按清单在新机器新建证据集，所有未在新机跑过的项目保留原机标记。

原机已从远端全新检出两个交接分支，核对产品提交、Git 对象、干净工作树和七件成品，再用检出的脚本读取常规与竞态日志。这一步证明交接文件可读。新机仍需复编、确认本机运行环境并生成自己的测试结果。

## 2　复编和核对七个文件

使用 Windows amd64、Go 1.27.5、go.mod 锁定的 MyGo v1.0.0-beta.16、Inno Setup 6.7.4、配套完整 UTF-8 简体中文消息和 WebView2。竞态检测需要可用的 Windows C 编译器。按 [组包说明](https://github.com/jacketzc/Rainvora/blob/0c6ef27fdfcef9024ffa4b04936e27e298ec4e42/build/README.md) 准备以下本机环境变量。

| 环境变量 | 指向 |
| --- | --- |
| `RAINVORA_NATIVE` | 含 `ghostty-vt.dll`、`LICENSE-ghostty`、`LICENSE-ghostty-deps` 的目录，三者核对原始字节 |
| `RAINVORA_TEST_ISCC` | `ISCC.exe` 的绝对路径 |
| `RAINVORA_TEST_ZH_CN` | 同版 `ChineseSimplified.isl` 的绝对路径 |

先在可信网络准备模块缓存，可运行 `go mod download`。关闭代理前确认所有依赖都在缓存中。以下脚本从上一节所在目录继续，使用新输出路径，保留每一轮日志。任一命令失败先保留现场，换新路径复测。

```powershell
Set-Location (Join-Path $base 'R26')
$env:GOWORK = 'off'
$env:GOTOOLCHAIN = 'local'
$env:GOMAXPROCS = '2'
$env:GOPROXY = 'off'
$env:CGO_ENABLED = '0'
if ((go env GOOS) -cne 'windows' -or (go env GOARCH) -cne 'amd64' -or (go env GOVERSION) -cne 'go1.27.5') { throw 'Unexpected toolchain.' }
if (Test-Path -LiteralPath $dist) { throw 'Use a new distribution directory.' }
$logs = New-Item -ItemType Directory -Path (Join-Path $base ("test-" + [guid]::NewGuid()))
go mod verify
go vet -mod=readonly ./...
go test -json -p=2 -mod=readonly -count=1 -timeout=50m ./... > "$logs/regular.jsonl"
$env:CGO_ENABLED = '1'
try {
    go test -json -race -p=1 -mod=readonly -count=1 -timeout=50m ./... > "$logs/race.jsonl"
} finally {
    $env:CGO_ENABLED = '0'
}
if ((git rev-parse HEAD) -cne $sha -or (git status --porcelain)) { throw 'Unexpected source changes.' }
go run -mod=readonly -buildvcs=false ./build package -native "$env:RAINVORA_NATIVE" -iscc "$env:RAINVORA_TEST_ISCC" -zh-cn "$env:RAINVORA_TEST_ZH_CN" -out "$dist"
go run -mod=readonly ./build check -platform windows-x64 -dir "$dist"
& "$docs/Test-WindowsPackage.ps1" -Directory $dist
```

也可以把经安全渠道取得的原机分发目录直接交给最后两条命令。第一个检查包体和组件，第二个只读校验文件集合、长度、SHA-256 和 `SOURCE`。比较失败须定位工具、换行和打包输入差异，保留原清单。通过只说明文件与本批一致，仍需单独验证正式签名。

## 3　从日志回到验收

在上节 PowerShell 窗口中运行以下两条命令。脚本只读本地 JSONL 与回归表，按 C9 的包名、顶层测试名、事件配对及已知条件检查，输出两种模式各自的摘要。它不能从日志内容本身证明启动参数或 Git 版本，仍要保留命令、提交号、退出码和补测记录。

```powershell
python -B -X utf8 "$docs/verify_windows_tests.py" "$logs/regular.jsonl"
python -B -X utf8 "$docs/verify_windows_tests.py" "$logs/race.jsonl"
```

- 分别检查两个 JSONL 的包终态、无测试文件包、失败与跳过。按 [回归定位表](regressions.csv) 的 package 和 test 精确匹配。重复引用保留各自组号。勿将子测试数、重复引用或单独补测累加为需求通过数。
- 本批单独补测了 8 个有条件的测试，常规和竞态各一轮。`internal/agentterm` 的 `TestSSHPTY` 和 `TestForegroundOpenSSH` 需要测试专用 `sh.exe`，可用 `RAINVORA_AGENTTERM_TEST_SH` 指定。`internal/agentweb` 的 `TestNativeBrowser` 在独立桌面设置 `RAINVORA_TEST_NATIVE_WEB=1`，重复三次并检查退出。`build` 的 `TestSetupFiles` 在隔离环境设置 `RAINVORA_TEST_SETUP=1` 并传入上述 Inno 路径。`internal/agentdb` 的 `TestWindowsResourceBaseline` 使用 `RAINVORA_DB_TEST_ENGINE` 指向本批解压所得数据库引擎的绝对路径。
- `cmd/database-engine` 的 `TestIsolatedServices` 覆盖 MySQL、MariaDB 和 PostgreSQL。按本机服务清单及已有授权确认独立测试目标，先只读核对服务版本、库名和身份。测试要求回环地址、库名以 `rainvora_test` 开头、无隧道 ID。由测试环境安全注入连接信息。记录清理前后状态，端口可达不足以判定通过。不要把原机连接信息或用户数据移到新机。
- 原型回归可在 UI 仓库执行 `python -B -X utf8 build.py`，确认 `git diff --exit-code -- index.html`，按 [README](../../../README.md) 运行 20 个 Node 套件。原机使用 Python 3.13.9 与 Node v24.14.0。

## 4　按依赖顺序继续

1. 从 [需求定位表](requirements.csv) 和 [验收清单](checks.csv) 选待核行，新建运行目录，记录完整提交、包摘要、测试条件、执行过程与结论。优先检查 [交付报告的未决事项](REPORT.md#remaining)。每次改动后重新核对影响范围，不能把早期提交的录像登记为 C9 成品。
2. 先安排独占的本机回环 `127.0.0.1:17890`，仅用于自己启动的隔离 MCP。若被占用，保留该进程，不连接该服务，先跑不依赖它的项目。用测试授权、受控 SSH 和真实 SDK 分别走 V07–V11、V15、V18，核对发现、授权、接管、结果未知、目标窗口、转发同意和退出。结束后检查自建进程、临时规则及监听均已退出。
3. 按 [场景清单](scenes.csv) 逐个建立同一业务状态，再对照 U11。分别用 Full 解压和原位安装运行，保存全窗图、实际点击、焦点、窗口尺寸、主题、语言与缩放。优先复查有差异的场景，再做换屏、输入法及窄窗。不要为了对齐截图而去掉实际资源或强行更换用户数据。
4. 在无旧注册的 Windows 测试用户或快照中串行安装。覆盖 Standard 不选 SSH、Standard 选 SSH、Full，依次验证安装、组件占用、选择冲突、移除、保留数据重装及退出。只调用本次安装目录内核验过的卸载器。禁止注销或覆盖已有安装。
5. 在同一机器、同一数据规模与电源条件下重新采集基线和候选的冷启动、内存、进程树、加载、传输、组合负载和 60 分钟长测。保留异常样本与全部时间序列。不同硬件的绝对值不可直接用作回归判据。
6. 更新演练与正式信任分别登记。正式材料由发布方在库外提供，只需已签名的资产和公开核验材料。禁止请求或上传私钥。双正式版本具备后再执行跨正式版验证。
7. 对照任务资料包检查所有证据引用、偏差、功能回放和包摘要。使用 `tools/check.py --windows` 时传入实际证据根、`--sha` 与 `--dist`。原检查器的独立复审字段与当前豁免分开记录，不能填虚拟复审人或放宽脚本。更新报告和清单后再给出可否交付的结论。

## 5　复验已经定位的 V22 偏差

**先查底部按钮越界，再决定是否合入居中修补。** 另加的窗口边界检查失败。进入 SSH 客户端的组件详情，保留一个使用中的映射，依次将焦点移到隐藏入口、移除组件和完成。每次等布局刷新后读取控件矩形。要求三个按钮在客户区内完整可见，并实测 Tab 顺序和点击。记录中以下条件触发越界。

| 语言 | 逻辑尺寸 | 缩放 | 越界按钮 | 下沿超出 |
| --- | --- | --- | --- | --- |
| 英文 | 540 × 360 | 100% | Done | 5 px |
| 英文 | 540 × 360 | 125% | Remove component、Done | 6.25 px |
| 英文 | 540 × 360 | 150% | Remove component、Done | 7.5 px |
| 英文 | 780 × 520 | 150% | Done | 7.5 px |
| 中文 | 540 × 360 | 150% | 完成 | 7.5 px |

用未修改的 C9 和带修补的代码分别复测。完整范围包括上表两种尺寸和 1280 × 720、1440 × 900，中英文各测 100%、125%、150%。检查底部操作换行时正文滚动区是否让出足够空间，保留失败样本。原机只对修补后的组件测试窗口执行了这轮 72 点附加检查，尚不能认定为补丁引入的回归。

[V22 对齐修补与回归测试](v22-card.patch) 在 C9 之后单列，未计入报告中的七件成品。新测试在 C9 上测得「隐藏入口」比卡片中心高 6.57 像素。给换行容器增加 `s.AlignContent(s.Center)` 后，同一测试通过。用 Go 文件覆盖方式复跑组件包，142 条测试及子测试通过，无跳过。原机还在临时 Git 索引中验证补丁应用后的两个文件与测试输入逐字节一致。该结果尚待实际成品验证。

完成第 2 节原版复编后，在同一 PowerShell 会话的产品仓库新建独立工作树。先执行 `$fix = Join-Path $base 'R26-v22'` 和 `git worktree add --detach $fix $sha`，再执行 `git -C $fix apply --unidiff-zero --check "$docs/v22-card.patch"` 与 `git -C $fix apply --unidiff-zero "$docs/v22-card.patch"`。进入新工作树后运行 `go test -count=1 ./internal/components`，复测中英文、窄窗、125% 与 150% 的可见性和折行。保留 C9 目录。采用修补时按署名约定在新分支提交，重新构建、采集两种成品并更新摘要和逐项证据。

## 6　重现原机的易错步骤

| 范围 | 复测方法 |
| --- | --- |
| V03、V17 | 先记下实际可用、离线和待认证的目标，再检查行顺序、按钮文字和点击后的目标。不要只看右侧边缘 |
| V22 | 用隔离服务同时保持全局映射、数据库隧道和有进度的文件传输。核对三个占用来源、定位、隐藏与移除受阻。记录关闭、隐藏、移除和完成四个控件的位置。结束后逐一释放测试资源 |
| V23–V25 | 先建立与参考一致的分组和资源顺序，再检查四分屏、暂存恢复和双端传输。只复算左侧树无法证明面板相同 |
| 传输队列与悬停 | 打开传输页，看到队列标题及折叠按钮后再选择连接。分别在 100% 与 125% 检查并排和上下排列。用物理鼠标检查两端箭头的高亮、点击、上传下载与冲突恢复 |
| 编辑器负载 | 打开 24 份独立测试文件，四分屏切换 100 次，暂存其余 20 份，核对列表后再切换 100 次。逐份恢复、验证目标并关闭，再关闭四个分屏。分别记录标签栏、当前编辑区、页脚与窗口退出时刻 |
| 共享冲突 | 重跑 `TestExplicitReplacementAfterInheritedSave/entire`。再次遇到冲突时记录同一测试目录内的句柄和关闭顺序，保留首轮失败。避免对正在使用的配置目录试验 |
