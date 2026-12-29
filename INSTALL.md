# 安装和验收

本说明供使用者与 Codex 共同核对。目标是个人 Windows 环境，只安装当前文件夹里的 agent-memory-manager。请确认软件来自可信来源。

## 本地安装

1. 在项目根目录执行。阅读 setup.cjs、tools/discover.cjs 和待安装的文件，确认没有额外下载、计划任务、整盘扫描或覆盖已有技能的操作。本版优先使用当前 Codex 的 `CODEX_HOME`，未设置时用用户主目录下的 `.codex`。程序写入该目录下的 `skills\agent-memory-manager`。请以 `--check` 显示的绝对路径为准。
2. 检查运行环境。PowerShell 可使用下列命令。若缺少 Node.js 22+，先告知用户，未经同意不改系统。

```powershell
$runtime = Join-Path $HOME '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe'
if (-not (Test-Path -LiteralPath $runtime)) { $runtime = (Get-Command node.exe -CommandType Application -ErrorAction Stop).Source }
& $runtime .\setup.cjs --check
```

3. 用户已请求安装且目标路径正确时运行以下命令。若宿主需要授权，说明将向上一步显示的技能目录写入本技能。已安装同版时会回读验证，另一个版本或同名文件有改动时停止。不要删除旧文件来绕过检查。

```powershell
& $runtime .\setup.cjs --install
if ($LASTEXITCODE -eq 0) { & $runtime .\setup.cjs --verify }
```

也可以在 PowerShell 中直接运行 `.\install.cmd`，组合执行安装和验证。安装验证会调用本机的 codex.exe 查询技能列表，不发送对话。查看三项结果。

- `filesVerified` 为 true 表示文件完整、工作库可读。
- `recognized` 为 true 表示 Codex 只找到一份同名技能、文件路径匹配且已启用。false 表示未通过，null 表示本机没有可用的命令行程序或查询失败。
- 只有两项均通过才显示 `verified` 为 true。验证不会写入示例记忆。尚未验证时请参考第 4 步，勿反复安装。识别成功不代表模型已读手册。

4. 在 Codex 中输入 `$agent-memory-manager` 查看能否选到技能。如果当前对话暂未识别，先新建对话再尝试，必要时用户可自行重启 Codex。只在用户要求时打开界面。不要主动采集历史、添加排期、修改 AGENTS.md 或自动指定第二块磁盘。

## 验收与故障处理

- 在管理台新增一个岗位，写一条草稿，确认后在岗位手册查看。要验证自动调用，需要在目标 Codex 中实际执行一次 `read`，核对返回结果。退出管理台不会删除记忆。
- 若用命令操作，脚本在安装结果的 `destination` 目录下，位置为 `scripts\memory.cjs`。运行 `status` 显示数据位置与计数，`read 公共` 检查公共手册，`serve` 仅返回本机地址。完整命令见 [SKILL.md](agent-memory-manager/SKILL.md)。
- 服务失效请重新启动。多窗口同时修改时，被提示版本变化的窗口先刷新。若提示写入锁，先检查其他工作任务是否正在保存，勿在写入时删除锁文件。主文件损坏时不要覆盖，换空目录恢复。
- 恢复整库时，`restore-empty` 只接受已知来源的完整快照。新电脑默认库为空时可直接指定备份文件。要另开目录时，只在当前进程设置 `AMM_HOME`，后续所有命令和管理台需使用同一目录。该变量不设置时仍使用默认位置。格式与校验值可检查意外损坏，不能证明发件人身份。
- 0.1.2 或更早的版本可能装在 `$HOME\.agents\skills\agent-memory-manager`。如果检查结果提示已有同名技能，不要同时保留两份可用副本。经本人确认后，把旧版技能文件夹移到技能目录以外，再安装新版。
- 更换或卸载时，先检查数据与备份位置，再将本技能目录移出技能搜索路径即可停用。用户数据与安装目录分离。不要删除用户的整个 skills 目录，也不要把新版本覆盖到旧数据目录。

## 开发验收

`node tools/check.cjs` 在临时目录模拟新用户和换机，使用虚构数据，不写到正式库。验收目录路径显示在最后一行。运行 `node tools/preview.cjs` 重新生成离线体验页。
