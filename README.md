# T3 Task Shelf

T3 Code 的多项目任务侧栏。收起项目后，仍能看到每条任务的名称和状态。

![项目收起时，打开刚完成的发布清单，再切回版本计划。任务数从 3 变成 2。](media/hero.gif)

[预览](#预览) · [安装前后对比](#安装前后对比) · [快速安装](#快速安装) · [24 秒短片](media/t3-task-shelf.mp4)

<sub>录自 T3 Code 0.1.17 前端。项目、对话和任务状态均为演示数据。当前主题保留了左上角的「T3 Clawd」字样。</sub>

## 改了什么

- 侧栏顶部新增「任务」，集中显示各项目正在运行、待处理和刚完成的对话。
- 任务名旁标明状态，包括「工作中」「待批准」「待回复」「已完成」「失败待阅」。
- 点开任务只高亮当前行，侧栏不会跳到对应项目。
- 已读任务自动移出列表，原对话留在项目里。列表为空时隐藏「任务」。
- 「已置顶」「项目」「最近」「已搞定」可单独折叠。
- 重新展开「项目」时，只列出项目名。
- 置顶对话改为单行，保留标题、模型图标和时间。
- 无项目对话移到项目列表下方的「最近」。
- 点「新建对话」默认不选项目，点右侧箭头打开项目选择器。
- 悬停在「项目」标题上，点「＋」添加项目。
- 蓝灰主题提供深浅两套配色，侧栏和对话区分成两个圆角面板。

## 预览

| 任务状态 | 折叠项目 | 置顶与最近 |
| :---: | :---: | :---: |
| ![更新依赖变为待批准，生成发布清单变为已完成](media/tasks.gif) | ![展开发布准备，收起并重新展开整个项目列表](media/fold.gif) | ![单独收起已置顶并展开最近](media/pins.gif) |

### 安装前后对比

**左图 · 原版 T3 Code**　收起项目后，项目名旁的彩色圆点提示任务状态。

**右图 · T3 Task Shelf**　同样收起这三个项目，顶部仍列出每条任务的名称和状态。

![同一窗口尺寸下的侧栏截图。左为原版，右为启用任务区和蓝灰主题后。](media/before-after.png)

查看完整截图　[原版 T3 Code](media/original.png) · [启用 T3 Task Shelf 后](media/shelf.png)

<details>
<summary>新建对话 · 选择项目</summary>

点「新建对话」右侧的箭头，在窗口中央选「客户端」。

![打开项目选择器，选择客户端，进入该项目的新对话。](media/compose.gif)

</details>

<details>
<summary>已完成的任务 · 从两个入口打开同一条对话</summary>

下面两段演示都从 3 条任务开始。

- **从「任务」打开**　切换到另一条对话后，已完成的任务才移出列表。
- **从「项目」打开**　最新回复加载完成后，前台窗口显示到对话底部时立即移除。没看到底就切走，入口会保留。

![先从任务打开发布清单并切回版本计划，再演示从发布准备项目打开同一条对话。](media/routes.gif)

</details>

[观看 24 秒短片](media/t3-task-shelf.mp4) · [截图与录制说明](docs/overview.md) · [交互设计](docs/product-design.md)

## 快速安装

任务区需要自定义前端。仅适配 **macOS 版 T3 Code `0.1.17` 指定构建**，使用中文界面和「按项目」视图。需要 Python 3.9+。

1. 在本机构建。脚本会校验已安装的官方应用并运行测试，不修改应用包。

   ```sh
   git clone https://github.com/Novpointen/t3-task-shelf.git
   cd t3-task-shelf
   python3 build.py
   ```

2. **启用任务区**　保存草稿，在「查看 → 使用自定义前端…」选择 `dist/frontend`。审阅代码后点「信任并使用」。
3. **导入主题（可选）**　运行 `pbcopy < dist/task-shelf.json`，在「设置 → 主题 → 导入主题」里粘贴。单独导入主题只改变外观。

> 自定义前端可以访问会话、环境并执行命令。升级 T3 Code 前，先在「查看」中切回内置前端。

[安装与恢复](docs/install.md) · [下载 macOS 图标](https://raw.githubusercontent.com/Novpointen/t3-task-shelf/main/icons/t3-task-shelf.icns)

## 反馈

运行 `python3 build.py --check` 可单独检查兼容性和侧栏交互。[提交问题](https://github.com/Novpointen/t3-task-shelf/issues)时请附版本号、复现步骤和虚构示例，勿上传真实会话、凭据或应用包。

## 许可与来源

[MIT](LICENSE)。包含 [T3 Code](https://github.com/pingdotgg/t3code) 的适配片段与图形元素（[许可](licenses/t3-code.txt)），以及基于 [T3 Clawd](https://github.com/rohit3a/t3-clawd) 改写的主题（[许可](licenses/t3-clawd.txt)）。视觉灵感来自 Blake Connally 的 [JetBrains Islands](https://agentskins.app/skins/t3/jetbrains-islands)，未打包其主题文件。项目与上述作者及产品无官方隶属关系，相关商标归各自所有者。
