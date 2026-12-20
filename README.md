# Parléo · 个人法语听力与对话教练

目标是每天能用自己的课本词汇练听力，在两周内做出一个可演示、可评估的 Agent 项目。首个演示场景是“用我学过的词写一段篮球故事，读给我听，听完用法语聊三轮”。

这是开发交接包。已包含可运行的离线词汇覆盖率基线和测试。尚未创建 Flutter 工程、连接模型或上线服务。所有示例数据均为测试用途。

## 从这里开始

1. 将本目录作为 Codex 项目根目录打开，在新会话中粘贴 START_HERE.md 中的指令。
2. 在根目录运行 python3 -m unittest discover -s tests -v 和 python3 coverage_demo.py。需要 Python 3.10+，不用密钥。
3. 每次开发结束看 STATUS.md，里面记录工作进度和下一步。可以直接说“继续 STATUS.md 中的下一步，按 AGENTS.md 执行”。

| 文件 | 用处 |
|---|---|
| AGENTS.md | Codex 项目指令和教学习惯 |
| docs/product.md | 真实学习痛点、用户故事、取舍 |
| docs/architecture.md | 系统边界、状态流转、数据模型和接口 |
| docs/audio.md | 真人音源、授权、口音和播放规则 |
| docs/roadmap.md | 14 天计划和求职演示 |
| docs/evaluation.md | 评测方法、失败案例和通过条件 |
| fixtures/lesson.json | 用学过的词做的小型测试课 |
| coverage_demo.py | 透明的词形匹配基线，可替换成正式实现 |

不要把真实录音、私人讲义、API 密钥或个人学习档案提交到公开仓库。
