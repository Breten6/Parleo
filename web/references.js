'use strict';
(()=>{
  const box=$('references'),video=$('originalVideo'),scope=$('trackScope'),list=$('trackList');
  let active,groups={},key='';
  function choose(play=false){
    const track=groups[scope.value][list.selectedIndex];
    if(!track)return;
    clearText($('trackError'));
    video.pause();
    video.src='/textbook/assets/'+track.id+'.mp4';
    video.defaultPlaybackRate=video.playbackRate=Number($('trackRate').value);
    $('trackName').textContent=list.selectedOptions[0].text;
    $('trackBack').disabled=list.selectedIndex===0;
    $('trackNext').disabled=list.selectedIndex===list.length-1;
    if(play)video.play().catch(()=>localText($('trackError'),'mediaFail'));
  }
  function populate(){
    list.replaceChildren(...groups[scope.value].map(t=>new Option(
      t.id+' · '+t.title+' · '+Math.floor(t.seconds/60)+':'+String(t.seconds%60).padStart(2,'0'),t.id)));
    choose();
  }
  function advance(by,play){
    const i=list.selectedIndex+by;
    if(i<0||i>=list.length)return;
    list.selectedIndex=i;choose(play);
  }
  function books(){
    $('books').replaceChildren(...['student','workbook','answers'].filter(k=>active[k]).map(k=>{
      const a=document.createElement('a');
      a.href='/textbook/assets/'+k+'.pdf#page='+active[k];
      a.target='_blank';a.rel='noopener noreferrer';
      a.textContent=msg(k)+' · PDF '+active[k]+' ↗';
      return a;
    }));
  }
  window.showReferences=entry=>{
    active=entry;
    box.hidden=!entry?.student||!window.courseTracks?.length;
    if(box.hidden){video.pause();key='';return;}
    books();
    const unit=Number(entry.position.unit),lesson=Number(entry.position.number);
    if(key===unit+'-'+lesson)return;
    key=unit+'-'+lesson;
    const all=window.courseTracks;
    groups={all,lesson:all.filter(t=>t.unit===unit&&t.lesson===lesson),
      extras:all.filter(t=>t.unit===unit&&!t.lesson)};
    scope.options[1].disabled=!groups.extras.length;
    scope.value=groups.lesson.length?'lesson':'all';
    populate();
  };
  list.onchange=()=>choose(!video.paused);
  scope.onchange=populate;
  $('trackRate').onchange=()=>video.defaultPlaybackRate=video.playbackRate=Number($('trackRate').value);
  $('trackBack').onclick=()=>advance(-1,true);
  $('trackNext').onclick=()=>advance(1,true);
  $('trackLoop').onchange=()=>{
    video.loop=$('trackLoop').checked;
    if(video.loop)$('trackAuto').checked=false;
  };
  $('trackAuto').onchange=()=>{if($('trackAuto').checked)video.loop=$('trackLoop').checked=false;};
  video.onended=()=>{if($('trackAuto').checked)advance(1,true);};
  video.onerror=()=>localText($('trackError'),'mediaFail');
  video.onplay=()=>{stop();paint();$('readAudio').pause();};
  window.addEventListener('hashchange',()=>{if(location.hash!=='#textbook')video.pause();});
  window.addEventListener('parleo-language',()=>{if(!box.hidden)books();});
})();
