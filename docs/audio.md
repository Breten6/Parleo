# 语音与播放

## 单词

先查询许可允许复用的本地录音，再查法语 Wiktionnaire 的法语词条和 Lingua Libre / Wikimedia Commons 文件，最后可选 Forvo。严格验证语言 fr、目标词、词义对应的读音及说话人地区信息。法语词典也可能收录其他语言，不能只看域名。词组录音不能冒充单词。未验证时不自动播放，返回 missing 或 needs_review。优先法国口音，地区未知时如实标示，不伪造标签。允许用户选择另一位说话者或报告错误。

保存原始文件页、贡献者、许可证链接、修改说明及播放授权。Commons 用 MediaWiki imageinfo 查询 url 和 extmetadata，逐文件核对许可。Forvo 需密钥，文档注明音频链接有效两小时且不得缓存音频，过期后重新请求。避免将短期链接写进长期播放列表。先不启用付费服务。

- https://fr.wiktionary.org/wiki/jeudi#Prononciation
- https://commons.wikimedia.org/wiki/File:LL-Q150_(fra)-LoquaxFR-jeudi.wav
- https://www.mediawiki.org/wiki/API:Imageinfo
- https://api.forvo.com/documentation/general-information/
- https://api.forvo.com/plans-and-pricing/

## 整句

单词真人模式与句子合成分开。句子使用明确指定 fr-FR 的法语 TTS，首选候选 Google Cloud，后续可切 fr-CA。整句合成以保留节奏和连音，不拼单词，不读出中文释义、Markdown、IPA 或英文。标示“合成语音”。录音识别可用 Whisper 法语模式。首次外发个人语音前说明去向，默认不持久化原音。不要假设 ASR 永远正确。

- https://cloud.google.com/text-to-speech/docs/voices

## 播放器

速度 0.75、0.9、1.0 倍起步；间隔 0.5–5 秒；重复 1–10 次；间隔从上一条播完开始计时。用完成事件驱动队列，取消、暂停、跳过都要清理旧计时器。测试锁屏、来电中断、耳机断连与恢复。默认不监听跟读。泛听、精听、跟读、辨音和盲听共用同一个队列。对话时播放和录音互斥。
