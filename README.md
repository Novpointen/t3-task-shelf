# T3 Task Shelf

**多任务并行时，知道哪件事该回来看看。换模型接手时，知道该按哪次修改继续。**

T3 Code 的非官方中文工作流扩展。侧栏按任务状态组织入口，跨模型回读规则帮助接手的 Agent 核对原始要求。两者可独立使用。

[项目介绍](docs/overview.md) · [产品设计与验证](docs/product-design.md) · [跨模型回读规则](handoff/global-rule.md) · [离线评测](handoff/README.md)

[下载一页项目介绍 PDF](docs/overview.pdf) · [下载四页产品设计与验证 PDF](docs/product-design.pdf)

![示意图，使用虚构项目与会话](docs/overview.svg)

## 从哪个问题开始

| 你遇到的情况 | 可以使用 | 兼容范围 |
| --- | --- | --- |
| 切回项目时找不到刚结束的任务 | 侧栏补丁和配套主题 | macOS，T3 Code **0.1.17** 指定前端构建，中文界面、按项目显示 |
| 模型切换后沿用已作废的要求 | [全局规则片段](handoff/global-rule.md) | 需要接手模型可调用 T3 线程读取工具 |
| 想区分模型读漏、读了没用和越权执行 | [交接轨迹评测器](handoff/) | Python 3.9+，纯本地，无模型调用 |

## 使用侧栏

1. **任务**集中显示进行中、需处理和已完成待查看的会话。打开完成结果后仍可在原位阅读，切换到另一会话才移出任务区。原项目和置顶入口保留，只有实际点击的入口高亮。
2. **已置顶、项目、最近、已搞定**可独立折叠。置顶会话以单行显示标题、模型图标和时间，隐藏设备名称与电脑图标。收起项目会隐藏全部项目，再展开时显示项目名称。项目和最近不显示总数，悬停或键盘聚焦操作按钮时显示「＋」。
3. **新建对话**默认无项目，右侧箭头选项目。当前环境不支持无项目会话时会打开选择器。项目标题的「＋」打开原生添加项目入口。

### 本地构建

需要 Python 3.9+ 和已安装的官方 macOS 桌面版。无需下载 npm 依赖。脚本从本机应用包提取静态前端，检查版本、主文件 SHA-256 与替换位置，使用应用自带的 Electron 运行测试。只有检查通过才生成新目录。不会修改应用包、用户配置或自动启用前端。

```sh
git clone https://github.com/Novpointen/t3-task-shelf.git
cd t3-task-shelf
python3 build.py
```

1. 打开 T3 Code 的「设置 → 主题 → 导入主题」，粘贴生成的 JSON。可运行 `pbcopy < dist/task-shelf.json` 复制。
2. 保存未发送的草稿。打开「查看 → 使用自定义前端…」，选择终端打印的 **dist/frontend** 目录。审阅代码后再选择「信任并使用」。自定义前端能访问对话、环境及命令执行能力，后续修改也会生效。请勿把目录交给不信任的程序修改。
3. 在中文界面使用「按项目」显示。运行一条测试会话，查看任务状态。没有任务时任务栏会自动隐藏。只导入主题无法新增上述交互。

[自定义前端官方指南](https://github.com/pingdotgg/t3code/blob/main/docs/user/custom-frontends.md) · [跨模型交接官方说明](https://t3.codes/docs/portable-handoffs)

### 版本、主题和恢复

- 只验证兼容性可运行 `python3 build.py --check`。自定义安装位置可传 `--app "/路径/T3 Code.app"`。重新构建请指定新目录，例如 `--output dist/v2`，并在桌面端重新选择。
- 公开版采用独立编写的蓝灰分区样式。想使用个人已有的双模式主题配色，可以传 `--palette "/路径/主题.json"`。仅读取 canvas、accent、colors、variants，不导入其 CSS。新建会话标题中的项目名与下划线采用蓝色，悬停或展开菜单时虚线变为实线。
- 前端是固定版本的本机副本。桌面端升级前建议先在「查看」中切回内置前端，再选回原主题。新版需要重新适配。校验不通过时请保留内置界面，勿跳过版本检查。切回后可删除自己生成的输出目录。
- 侧栏会在本机保存会话标识、运行标识和阅读状态。评测器只读指定的本地 JSON。项目不含聊天记录、应用安装包或遥测服务。启用回读规则会让当前接手模型接触更多历史文本，请先确认该模型可以处理这些内容。

### 可选的 macOS App 图标

<img src="icons/t3-task-shelf.png" alt="蓝灰渐变的 T3 图标" width="104" height="104">

[下载 macOS 图标（ICNS）](https://raw.githubusercontent.com/Novpointen/t3-task-shelf/main/icons/t3-task-shelf.icns) · [1024 × 1024 PNG](icons/t3-task-shelf.png) · [SVG 源文件](docs/optional-icon.svg)

图标可单独使用，构建脚本不会自动更换它。在 Finder 的「应用程序」中选中 T3 Code，按 ⌘I 打开「显示简介」，把下载的 ICNS 文件拖到窗口左上角的小图标上。要恢复默认图标，选中同一位置的小图标并按 Delete。若 Dock 仍显示旧图标，请退出并重新打开应用。

## 开发与验证

```sh
python3 handoff/test_audit.py
python3 handoff/audit.py handoff/example.json
python3 build.py --check
```

侧栏逻辑见 [shelf.js](sidebar/shelf.js)，版本适配见 [patch.py](sidebar/patch.py)。如要适配新版本，请单独核对新构建的选择器、原生事件和导航逻辑，补上回归测试。提交问题时请使用虚构数据，不要附带真实会话、访问令牌或构建产物。

## 许可与来源

[MIT](LICENSE)。包含 [T3 Code](https://github.com/pingdotgg/t3code) 的适配片段与图形元素（[许可](licenses/t3-code.txt)），以及基于 [T3 Clawd](https://github.com/rohit3a/t3-clawd) 改写的主题（[许可](licenses/t3-clawd.txt)）。视觉灵感来自 Blake Connally 的 [JetBrains Islands](https://agentskins.app/skins/t3/jetbrains-islands)，未打包其主题文件。项目与上述作者及产品无官方隶属关系，相关商标归各自所有者。
