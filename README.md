# T3 Task Shelf

在 T3 Code 的侧栏顶部，集中查看正在运行、等你处理和已完成待查看的会话。即使收起项目，也能找到刚完成的任务。

[安装与恢复](docs/install.md) · [功能介绍](docs/overview.md) · [交互设计](docs/product-design.md) · [下载 macOS 图标](https://raw.githubusercontent.com/Novpointen/t3-task-shelf/main/icons/t3-task-shelf.icns)

![侧栏示意图。任务区同时显示工作中的报名表单和已完成的入场卡。](docs/overview.svg)

## 侧栏怎么用

- **任务**　从「任务」打开已完成的对话，切到另一条对话时才移除快捷入口。从「项目」打开，最新回复加载完成且在前台显示到底部时，立即移除快捷入口。原对话始终保留。
- **分组**　已置顶、项目、最近和已搞定可独立折叠。同一条会话只高亮你点击的入口，从任务区打开时侧栏不会跳到项目位置。
- **新建对话**　主按钮默认新建无项目对话，右侧箭头用来选项目。将指针移到「项目」标题旁，点击「＋」即可添加项目。

仅适配 **macOS · T3 Code 0.1.17 指定构建 · 中文界面 · 按项目显示**。这是非官方扩展。主题和图标可以单独使用，任务区交互需要启用自定义前端。

## 快速开始

```sh
git clone https://github.com/Novpointen/t3-task-shelf.git
cd t3-task-shelf
python3 build.py --check
python3 build.py
```

需要 Python 3.9+ 和本机官方桌面应用。检查通过后，导入 `dist/task-shelf.json`，再从「查看 → 使用自定义前端」选择 `dist/frontend`。自定义前端可以访问会话和命令，请在审阅后启用。升级前先切回内置前端。[安装、图标与恢复步骤](docs/install.md)

## 开发与反馈

运行 `python3 build.py --check` 检查本机版本、前端补丁和侧栏交互。提交问题时请附 T3 Code 版本、复现步骤和虚构示例，勿上传真实会话、凭据或应用包。

## 许可与来源

[MIT](LICENSE)。包含 [T3 Code](https://github.com/pingdotgg/t3code) 的适配片段与图形元素（[许可](licenses/t3-code.txt)），以及基于 [T3 Clawd](https://github.com/rohit3a/t3-clawd) 改写的主题（[许可](licenses/t3-clawd.txt)）。视觉灵感来自 Blake Connally 的 [JetBrains Islands](https://agentskins.app/skins/t3/jetbrains-islands)，未打包其主题文件。项目与上述作者及产品无官方隶属关系，相关商标归各自所有者。
