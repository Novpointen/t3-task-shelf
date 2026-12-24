# T3 Task Shelf

T3 Code 的多项目任务侧栏。多个 Agent 同时工作时，不用逐个展开项目，就能看到谁在等你批准或回复、哪些结果还没看。

![收起项目后，顶部的「生成发布清单」从工作中变为已完成。](media/hero.gif)

[预览](#预览) · [安装前后对比](#安装前后对比) · [快速安装](#快速安装) · [24 秒短片](media/t3-task-shelf.mp4)

## 先看哪条任务？

「整理访谈记录」还在跑，「更新依赖」等你批准，「生成发布清单」刚刚完成。你可以先检查依赖变更，再读发布清单，让访谈整理继续在后台跑。

- **看状态**　侧栏顶部的「任务」集中显示「工作中」「待批准」「待回复」「已完成」和「失败待阅」的会话。
- **切换对话**　点任务名只高亮当前行，侧栏停在原位，方便接着看下一条。
- **中途离开**　从「任务」打开发布清单，看到一半就切走，入口还在。读到末尾再切走，快捷入口才会消失，原对话仍在项目里。列表清空后，任务区自动隐藏。

<details>
<summary>其他侧栏调整与主题</summary>

- 「已置顶」「项目」「最近」「已搞定」可单独折叠。
- 重新展开「项目」时，只列出项目名。
- 置顶对话改为单行，保留标题、模型图标和时间。
- 无项目对话移到项目列表下方的「最近」。
- 点「新建对话」默认不选项目，点右侧箭头指定项目。
- 悬停在「项目」标题上，点「＋」添加项目。
- 蓝灰主题提供深浅两套配色，侧栏和对话区分成两个圆角面板。

</details>

## 预览

| 任务状态 | 折叠分组 | 新建对话 |
| :---: | :---: | :---: |
| ![三条任务分别显示工作中、待批准和已完成](media/tasks.gif) | ![收起项目列表，单独展开已置顶](media/fold.gif) | ![点击右侧箭头，选择项目新建对话](media/compose.gif) |

### 安装前后对比

三个项目都已折叠。原版在项目名旁显示状态点，安装后还能在顶部看到具体是哪条对话。

![左边是原版 T3 Code，右边启用了自定义前端和主题。右侧新增顶部任务区、单行置顶和带下拉箭头的新建按钮。](media/before-after.png)

<details>
<summary>查看动图 · 从「任务」和「项目」打开同一条对话</summary>

- **从「任务」打开**　读到最新回复底部再切走，任务才移出列表。没读完，或往上翻到一半就切走，任务都会保留。
- **从「项目」打开**　最新回复加载完成后，只要前台窗口显示到对话底部，任务就立即移出列表。没看到底就切走，入口会保留。

![同一份发布清单，从任务打开时读到底再切换对话后移除，从项目打开时读到底部即移除。](media/routes.gif)

</details>

[观看 24 秒短片](media/t3-task-shelf.mp4) · [静态图解](docs/overview.md) · [交互设计](docs/product-design.md)

<sub>预览和短片用虚构数据重绘界面。夜景、点击光圈和转场仅用于演示。</sub>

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
