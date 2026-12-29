'use strict';
const messages = {
  navBook:["我的教材","Textbook"],navLibrary:["我的词库","Vocabulary"],navListen:["磨耳朵","Listening"],
  bankHint:["点击单词查发音，勾选单词练听力","Tap a word to look it up. Check words to practise."],
  addHint:["输入法语单词，用空格、逗号或换行分隔","Separate French words with spaces, commas or line breaks"],
  addWords:["加入词库","Add words"],searchWord:["搜索法语单词","Search French words"],
  bankAll:["全部","All"],studied:["已学","Studied"],master:["已掌握","Mastered"],revise:["待复习","Review"],
  removeTerm:["移除","Remove"],emptyBank:["没有匹配的词，可以从随身读或教材加入。","No matching words. Add some from the reader or textbook."],
  sendWords:["去磨耳朵 · {0}","Practise · {0}"],
  limitFocus:["必用词合计最多 12 个，请减少勾选或清理已有必用词。","Use up to 12 required words, including those already in Listening."],
  addedTerms:["新增 {0} 个词，已有词保留原状态。","Added {0} words. Existing statuses are unchanged."],
  collectChapter:["本课词汇加入已学","Add lesson to Studied"],hearChapter:["用本课磨耳朵","Listen with this lesson"],
  collectHint:["点 ＋ 收入已学","Tap ＋ to add to Studied"],
  linkHint:["仅按已掌握的词计算覆盖率。可从词库勾选待复习的词加入必用词。","Coverage uses only mastered words. Pick review words in Vocabulary to practise them."],
  storageFail:["保存失败，请检查浏览器存储。","Could not save. Check browser storage."],
  snapshot:["生成时掌握词次 {0}/{1} · {2}%　＋ 表示当时的表外词。","At generation: {0}/{1} mastered tokens · {2}%. ＋ marks unlisted forms."],
  storyZh:["中文机译","Chinese translation"],
  composeTitle:["定制磨耳朵文章","Personal listening story"],
  topicLabel:["想听什么？","Story prompt"],
  topicHint:["例如，在巴黎的咖啡馆认识一位新朋友，用简单的现在时对话。","Meet a new friend at a café in Paris. Use simple present tense."],
  focusLabel:["必须用到的法语词形（最多 12 个）","Required French words (up to 12 forms)"],
  chapterOpt:["跟随进度 · 累计 {0} 个词条 · {1}","Use {0} entries through {1}"],
  chapterOff:["在「我的教材」选课后自动跟随进度","Select a lesson in Textbook to follow progress"],
  mastered:["我已掌握的词 · {0} 个　编辑词表","Mastered forms · {0}　Edit"],
  masterHint:["用空格或逗号分隔，只保留你确认掌握的词。生成时自动保存，教材词和练习词不会自动计入。","Separate confirmed forms with spaces or commas. Saved on generation. Lesson and practice words are not automatically mastered."],
  takeKnown:["复制已保存的个人词表供核对","Copy saved personal vocabulary for review"],
  saveMaster:["保存掌握词表","Save mastered forms"],
  noPersonal:["还没有保存个人词表，可直接在上方录入。","No saved personal vocabulary. Enter words above."],
  courseScope:["教材范围","Course"],unrated:["未标记","Unrated"],
  advance:["学完，进入下一课","Finish & advance"],
  extendedStory:["长文 · 1,000–1,200 词","Long · 1,000–1,200 words"],
  replaceDraft:["用新长文替换未完成的草稿？","Replace the unfinished story?"],
  pauseDraft:["本段后暂停","Pause after section"], resumeDraft:["继续上次长文（{0} 词）","Resume story ({0} words)"],
  draftView:["查看法语草稿","View French draft"],useDraft:["按现有草稿试听（未达标）","Listen to draft (unmet targets)"],
  draftTime:["长文需要几分钟，请保持页面打开。每段会自动保存，暂停后可按原条件继续。","Keep this page open for several minutes. Each section is saved. Resume with the original settings."],
  discardDraft:["删除未完成的长文","Discard unfinished story"],
  confirmDiscard:["确定删除未完成的长文？","Discard the unfinished story?"],
  writingLong:["长文已写 {0} 词，正在续写 · 目标 1,000–1,200 词","{0} words written · Continuing to 1,000–1,200"],
  pausedDraft:["已暂停，草稿和原条件已保留。","Paused. Draft and original settings saved."],
  draftFail:["本段生成失败，已保留前文。可继续上次长文。","Section failed. Resume the saved draft."],
  storyBusy:["本机正在生成另一篇文章，请稍后继续。","Another story is in progress. Try again shortly."],
  lengthFail:["篇幅 {0} 词，目标 {1}–{2}","Length {0}, expected {1}–{2}"],
  coverageFail:["掌握覆盖率 {0}%，目标 ≥95%","Mastered {0}%, need ≥95%"],
  newFail:["表外词 {0} 个，最多 3 个","{0} outside vocabulary, maximum 3"],
  targetFail:["缺少 {0}","Missing {0}"],
  longStory:["标准 · 60–100 词","Standard · 60–100 words"],
  shortStory:["短篇 · 20–45 词","Short · 20–45 words"],
  strictStory:["严格 · ≥95% 已掌握，最多 3 个新词","Strict · ≥95% mastered, ≤3 new forms"],
  freeStory:["自由练习 · 不限生词","Practice · No vocabulary limit"],
  composeNow:["生成文章和音频","Create story & audio"],
  restoreStory:["载入上次生成的文章","Load last story"],
  forgetStory:["删除上次文章","Delete last story"],
  importVoice:["阅读导入 · {0} 合成朗读","Reader · {0} synthesis"],
  storyVoice:["本机 Qwen 生成 · {0} 合成朗读 · 中文机译","Local Qwen · {0} synthesis · Chinese translation"],
  storyWait:["本机正在写作并核对词表，最多尝试 3 次…","Writing and checking locally, up to 3 attempts…"],
  localVoice:["改用本机 Thomas","Switch to local Thomas"],
  trimStory:["精简重复句","Remove repetitive lines"],
  originalStory:["恢复原文","Restore original"],
  trimmed:["已略过 {0} 句，原文保留","Skipped {0} lines. Original kept."],
  trimFailed:["精简失败，原文仍可播放。","Could not trim. Original still playable."],
  hearDraft:["▶ 播放已写部分","▶ Play written part"],
  loadingLine:["加载中…","Loading…"],
  retryLine:["本句合成失败，点播放重试或切到下一句。","Speech failed. Press play to retry or go to the next line."],
  storySound:["正在合成第 {0} / {1} 句…","Synthesizing {0} / {1}…"],
  storyReady:["已就绪，点播放开始听。","Ready. Press play to listen."],
  storyFailed:["本机生成失败，请检查 Ollama 和本地模型，或稍后重试。","Generation failed. Check Ollama and the local model or retry."],
  storyAudioFail:["音频生成失败，可点载入上次文章重试。","Audio failed. Reload the last story to retry."],
  storyEmpty:["请录入练习词、已掌握词或勾选本课词汇。","Enter practice or mastered words, or select a lesson."],
  storySizeError:["练习词最多 12 个，已掌握词最多 2000 个。","Limit practice to 12 forms and mastered vocabulary to 2,000."],
  storyLimitError:["这些条件无法同时满足，请减少必用生词或选择自由练习。","Reduce required new words or choose unrestricted practice."],
  storyRetry:["草稿未达标 · {0}","Draft missed targets · {0}"],
  storyStats:["已掌握词次 {0}/{1}（{2}%） · 表外词 {3} 个 · 生成 {4} 次","Mastered tokens {0}/{1} ({2}%) · {3} unlisted forms · {4} attempts"],
  storyMissing:["未用到的必用词 · {0}","Missing required forms · {0}"],
  storyOutside:["表外词（最多显示 40 个）· 点词放入随身读","Unlisted forms (first 40) · Tap to open reader"],
  storySaved:["已保存掌握词表","Mastered forms saved"],
  storyStorage:["浏览器存储不足，请检查可用空间。","Browser storage unavailable."],
  useLesson:["学习这课","Study lesson"],
  student:["学生用书","Student book"],workbook:["练习册","Workbook"],answers:["练习册答案","Answer key"],
  recordings:["教材原声与文本","Textbook recordings"],
  unitExtra:["单元补充","Unit extras"],allMedia:["全部","All tracks"],
  trackBack:["上一段","Previous"],trackNext:["下一段","Next"],
  trackLoop:["单段循环","Loop track"],trackAuto:["连续播放","Autoplay next"],
  mediaFail:["无法播放，请检查文件或点播放器重试。","Check the file or press play to retry."],
  sourcePage:["第 1 册 · {0} · 书中第 {1} 页 · PDF 第 {2} 页","Volume 1 · {0} · Book p. {1} · PDF p. {2}"],
  printedWords:["教材词条和本阶段关联资料合并去重，未评估掌握度。点词可查读音和翻译。","Textbook entries and linked notes, deduplicated. Tap to look up. No mastery assessment."],
  phoneticWords:["语音例词选录，单独累计，不计入正课。点词可查读音和翻译。","Selected pronunciation examples, counted separately from regular lessons."],
  chapterTitle:["章节词汇","Chapter vocabulary"],
  thisLesson:["本课全部","This lesson"],
  freshTerms:["本课新增","New this lesson"],
  oldTerms:["往课复现","Seen before"],
  allTerms:["本册截至本课","Volume to date"],
  chapterCount:["本课 {0} · 新增 {1} · 复现 {2} · 累计 {3} 个词条","This lesson {0} · New {1} · Repeated {2} · Total {3} entries"],
  chapterOnly:["本课 {0} 个词形","This lesson · {0} forms"],
  chapterHint:["仅统计已关联资料中的选定词形，未评估掌握度。点词可在随身读中查询。","Selected forms from linked materials only. No mastery assessment. Tap a word to look it up."],
  orderHint:["无法排序或编号写法冲突的课不参与跨课统计。请统一使用数字编号。","Use consistent numeric labels. Ambiguous chapters are excluded from cross-lesson totals."],
  emptyScope:["此范围暂无词汇","No words in this range"],
  chapterCoverage:["本册截至当前课的词表在这篇听力中匹配 {0} / {1} 词次。","Volume vocabulary matches {0} / {1} tokens in this listening exercise."],
  forvoMode:["Forvo · 真人查询","Forvo · Human voices"],
  thomasMode:["合成朗读","Synthetic voice"],
  forvoAction:["查真人发音和翻译","Pronunciation & translation"],
  forvoHint:["点下方文字前往 Forvo ↗ 仅发送所点的内容。","Tap a phrase or word to open Forvo ↗ Only that text is sent."],
  forvoHelp:["在法语区找标有 France 的录音，点播放。若没有原句，请划选短语重查，或手动选择合成朗读。","Look for France in the French results and press play. If missing, select a shorter phrase or choose Thomas manually."],
  forvoCredit:["本机参考音标 · eSpeak NG　中文机译 · Qwen","Local reference IPA · eSpeak NG　Chinese translation · Qwen"],
  readerTitle:["法语随身读","French reader"],
  clearReader:["清空","Clear"],
  readPicture:["＋ 识别图片","＋ Read image"],
  readHint:["输入法语，或在下方粘贴截图。可修改识别结果，点选一行或划选片段。未选时处理全文。","Type French or paste a screenshot below. Edit the text, tap a line or highlight a passage. With no selection, the full text is used."],
  readNow:["▶ 朗读并翻译","▶ Read & translate"],
  slowRead:["Thomas · 慢速","Thomas · Slow"],
  normalRead:["Thomas · 跟读","Thomas · Practice"],
  fastRead:["Thomas · 正常","Thomas · Natural"],
  readExample:["试试例句","Try example"],
  readCredit:["本机处理 · Thomas 合成语音 · eSpeak NG 参考音标 · Qwen 中文机译，仅供参考","On device · Thomas synthetic voice · eSpeak NG IPA · Qwen Chinese translation · For reference"],
  readLimit:["请选择 1–500 个字符的法语，去掉中文和特殊符号。","Select 1–500 characters of French without Chinese or special symbols."],
  readScan:["正在本机识别…","Recognizing locally…"],
  readFail:["识别失败，请换用 12 MB 以内的清晰 PNG 或 JPEG，或手动输入。","Try a clearer PNG or JPEG up to 12 MB, or type the text."],
  readCheck:["请核对文字，点选要读的法语。","Check the text and select French to read."],
  readBusy:["处理中…","Working…"],
  ipaFail:["音标暂不可用，请检查 eSpeak NG。","IPA unavailable. Check eSpeak NG."],
  translationFail:["翻译暂不可用，请检查本机 Ollama 和本地模型 后重试。","Check local Ollama and the local model, then retry."],
  speechFail:["朗读失败，请检查 Mac 的 Thomas 法语语音。","Check the Thomas French voice on your Mac."],
  tapAudio:["请点音频播放键。","Press play on the audio player."],

  book: ["我的教材 · 你好！法语","My textbook · Ni Hao! Fayu"],
  volume: ["册次 / 版本","Volume / edition"],
  unit: ["单元 · Unité","Unit"],
  lessonNumber: ["课次 · Leçon","Lesson"],
  setPosition: ["设为当前课","Set current lesson"],
  noPosition: ["填写老师正在讲的册次、单元和课次。可填写 0。","Enter the volume, unit and lesson your teacher is covering. Zero is allowed."],
  position: ["{0} · 单元 {1} · 第 {2} 课","{0} · Unit {1} · Lesson {2}"],
  current: ["当前课　{0}","Current lesson · {0}"],
  noNotes: ["在下方导入本课 PPT 或粘贴课堂笔记，保存前核对课次。","Import slides or paste class notes below. Check the lesson before saving."],
  linked: ["关联到 {0}","Link to {0}"],
  assign: ["移到当前课","Assign to current lesson"],
  unlink: ["解除课次关联","Unlink lesson"],
  movePrompt: ["确认将这份资料关联到 {0}？","Link these notes to {0}?"],
  stats: ["本课 {0} 份资料 · {1} 个词形 · {2} 道填空","Materials: {0} · Word forms: {1} · Gap fills: {2}"],
  exercise: ["课堂原句填空","Complete the class sentence"],
  fillHint: ["填入法语原词","Enter the French word"],
  verify: ["核对","Check"],
  showTerm: ["看原词","Reveal"],
  nextTerm: ["换一题","Next"],
  exact: ["和原句一致","Matches the original"],
  retryTerm: ["与原句不同，请检查拼写和重音。","Try again. Check spelling and accents."],
  notes: ["本课词汇、语法线索与例句","Vocabulary, grammar clues and examples"],
  noExamples: ["没有可用于填空的原句。可再添加带句末标点的法语例句。","Add a French sentence with final punctuation to practice gap fills."],
  title: ["Parléo · 法语听力", "Parléo · French listening"],
  tag: ["FR · 法国法语　/　本机练习", "French (France) · Local practice"],
  import: ["＋ 导入课程 PPT 图片", "＋ Import slide images"],
  library: ["本机识别 · 我的课程", "On-device OCR · My courses"],
  instructions: ["每次选一节课的截图。可多选、拖入或粘贴，按添加顺序整理。原图不保存，确认后文字仅存本浏览器。", "Select, drop or paste screenshots from one lesson in order. Images are discarded. Confirmed text stays in this browser."],
  choose: ["选择图片 · PNG / JPEG · 每张最多 12 MB", "Choose images · PNG / JPEG · 12 MB each"],
  manual: ["粘贴文字", "Paste text"],
  name: ["课程名称", "Course name"],
  hint: ["点击取消或恢复选择。已在词表的词会标出。识别可能混入其他语言，请核对。", "Tap a word to toggle it. Known words are marked. Check for words from other languages."],
  all: ["全选", "Select all"],
  none: ["清空选择", "Deselect all"],
  merge: ["同时把所选词加入词库（已学）", "Also add selected words to Studied"],
  confirm: ["确认保存本课", "Save course"],
  discard: ["放弃草稿", "Discard draft"],
  prev: ["上一句", "Previous"],
  play: ["▶ 播放", "▶ Play"],
  next: ["下一句", "Next"],
  speed: ["速度", "Speed"],
  repeat: ["每句", "Repeats"],
  gap: ["间隔", "Gap"],
  loop: ["整篇循环", "Loop lesson"],
  listen: ["逐句精听", "Listen sentence by sentence"],
  hide: ["隐藏原文", "Hide text"],
  translate: ["中文释义", "English translation"],
  vocab: ["词表与真人发音查询", "Vocabulary and human recordings"],
  save: ["保存本机词表", "Save vocabulary locally"],
  hear: ["▶ 听问题", "▶ Play question"],
  check: ["核对关键词", "Check keyword"],
  reveal: ["看参考答案", "Show answer"],
  record: ["录音跟读", "Record yourself"],
  privacy: ["录音仅在本页回放，不上传、不评分", "Recordings stay on this page. No uploads or scoring."],
  courseScope:["教材范围","Course"],unrated:["未标记","Unrated"],
  advance: ["下一题", "Next question"],
  review: ["我的复习", "My review"],
  reset: ["清空练习记录", "Clear history"],
  personalList:["我的个人词表","My personal vocabulary"],
  wordSaved:["已保存","Saved"],
  footer: ["合成语音 · 词形匹配仅供参考 · 词库与课次可选同步", "Synthetic voice · Word matching is approximate · Optional vocabulary and lesson sync"],
  defaultTitle: ["默认取第一页标题", "Defaults to the first slide title"],
  inputWords: ["粘贴已知法语词形，用空格或逗号分隔", "Paste known French words separated by spaces or commas"],
  inputAnswer: ["输入法语回答", "Answer in French"],
  times: ["{0} 遍", "{0}×"],
  seconds: ["{0} 秒", "{0} s"],
  pause: ["Ⅱ 暂停", "Ⅱ Pause"],
  resume: ["▶ 继续", "▶ Resume"],
  waiting: ["间隔 · ", "Gap · "],
  pass: ["第 {0} 遍", "Pass {0}"],
  done: ["已听完 · 试试下面的三道题", "Finished · Try the three questions below"],
  playError: ["无法播放，请检查音频文件或再次点击播放。", "Playback failed. Check the audio or try again."],
  show: ["显示原文", "Show text"],
  pending: ["真人录音待核验，暂不播放。", "Human recording pending review. Playback disabled."],
  missing: ["本机目录暂无真人录音。", "No human recording in the local catalog."],
  lookupError: ["查询失败，请重试。", "Lookup failed. Try again."],
  due: ["待复习 {0} 项 · 点击重新作答，连续两次命中后移出。", "To review: {0}. Tap to retry. Match twice in a row to clear."],
  empty: ["暂无待复习题。只听故事不会改变复习记录。", "Nothing to review yet. Listening alone does not change your record."],
  card: ["第 {0} 题", "Question {0}"],
  round: ["听力问答", "Listening quiz"],
  hit: ["命中关键词", "Keyword matched"],
  miss: ["已加入复习", "Added to review"],
  example: ["参考回答", "Sample answer"],
  again: ["再练一轮", "Practice again"],
  continue: ["下一题 →", "Next question →"],
  resetPrompt: ["清空本浏览器的问答记录？", "Clear quiz history in this browser?"],
  rerecord: ["重新录音", "Record again"],
  stop: ["■ 停止录音", "■ Stop recording"],
  mic: ["麦克风不可用，可以直接输入文字。", "Microphone unavailable. Type your answer instead."],
  voice: ["合成语音", "Synthetic voice"],
  loadError: ["课程加载失败，请刷新页面。", "Could not load lessons. Refresh the page."],
  topics: ["每页主题", "Slide headings"],
  grammar: ["语法线索", "Grammar clues"],
  examples: ["例句", "Examples"],
  candidates: ["候选词形 · {0}", "Suggested words · {0}"],
  known: ["已有", "Known"],
  paste: ["核对识别结果，或粘贴课程文字", "Check the extracted text or paste your notes"],
  remove: ["移除", "Remove"],
  scanning: ["本机识别中 {0} / {1}", "Reading locally {0} / {1}"],
  limit: ["每张图片最多 12 MB", "Maximum 12 MB per image"],
  blank: ["未识别到文字", "No text detected"],
  scanned: ["本批识别成功 {0} 页，失败 {1} 页。请核对下方文字。", "Pages read: {0}. Failed: {1}. Check the text below."],
  manualPage: ["手动输入", "Manual entry"],
  count: ["{0} 词", "Words: {0}"],
  delete: ["删除课程", "Delete course"],
  deletePrompt: ["删除本课记录？已加入的词表内容会保留。", "Delete this course? Words added to your vocabulary will remain."],
  saved: ["已保存 {0} · {1} 词", "Saved {0} · Words: {1}"],
  quota: ["浏览器空间不足，保存可能不完整，请检查课程与词表。", "Browser storage is full. Check your course and vocabulary."],
  busy: ["正在识别另一张图片，请稍后重试", "Another image is being read. Try again shortly."],
  image: ["图片损坏或超过尺寸限制，请裁剪后重试", "Invalid or oversized image. Crop it and try again."],
  ocr: ["本地识别失败，请重试或粘贴文字", "Local recognition failed. Try again or paste text."],
  format: ["请选择 PNG 或 JPEG 截图", "Choose a PNG or JPEG screenshot"]
};

const languagePicker = document.getElementById('language');
let locale=document.documentElement.dataset.language||'en';
function msg(key,...args){
  return messages[key][locale==='en'?1:0].replace(/\{(\d+)\}/g,(_,i)=>args[i]);
}
// Keep the message key and values separate from any learner-entered text.
function localText(el,key,...args){
  el.dataset.msg=key;
  el.dataset.args=JSON.stringify(args);
  el.textContent=msg(key,...args);
}
function clearText(el){
  delete el.dataset.msg;
  delete el.dataset.args;
  el.textContent='';
}
function applyLanguage(){
  document.documentElement.lang=locale;
  document.title=msg('title');
  languagePicker.value=locale;
  document.querySelectorAll('[data-msg]').forEach(el=>{
    el.textContent=msg(el.dataset.msg,...JSON.parse(el.dataset.args||'[]'));
  });
  document.querySelectorAll('[data-placeholder]').forEach(el=>{
    el.placeholder=msg(el.dataset.placeholder);
  });
}
function changeLanguage(value){
  locale=value;
  applyLanguage();
  window.dispatchEvent(new Event('parleo-language'));
}
let languageVersion=0;
async function syncLanguage(value){
  const owner=document.documentElement.dataset.profile;
  if(!owner){if(value)changeLanguage(value);return}
  if(languagePicker.disabled)return;
  const ticket=++languageVersion,previous=locale;
  if(value){
    languagePicker.disabled=true;
    if(value!==previous)changeLanguage(value);
  }
  try{
    const response=await fetch('/learner/language',{method:value?'PUT':'GET',
      headers:{'X-Parleo':'sync','X-Profile':owner,'Content-Type':'application/json'},
      body:value?JSON.stringify({language:value}):undefined,signal:AbortSignal.timeout(8000)});
    if(!response.ok)throw Error();
    const result=await response.json();
    if(ticket===languageVersion&&locale!==result.language)changeLanguage(result.language);
  }catch{
    if(value&&ticket===languageVersion){
      if(locale!==previous)changeLanguage(previous);
      languagePicker.value=previous;
      alert(previous==='en'?'Language not saved. Please retry.':'语言未保存，请重试。');
    }
  }finally{if(value)languagePicker.disabled=false}
}
languagePicker.onchange=()=>syncLanguage(languagePicker.value);
window.addEventListener('focus',()=>syncLanguage());
setInterval(()=>{if(!document.hidden)syncLanguage()},60000);
applyLanguage();
