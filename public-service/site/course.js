const courses=[
 ['Au café','Order a drink and a pastry in French.',[
 ['Bonjour, un café, s’il vous plaît.','Hello, a coffee, please.','bɔ̃.ʒuʁ œ̃ ka.fe sil vu plɛ','Use un before a masculine singular noun. S’il vous plaît means “please” as a complete expression.'],
 ['Avec du lait ?','With milk?','a.vɛk dy lɛ','Du means some here. It introduces an uncounted quantity of milk.'],
 ['Oui, merci. Et un croissant.','Yes, thank you. And a croissant.','wi mɛʁ.si e œ̃ kʁwa.sɑ̃','Et connects two parts of an order. Its final t is silent.'],
 ['Voilà ! Ça fait cinq euros.','Here you go! That comes to five euros.','vwa.la sa fɛ sɛ̃.kø.ʁo','Ça fait introduces a total price. Try Ça fait dix euros for ten euros.']]],
 ['En ville','Ask for directions and find the station.',[
 ['Excusez-moi, où est la gare ?','Excuse me, where is the station?','ɛks.ky.ze.mwa u ɛ la ɡaʁ','Où asks about a place. La goes with the feminine noun gare.'],
 ['Continuez tout droit.','Keep going straight.','kɔ̃.ti.nɥe tu dʁwa','Continuez is a polite command. The ending -ez sounds like é.'],
 ['Puis, tournez à gauche.','Then turn left.','pɥi tuʁ.ne a ɡoʃ','À gauche means left. For right, say à droite.'],
 ['Merci beaucoup !','Thank you very much!','mɛʁ.si bo.ku','Beaucoup makes the thanks stronger. Its final p is silent.']]],
 ['Entre amis','Make plans with a friend.',[
 ['Tu es libre demain ?','Are you free tomorrow?','ty ɛ libʁ də.mɛ̃','Use tu with a friend. A rising tone turns the statement into a question.'],
 ['Oui, après midi.','Yes, after noon.','wi a.pʁɛ mi.di','Midi is noon. Après midi means after twelve.'],
 ['On va au parc ?','Shall we go to the park?','ɔ̃ va o paʁk','On often means we in conversation. À and le combine to form au.'],
 ['Bonne idée ! À demain !','Good idea! See you tomorrow!','bɔn i.de a də.mɛ̃','Idée is feminine, so bon becomes bonne. À demain is a casual farewell.']]]
];
const meanings='hello|a|coffee|if it|you|pleases|with|some|milk|yes|thank you|and|croissant|here you go|that|comes to|five|euros|excuse me|where|is|the|station|continue|all|straight|then|turn|to|left|very much|you|are|free|tomorrow|after|noon|we|go|to the|park|good|idea'.split('|');
const dict=new Map(),key=w=>w.toLowerCase().replace(/[^a-zà-ÿ’-]/gu,'');
for(const [, ,rows] of courses)for(const [s] of rows)for(const w of s.split(' ').map(key).filter(Boolean))if(!dict.has(w))dict.set(w,meanings[dict.size]);
const ipa='bɔ̃ʒuʁ œ̃ kafe sil vu plɛ avɛk dy lɛ wi mɛʁsi e kʁwasɑ̃ vwala sa fɛ sɛ̃k øʁo ɛkskyzemwa u ɛ la ɡaʁ kɔ̃tinɥe tu dʁwa pɥi tuʁne a ɡoʃ boku ty ɛ libʁ dəmɛ̃ apʁɛ midi ɔ̃ va o paʁk bɔn ide'.split(' ');
const terms=[...dict.keys()];
