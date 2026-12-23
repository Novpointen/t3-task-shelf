# T3 Task Shelf

**刚跑完的那条对话，在哪个项目里？**

在 T3 Code 侧栏顶部，一眼看清哪些对话还在跑、哪些在等你处理、哪些刚刚完成。

![像素夜景中的 T3 Code 侧栏。收起所有项目后，生成发布清单仍在任务区从工作中变为已完成。](media/hero.gif)

[▶ 24 秒短片](media/t3-task-shelf.mp4) · [快速安装](#快速安装) · [静态图解](docs/overview.md) · [应用图标](https://raw.githubusercontent.com/Novpointen/t3-task-shelf/main/icons/t3-task-shelf.icns)

## 刚看完的任务，什么时候消失？

「整理访谈记录」还在跑，「生成发布清单」已经完成。试着从两个地方打开同一份清单，留意左上角的任务数。

![先从任务打开清单，切到访谈记录后任务数从 2 变成 1。再从项目打开清单，读到末尾时任务数立即变成 1。](media/routes.gif)

- **从「任务」打开**　阅读时入口留在原位。切到另一条对话，它才消失。
- **从「项目」打开**　最新回复加载完成，且在前台窗口显示到底部时，入口立即消失。没读到底就切走，下次还能在「任务」里找到它。

移除的只是快捷入口，**原对话一直留在项目里**。同一条对话只高亮你点的位置。最后一项移走后，整个任务区自动隐藏。

## 收起一组项目，开一条新对话

| 按需展开分组 | 选项目开聊 |
| :--- | :--- |
| ![深色侧栏中收起项目，展开已置顶，再展开项目时只显示项目名。](media/fold.gif) | ![浅色侧栏中点击新建对话右侧箭头，选择发布准备，在项目内新建对话。](media/compose.gif) |
| 已置顶、项目、最近、已搞定都能单独收起。重新展开「项目」时，只显示项目名。 | 点「新建对话」默认直接开始无项目会话。点右侧箭头选项目。 |

想添加项目？把指针移到「项目」标题上，点出现的「＋」。

<sub>动图和短片用虚构对话演示交互。像素夜景、点击光圈和转场仅用于演示。</sub>

## 快速安装

非官方扩展，适配 **macOS 上 T3 Code 0.1.17 的指定构建**。请使用中文界面和「按项目」视图。

**1. 在本机构建**　需要 Python 3.9+ 和已安装的官方桌面版。脚本会先校验版本并运行测试，不会改动应用包。

```sh
git clone https://github.com/Novpointen/t3-task-shelf.git
cd t3-task-shelf
python3 build.py
```

**2. 导入配色（可选）**　运行 `pbcopy < dist/task-shelf.json`，在「设置 → 主题 → 导入主题」里粘贴。单独导入主题只改变外观。

**3. 启用任务区**　保存草稿，在「查看 → 使用自定义前端…」选择生成的 `dist/frontend`。新开一条测试对话，运行时就能看到「任务」。

> 自定义前端可以访问会话、环境并执行命令。请先审阅代码，再选择「信任并使用」。升级 T3 Code 前，先切回内置前端。

[安装与恢复](docs/install.md) · [交互设计](docs/product-design.md) · [反馈问题](https://github.com/Novpointen/t3-task-shelf/issues)

如需单独检查兼容性和交互，运行 `python3 build.py --check`。反馈时请附版本、复现步骤和虚构示例，勿上传真实会话、凭据或应用包。

## 许可与来源

[MIT](LICENSE)。包含 [T3 Code](https://github.com/pingdotgg/t3code) 的适配片段与图形元素（[许可](licenses/t3-code.txt)），以及基于 [T3 Clawd](https://github.com/rohit3a/t3-clawd) 改写的主题（[许可](licenses/t3-clawd.txt)）。视觉灵感来自 Blake Connally 的 [JetBrains Islands](https://agentskins.app/skins/t3/jetbrains-islands)，未打包其主题文件。项目与上述作者及产品无官方隶属关系，相关商标归各自所有者。
