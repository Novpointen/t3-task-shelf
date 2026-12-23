# T3 Task Shelf

在 T3 Code 里集中查看进行中和已完成的任务。换模型时，用回读规则找回长对话里遗漏的要求。

[安装侧栏](docs/install.md) · [试跑交接示例](handoff/README.md) · [回读规则](handoff/global-rule.md) · [下载 App 图标](icons/t3-task-shelf.icns)

![虚构示例。查看入场卡结果，切换模型后找回更新的场地和时间。](docs/overview.svg)

## 侧栏怎么用

- **任务**集中显示工作中、需处理和已完成的会话。从任务打开已完成的会话，切走后才移除快捷入口。从项目打开，看到最新回复末尾后就移除快捷入口。原会话仍在。
- **项目与置顶**可以独立折叠。点击任务时只有当前入口高亮，侧栏不会跳到项目里的同一会话。
- **新建对话**默认无项目，点右侧箭头选项目。项目标题旁的「＋」可新建项目。

仅适配 **macOS · T3 Code 0.1.17 指定构建 · 中文界面 · 按项目显示**。本项目是非官方扩展。主题、图标、回读规则和交接实验可以分开使用。

## 快速开始

```sh
git clone https://github.com/Novpointen/t3-task-shelf.git
cd t3-task-shelf
python3 build.py --check
python3 build.py
```

需要 Python 3.9+ 和本机官方桌面应用。检查通过后，导入 `dist/task-shelf.json`，再从「查看 → 使用自定义前端」选择 `dist/frontend`。自定义前端可以访问会话和命令，请在审阅后启用。升级前先切回内置前端。[安装、图标与恢复步骤](docs/install.md)

## 只想试跨模型交接？

以下示例只用 Python 标准库和虚构数据，无需安装 T3 Code 或配置模型密钥。

```sh
python3 handoff/relay.py
```

用户把甲场从 09:40 改到 10:25，随后又改到 10:40。示例会显示补回的原话、旧草稿被暂停的原因，以及一次超时后的核对结果。最终草稿应为 **10:40**，写入 **1** 次。

| 想做什么 | 入口 |
| --- | --- |
| 让接手模型按要求回读当前会话 | [可选的全局规则](handoff/global-rule.md) |
| 用自己的程序补齐遗漏原话、验证草稿操作 | [本地 Harness 和读取适配器](handoff/README.md) |
| 检查答复是否用对更正、写入是否越界 | [离线评测与虚构样例](handoff/README.md#离线评测工具) |

侧栏不会自动安装规则或拦截工具。Harness 仅控制示例里的内存草稿。[实验方法与局限](handoff/pilot/README.md)

## 开发与反馈

运行 `python3 -m unittest discover -s handoff` 测试交接逻辑。侧栏测试由 `python3 build.py --check` 执行。提交问题时请附 T3 版本、复现步骤与虚构数据，勿上传真实会话、凭据或应用包。

## 许可与来源

[MIT](LICENSE)。包含 [T3 Code](https://github.com/pingdotgg/t3code) 的适配片段与图形元素（[许可](licenses/t3-code.txt)），以及基于 [T3 Clawd](https://github.com/rohit3a/t3-clawd) 改写的主题（[许可](licenses/t3-clawd.txt)）。视觉灵感来自 Blake Connally 的 [JetBrains Islands](https://agentskins.app/skins/t3/jetbrains-islands)，未打包其主题文件。项目与上述作者及产品无官方隶属关系，相关商标归各自所有者。
