'use strict';
// Original A1 prompts. Links to course evidence are resolved at runtime.
const grammarTopics=[
 ['Pronouns','人称代词','Léa et Tom → ___','ils','A mixed group takes ils. An all-female group takes elles.','男女混合用 ils，全为女性用 elles。','Ils parlent français.','ils|elles|nous'],
 ['Être','身份与状态','Nous ___ à Paris.','sommes','Use être for identity or location. Age takes avoir.','身份、位置用 être，年龄用 avoir。','Nous sommes à Paris.','sommes|avons|êtes'],
 ['Avoir','年龄','Je suis 28 ans. → ?','J’ai 28 ans','Age uses avoir. Je elides before ai.','表达年龄用 avoir，je 在 ai 前省音。','J’ai 28 ans.','','correction'],
 ['Aller','去某地','Vous ___ au cinéma.','allez','Vous takes allez, even for one person addressed formally.','您和你们都用 vous allez。','Vous allez au cinéma.'],
 ['Faire','活动','Ils ___ du sport.','font','Faire is irregular. Compare vous faites and ils font.','faire 是不规则动词，注意 vous faites 与 ils font。','Ils font du sport.'],
 ['Regular -er','第一组动词','Nous ___ (parler).','parlons','Remove -er and add -ons. Aller is irregular.','去掉 -er 加 -ons。aller 不属于此类。','Nous parlons français.'],
 ['Reflexives','自反动词','Tu ___ appelles Léa.','t’','Tu takes te, shortened to t’ before a vowel.','tu 搭配 te，元音前省音为 t’。','Tu t’appelles Léa.'],
 ['Gender','名词阴阳性','une adresse → ?','féminin','Une marks a feminine singular noun. Spelling alone can mislead.','une 表示阴性单数。不能只看词尾。','Voici une adresse.','féminin|masculin'],
 ['Articles','定冠词与不定冠词','___ livre (indéfini, singulier)','un','Introduce a book with un livre. Refer back with le livre.','首次提到一本书用 un livre，再提用 le livre。','Je lis un livre.','un|une|le'],
 ['Partitives','部分冠词','Je bois ___ eau.','de l’','Use de l’ before a vowel. After a quantity use de or d’.','元音前用 de l’，具体数量后用 de 或 d’。','Je bois de l’eau.','du|de la|de l’'],
 ['Possessives','主有形容词','Paul aime ___ mère.','sa','Agree with the possessed noun. Compare sa mère, son amie and ses amis.','看被拥有的名词。比较 sa mère、元音前的 son amie 和复数 ses amis。','Paul aime sa mère.','son|sa|ses'],
 ['Agreement','形容词性数配合','Lina est française. → Son frère est ___.','français','Agree with frère, masculine singular. Belge has one form for both genders.','形容词与 frère 配合，改为阳性单数。belge 阴阳同形。','Son frère est français.'],
 ['Negation','否定句','pas / ne / je / parle / français','Je ne parle pas français','Put ne and pas around the conjugated verb. Speech often drops ne.','ne 与 pas 包围变位动词，口语常省去 ne。','Je ne parle pas français.','','reorder'],
 ['Questions','疑问句','___ habites-tu ? (lieu)','où','Où asks about place. Ou without the accent means or.','où 问地点，ou 表示或者。','Où habites-tu ?'],
 ['Places','城市与国家','Je vais ___ Canada.','au','Use au with masculine countries beginning with a consonant. Compare en France, aux États-Unis and à Lyon.','辅音开头的阳性国家用 au，比较 en France、aux États-Unis、à Lyon。','Je vais au Canada.','à|en|au|aux'],
 ['Numbers & time','数字与时间','Il est 2 h. → Il est ___ heures.','deux','Use feminine une with heure. Deux needs plural heures.','一点用 une heure，两点用复数 deux heures。','Il est deux heures.'],
 ['Dates','日期','1 mai → le ___ mai','premier','Use premier for the first day. Other dates use cardinal numbers.','每月一号用 premier，其他日期用基数词。','Nous sommes le premier mai.'],
 ['Contractions','缩合与省音','à + les → ___','aux','À + les contracts to aux. À la stays separate.','à 加 les 缩合成 aux，à la 不缩合。','Je parle aux élèves.'],
 ['Near future','最近将来时','Demain, je vais ___ (lire).','lire','Conjugate aller and leave the following verb in the infinitive.','aller 变位，后接动词原形。','Demain, je vais lire.'],
 ['Plural','复数','un journal → des ___','journaux','Many nouns in -al end in -aux in the plural. Compare festivals.','许多 -al 名词复数变 -aux，festival 的复数是 festivals。','Voici des journaux.'],
 ['Select all','多选','Masculin · 2','livre|garçon','Un livre and un garçon are masculine. Une fille is feminine.','un livre、un garçon 为阳性，une fille 为阴性。','Voici un livre et un garçon.','garçon|fille|livre','multiple']
].map(([en,zh,prompt,answer,why,whyZh,example,choices,kind])=>({
 en,zh,prompt,answer,why,whyZh,example,options:choices?.split('|'),multiple:kind==='multiple',
 key:en,skill:kind||'grammar',variant:!choices&&example.toLowerCase().includes(answer.toLowerCase())?example.replace(new RegExp(answer,'i'),'___'):prompt
}));
if(typeof module!=='undefined')module.exports=grammarTopics;
