# 系统设计草案

## 运行边界

Flutter + just_audio 管理播放队列、计时、前后台和录音按钮。后端用 Python、FastAPI、Pydantic。LangGraph 负责任务规划和状态分支。通过统一接口接 Qwen，测试时注入固定响应。数据目标为 PostgreSQL，离线开发可先用 SQLite。精确词表过滤用 SQL，等课程文档检索确有需要时再引入 pgvector、LangChain。工具先写成普通函数，MCP 只封装已有能力。部署目标 Docker Compose + GitHub Actions + pytest。

## 一次请求的生命周期

1. 接收用户意图，解析成结构化任务。规则明确时直达工具，含糊时发一次澄清请求，不能猜测课次。
2. 读取用户档案和本次词表快照，选择目标词和错误记录。每次请求冻结快照，验证时不能把刚生成的生词加入已知集合。
3. LangGraph 状态建议包含 request_id、mode、lesson_ids、constraints、known_forms、target_lemmas、attempt、sentences、violations、metrics、audio_refs、status。状态只存音频引用。
4. 短文子图：load_profile → plan → draft → validate。合格则 ready，超标且生成次数不足 3 则带具体违规词或句子返回 draft。三次总尝试后 needs_revision，显示实际结果和可选放宽条件。不要自动放宽。合格后才调用语音合成。检查点恢复时避免重复计费或重复写记录。
5. 单词请求直接走 lookup_pronunciation。对话子图读取故事和最近几轮，等待提交，转写并确认，生成回答，按级别核验，法语合成，等待下一轮。允许停止和重放，识别不清则请求再说一次。
6. 评估节点只根据已完成练习更新学习记录。第一版可用明确规则，例如答错次日复习，连续两次正确延长间隔。界面可查看原因。

## 数据和接口建议

- learners(id, level, locale, correction_mode, settings)
- vocabulary(learner_id, lesson_id, lemma, forms, pos, ipa, phonemes, en, zh, status, next_review_at)
- recordings(id, word, lang, region, speaker, provider, page_url, license, expires_at, cache_allowed)
- stories(id, learner_id, sentences, constraints, vocabulary_snapshot, metrics, version)
- sessions(id, learner_id, story_id, mode, state, updated_at)
- events(id, session_id, request_id, kind, item, result, created_at)，用唯一事件键去重

| 接口 | 结果 |
|---|---|
| POST /v1/vocabulary/import | 新增、重复、待确认的词 |
| GET /v1/pronunciations?word=jeudi&lang=fr | 候选录音与授权信息或缺失原因 |
| POST /v1/stories | 逐句文本、覆盖率、未知词、尝试次数、状态 |
| POST /v1/playlists | 授权音频引用、播放顺序、每段时长和间隔 |
| POST /v1/sessions/{id}/turns | 本轮法语、音频引用、可选纠错 |
| POST /v1/events | 记录答题或播放事件，去重后返回下一次建议 |

短文请求示例

~~~json
{"lesson_ids":["demo"],"topic":"basket","level":"A1","target_lemmas":["jeudi","matin"],"min_coverage":0.95,"max_new_lemmas":3,"grammar":["present"],"word_count":[60,100]}
~~~

演示词表很小，单元测试应使用更短且可满足的约束。返回时区分模型生成的内容和程序计算的指标。同一用户不同会话要能读到过去成绩，不同用户要隔离。

## 覆盖率与语法

已知词次 / 有效总词次，重复出现也计入分母。新增词数量按不同未知词元计，另报目标词命中率。分数用原值校验，展示时才四舍五入。标准化 Unicode、大小写和撇号，保留重音，不能把 jeune 和 jeûne 合并。基线只识别声明过的词形；正式版本需处理省音、缩合、连字符、词性歧义和未学变位。语法校验先限定可测的规则，未知项标为未验证。举例，60 词要求 95% 已知且必须用 5 个不同新词不可同时满足，生成前应提示调整长度或目标。
