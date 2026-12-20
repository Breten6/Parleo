# Parléo · 个人法语听力与对话教练

目标是每天能用自己的课本词汇练听力，在两周内做出一个可演示、可评估的 Agent 项目。首个演示场景是“用我学过的词写一段篮球故事，读给我听，听完用法语聊三轮”。

第 1–2 天已实现离线 FastAPI + LangGraph 演示。使用测试词库和固定模拟生成器，无需密钥。尚未接入 Flutter、模型或音频。

## 本地运行

在项目根目录执行，实测 Python 3.13。首次安装依赖需要联网。

```bash
python3.13 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m unittest discover -s tests -v
.venv/bin/python coverage_demo.py
.venv/bin/python -m uvicorn api:app --host 127.0.0.1 --port 8000
```

另开终端运行以下命令，也可访问 http://127.0.0.1:8000/docs 。

```bash
curl -sS http://127.0.0.1:8000/v1/stories -H 'Content-Type: application/json' -d '{"lesson_ids":["demo"],"topic":"basket","target_lemmas":["jeudi","matin"],"word_count":[20,30],"min_coverage":0.95,"max_new_lemmas":1}'
```

查看 history 中的 retry → ready。将 max_new_lemmas 改成 0 可复现三次失败。模拟只支持 basket，固定短文无法满足产品默认的 60–100 词，因此演示显式使用 20–30 词。ready 仅表示已检查的约束通过。新词和目标词按标准化词形近似，语法和等级未验证。

服务启动时加载 demo。POST /v1/vocabulary/import 接受 {"lesson_id":"extra","known_forms":["basket"]}，返回新增、重复和当前已知词形。可在请求中同时选择 demo 和 extra。仅限本机单用户单进程测试，重启清空导入。进度见 STATUS.md。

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
