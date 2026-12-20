# 开发进度

## 已完成 · 第 1–2 天

- api.py 加载 demo，提供内存 JSON 词表导入和 POST /v1/stories。story.py 负责约束预检、可替换生成器、LangGraph 重试和逐句结果。coverage_demo.py 共享分词与覆盖率计算。
- 复现步骤及完整 curl 见 README.md。Python 3.13 虚拟环境执行 .venv/bin/pip check 通过，.venv/bin/python -m unittest discover -s tests -v 通过 10/10。原始 python3 coverage_demo.py 实测 25/26，未知词 petit。
- 本机 Uvicorn + curl 返回 HTTP 200。模拟初稿 20/23，3 种未知词形。修正稿 20/21，剩 basket，目标命中 2/2，第二次 ready。测试验证连续三次失败后 needs_revision。服务验证后已停止。

## 已决策与限制

- 先在图外加载并冻结词表、预检约束。图内仅 draft 和 validate，最多生成三次，不放宽要求。模拟器固定篮球主题样例，只根据有无反馈切换文稿。结果不能代表真实模型表现。
- 暂按词形近似词元，未核验语法、等级或自然度。单进程内存导入仅供本机测试，无持久化或用户隔离。未接真实模型、音频或 Flutter。
- 保留 Flutter、Python、可替换 Qwen、真人单词与法语整句 TTS 分离、默认 fr-FR 的方向。

## 下一步 · 第 3 天

实现 Qwen 结构化输出适配器，先用固定响应测试解析、超时和格式错误，保留无密钥模式。真实调用前核对官方文档、预算与数据范围。后续再确认设备、语音供应商和真实课表。
