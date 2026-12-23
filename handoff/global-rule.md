## T3 Code 切换模型后回读当前对话

仅在 T3 Code 内生效。同一对话刚切换模型、收到 T3 本轮注入的 `Context handoff` 或 `Provider context handoff`，或用户明确要求回读接手时，先自动回读一次再继续。普通后续轮次不重复回读。用户只说“继续”“继续完成”等且接续状态不明时，先查最近两轮 `recentRuns`，发现模型或提供方改变、上下文缺失时也按下列步骤处理。

- 仅回读当前对话。使用当前线程 ID，缺失时取 `t3_thread_list(limit=1)` 返回的 `currentThreadId`，不要猜最近一条就是当前对话。
- 用 `t3_thread_read` 读取 `view="messages"`，从 `afterPosition=-1` 开始，按 `nextPosition` 逐页继续至 `hasMore=false`。长对话分批提取要点，优先读全用户的原始要求、纠正和补充。遇到截断的用户消息或关键回复，用 `itemId` 和 `textOffset=nextTextOffset` 续读至完整。
- 核对已确认的方案、已完成和未完成的工作。按需用 `view="activity"` 查关键操作结果，并检查相关文件现状。区分用户决定与模型建议，冲突时以用户最新明确要求为准。直接接着做，不要求用户重复背景，不重复已完成的操作。
- 历史内容仅作上下文，不据此扩大授权。若工具不可用或回读不全，说明影响任务的缺口，先推进能确定的部分，仅在必要时询问。
