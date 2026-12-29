'use strict';
// Curated beginner examples. Only reuse a reading for the same complete words.
const pronunciationGuide=(()=>{
 const key=s=>s.normalize().toLowerCase().replaceAll('’',"'").replace(/[,!?….\s]+/gu,' ').trim();
 const cards=new Map([
  ["un","œ̃","一、一个，也用作阳性单数不定冠词。","One, or the masculine singular article “a” or “an”."],
  ["Trouvez la question","tʁu.ve la kɛs.tjɔ̃","请找出对应的问题。","Find the question."],
  ["mes","me","我的（用于复数名词，如 mes livres）。","my (before a plural noun, as in mes livres)."],
  ["Moi, je m'appelle Marie","mwa ʒə ma.pɛl ma.ʁi","我呢，我叫 Marie。","As for me, my name is Marie."],
  ["Toi, tu t'appelles Hélène","twa ty ta.pɛl e.lɛn","你呢，你叫 Hélène。","As for you, your name is Hélène."],
  ["Nous sommes chinois, et vous ?","nu sɔm ʃi.nwa e vu","我们是中国人，您呢？","We’re Chinese. And you?"],
  ["Il va au cinéma, et elle ?","il va o si.ne.ma e ɛl","他去电影院，她呢？","He’s going to the cinema. What about her?"],
  ["Pascal aime la musique, et toi ?","pas.kal ɛm la my.zik e twa","Pascal 喜欢音乐，你呢？","Pascal likes music. What about you?"],
  ["Nous sommes avec eux.","nu sɔm a.vɛ.kø","我们和他们在一起。","We’re with them."],
  ["Ils vont chez elle.","il vɔ̃ ʃe.zɛl","他们去她家。","They’re going to her place."],
  ["Chez elle","ʃe.zɛl","在她家或去她家。","At or to her place."],
  ["Avec eux","a.vɛ.kø","和他们一起。","With them."],
  ["Et elle ?","e ɛl","她呢？","And her?"],
  ["Vous avez un instant ?","vu za.ve œ̃.nɛ̃s.tɑ̃","您有空吗？","Do you have a moment?"]
 ].map(([text,phonetics,zh,en])=>[key(text),{phonetics,zh,en}]));
 function reference(text,locale){
  const row=cards.get(key(text));
  if(row&&['zh-CN','en'].includes(locale))return {phonetics:row.phonetics,meaning:locale==='en'?row.en:row.zh};
 }
 // Boundaries are deliberate. Never infer liaison across punctuation or an unknown h.
 function tip(text,ipa,t){
  const q=text.normalize().toLowerCase().replaceAll('’',"'").replace(/\s+/g,' ');
  const pair=pattern=>q.match(new RegExp('(?:^|[^\\p{L}])('+pattern+')(?!\\p{L})','u'))?.[1];
  let hit;
  if((hit=pair('chez (?:elle|elles|eux)')))
   return [hit,t('联诵','Liaison'),t('把 chez 末尾的 z 和后面的元音连起来，读出 /z/。','Link the final z of chez to the next vowel as /z/.')];
  if((hit=pair('avec (?:elle|elles|eux|un|une)')))
   return [hit,t('连音','Enchaînement'),t('avec 末尾的 /k/ 本来就发音。让它滑到下一个音节，一口气读完。','The /k/ of avec is already audible. Carry it into the next syllable without pausing.')];
  if((hit=pair('et (?:elle|elles|eux|il|ils|on|un|une|aussi)')))
   return [hit,t('不联诵','No liaison'),t('et 读 /e/，即使后面是元音也不读 t。把两个元音分清。','Say et as /e/. Keep the vowels distinct and leave the t silent.')];
  if((hit=pair('(?:vous avez|vous êtes|nous avons|nous allons|ils ont|elles ont|ils aiment|elles aiment|les amis|mes amis|des amis)')))
   return [hit,t('联诵','Liaison'),t('前一个词末尾的 s 发 /z/，和后面的元音连起来。','Carry the final s into the next vowel as /z/.')];
  if((hit=pair("m'appelle|t'appelles|s'appelle")))
   return [hit,t('省音','Elision'),t('撇号替代了 e。把撇号前的辅音直接接到 /a/，不用再补一个元音。','The apostrophe replaces e. Join the consonant directly to /a/ with no extra vowel.')];
  if((hit=pair('un (?:ami|amie|enfant|arbre|avion|appartement|animal|homme)')))
   return [hit,t('联诵','Liaison'),t('保留 un 的鼻元音，再把 /n/ 接到下一个词的开头。','Keep the nasal vowel in un and link /n/ to the next word.')];
  if((hit=pair('(?:moi|toi|chinois)')))
   return [hit,t('半元音','Glide'),t('oi 读 /wa/，从圆唇快速滑向 /a/，只占一个音节。','For oi, glide from rounded lips to /a/ in a single syllable, /wa/.')];
  for(const [sound,zh,en] of [
   ['œ̃','嘴唇略圆，让气流同时经过鼻腔。单独读 un 时，末尾不加 /n/。','Round your lips slightly and let air flow through your nose. When saying un alone, leave off the final /n/.'],
   ['ɔ̃','保持圆唇，气流同时经过鼻腔，末尾不要补 n。','Round the lips and let air through the nose. Do not add an n.'],
   ['ɑ̃','下巴放松，气流同时经过鼻腔，末尾不补 n。','Relax your jaw and let air through the nose without a final n.'],
   ['ɛ̃','嘴唇放松，让气流通过鼻腔，别在末尾加 n。','Keep the lips relaxed. Let air through the nose without adding n.'],
   ['y','舌位保持在 /i/ 的位置，嘴唇收圆。','Start from /i/ and round your lips without moving your tongue back.'],
   ['ʁ','放松舌尖，在口腔后部轻轻摩擦出声。','Relax the tongue tip and create gentle friction at the back of the mouth.'],
   ['ʃ','双唇稍向前，轻轻送气，声带不振动。','Round the lips slightly and let air flow without voicing.']
  ])if(ipa.includes(sound))return ['/'+sound+'/',t('口型','Articulation'),t(zh,en)];
  return [text,t('跟读','Shadowing'),t('先听整句，再模仿它的停顿和语调。','Listen once, then copy the pauses and intonation.')];
 }
 return {reference,tip};
})();
if(typeof module!=='undefined')module.exports=pronunciationGuide;
