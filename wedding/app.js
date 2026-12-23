'use strict';
const chapters=[...document.querySelectorAll('.chapter')],frames=[...document.querySelectorAll('.frame')];
const menu=document.getElementById('chapterMenu'),menuButton=document.getElementById('menuButton'),prev=document.getElementById('prev'),next=document.getElementById('next');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let active=0,raf=0,chapterTops=[],openingGate=false,mehndiOpen=false,venueView=0;
let travel=0;let storyPhoto=0;let introRunning=false,introPlayed=false;
function cancelTravel(){if(introRunning)document.body.dataset.intro='interrupted';travel++;openingGate=false;introRunning=false;delete document.querySelector('#ceremony').dataset.selectedCurtain;}
window.addEventListener('wheel',cancelTravel,{passive:true});let touchOrigin=null;window.addEventListener('touchstart',e=>{touchOrigin=e.touches[0]?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});window.addEventListener('touchmove',e=>{const t=e.touches[0];if(touchOrigin&&t&&Math.hypot(t.clientX-touchOrigin[0],t.clientY-touchOrigin[1])>11){cancelTravel();touchOrigin=null;}},{passive:true});
function go(id){
 const el=document.getElementById(id);if(!el)return;
 closeMenu(false);if(introRunning)document.body.dataset.intro='interrupted';introRunning=false;const ticket=++travel,from=scrollY,to=el.getBoundingClientRect().top+from,dy=to-from;
 if(reduced.matches||Math.abs(dy)<4){window.scrollTo({top:to,behavior:'instant'});return}
 const phone=matchMedia('(max-width:650px) and (orientation:portrait)').matches;const one=Math.max(1,innerHeight),near=Math.abs(dy)/one<1.45,shots=phone?{approach:3100,entrance:2500,courtyard:2100,mehndi:2200,story:2200}:{approach:5400,entrance:4100,courtyard:3000,mehndi:3700,story:3800};const duration=near&&shots[id]?shots[id]:Math.min(phone?3600:6200,Math.max(phone?1100:1900,Math.abs(dy)/one*(phone?1050:2050))),start=performance.now();
 const moving=now=>{if(ticket!==travel)return;let p=Math.min(1,(now-start)/duration);let v=p*p*(3-2*p);window.scrollTo({top:from+dy*v,behavior:'instant'});if(p<1)requestAnimationFrame(moving)};
 requestAnimationFrame(moving);
}
function autoIntro(){
 if(introPlayed||reduced.matches||location.hash&&location.hash!=='#arrival'||scrollY>16||travel>0)return;
 introPlayed=true;introRunning=true;const ticket=++travel;
 const dock=document.getElementById('entrance'),court=document.getElementById('courtyard');const start=performance.now();
 const hold=1900,cruise=8500,gateDuration=3100,total=hold+cruise+gateDuration;
 const ease=t=>t*t*(3-2*t);let opened=false;
 function animate(now){if(ticket!==travel||!introRunning)return;const elapsed=now-start;
  const dockTop=dock.getBoundingClientRect().top+scrollY,courtTop=court.getBoundingClientRect().top+scrollY;
  let y=0;if(elapsed>hold&&elapsed<=hold+cruise){y=dockTop*ease((elapsed-hold)/cruise);}else if(elapsed>hold+cruise){if(!opened){opened=true;openingGate=true;document.getElementById('entrance').dataset.toran='opened';}y=dockTop+(courtTop-dockTop)*ease(Math.min(1,(elapsed-hold-cruise)/gateDuration));}
  window.scrollTo({top:y,behavior:'instant'});
  setSceneHint(opened?'entrance':elapsed>hold?'approach':'arrival');
  if(elapsed<total)requestAnimationFrame(animate);else{introRunning=false;document.body.dataset.intro='complete';setSceneHint('courtyard');render();}
 }
 document.body.dataset.intro='playing';setSceneHint('arrival');requestAnimationFrame(animate);
}
function closeMenu(focus=true){menu.hidden=true;menuButton.setAttribute('aria-expanded','false');if(focus)menuButton.focus()}
menuButton.addEventListener('click',()=>{if(!menu.hidden){closeMenu();return;}menu.hidden=false;menuButton.setAttribute('aria-expanded','true');document.getElementById('closeMenu').focus()});
document.getElementById('closeMenu').addEventListener('click',()=>closeMenu());
chapters.forEach((el,i)=>{const li=document.createElement('li'),btn=document.createElement('button');btn.type='button';btn.textContent=String(i+1).padStart(2,'0')+'   '+el.dataset.title;btn.addEventListener('click',()=>{go(el.id);menuButton.focus()});li.append(btn);document.getElementById('chapterLinks').append(li)});
document.querySelectorAll('[data-go]').forEach(b=>b.addEventListener('click',()=>{if(b.dataset.go==='courtyard'){openingGate=true;render();go(b.dataset.go);}else go(b.dataset.go)}));
prev.addEventListener('click',()=>go(chapters[Math.max(0,active-1)].id));next.addEventListener('click',()=>go(chapters[Math.min(chapters.length-1,active+1)].id));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden){closeMenu();return;}if(e.target.closest('input,textarea,select,button,a,nav'))return;if(e.key==='ArrowRight'){e.preventDefault();go(chapters[Math.min(chapters.length-1,active+1)].id)}if(e.key==='ArrowLeft'){e.preventDefault();go(chapters[Math.max(0,active-1)].id)}});
function measure(){chapterTops=chapters.map(el=>el.getBoundingClientRect().top+scrollY);render()}
function render(){raf=0;const vh=window.innerHeight,y=scrollY;chapterTops=chapters.map(el=>el.getBoundingClientRect().top+y);let i=0,base=0;for(let j=0;j<chapterTops.length;j++){if(y+vh*.12>=chapterTops[j])i=j;if(y+1>=chapterTops[j])base=j}active=i;
const span=Math.max(1,(chapterTops[base+1]??chapterTops[base]+vh)-chapterTops[base]);const fraction=Math.min(1,Math.max(0,(y-chapterTops[base])/span));const blend=reduced.matches?(i===base?0:1):Math.max(0,Math.min(1,(fraction-.18)/.64));
frames.forEach((f,j)=>{const op=j===base?1-blend:j===base+1?blend:0;f.classList.toggle('active',op>0);f.style.opacity=String(op);if(reduced.matches){f.style.transform='';return}const local=j===base?fraction:j===base+1?Math.max(0,fraction-.5):0;let zoom=1.025+local*.23,dx=0,dy=0;if(j===4){zoom=1.11+local*.1;dx=(.5-local)*7;}if(j===7&&venueView){zoom=1.16+local*.05;dx=venueView===1?-5:4}if(j===1){zoom=1.08+local*.3;}f.style.transform='translate3d('+dx+'%,'+dy+'%,0) scale('+zoom.toFixed(3)+')'});
const gate=frames[2];const swing=openingGate?85:base===2?Math.max(0,Math.min(85,(fraction-.04)*175)):base>2?85:0;gate.style.setProperty('--left-door',-swing+'deg');gate.style.setProperty('--right-door',swing+'deg');const mehndi=document.querySelector(".frame.mehndi");const close=reduced.matches?1:mehndiOpen?1:base===3?Math.max(0,Math.min(1,fraction*2.6)):base>3?1:0;mehndi.style.setProperty('--mehndi-opacity',close);mehndi.style.setProperty('--mehndi-zoom',1.14-.09*close);
chapters.forEach((c,j)=>c.classList.toggle('in-view',i===j));document.body.dataset.activeScene=chapters[i].id;document.getElementById('chapterCounter').textContent=String(i+1).padStart(2,'0')+' / '+String(chapters.length).padStart(2,'0');document.getElementById('chapterLabel').textContent=chapters[i].dataset.title.toUpperCase();document.getElementById('progressBar').style.width=(100*y/Math.max(1,document.documentElement.scrollHeight-vh)).toFixed(1)+'%';prev.disabled=i===0;next.disabled=i===chapters.length-1}
window.addEventListener('royal:scene-ready',()=>{const id=location.hash.slice(1),el=chapters.find(c=>c.id===id);if(el&&travel===0){window.scrollTo({top:el.getBoundingClientRect().top+scrollY,behavior:'instant'});}measure();if(!el||id==='arrival')autoIntro();},{once:true});
window.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(render)},{passive:true});window.addEventListener('resize',measure);document.fonts?.ready.then(measure);
document.getElementById('showMehndi').addEventListener('click',e=>{cancelTravel();mehndiOpen=!mehndiOpen;e.currentTarget.setAttribute('aria-pressed',String(mehndiOpen));e.currentTarget.textContent=mehndiOpen?'Back':'View hands';document.getElementById('replayHenna').hidden=!mehndiOpen;document.getElementById('traceHenna').hidden=!mehndiOpen;if(!mehndiOpen)traceMode(false);document.getElementById('mehndi').classList.toggle('ritual-close',mehndiOpen);render()});
document.getElementById('replayHenna').addEventListener('click',()=>{traceMode(false);const s=document.getElementById('mehndi');s.dataset.hennaReplay=String(Number(s.dataset.hennaReplay||0)+1);document.getElementById('hennaStatus').textContent='Replaying the henna…';});
const trace=document.getElementById('traceSurface'),traceButton=document.getElementById('traceHenna'),ritual=document.getElementById('mehndi');
let tracePointer=null,traceLast=null;
function traceMode(on){traceButton.setAttribute('aria-pressed',String(on));traceButton.textContent=on?'Auto':'Trace';trace.hidden=!on;ritual.dataset.traceMode=on?'manual':'auto';tracePointer=null;traceLast=null;if(on){ritual.dataset.traceProgress='0';trace.setAttribute('aria-valuenow','0');ritual.dataset.hennaReplay=String(Number(ritual.dataset.hennaReplay||0)+1);document.getElementById('hennaStatus').textContent='Trace to draw · 0%';}}
traceButton.addEventListener('click',()=>traceMode(traceButton.getAttribute('aria-pressed')!=='true'));
function traceAdvance(amount){let next=Math.min(100,Number(ritual.dataset.traceProgress||0)+amount);ritual.dataset.traceProgress=String(next);trace.setAttribute('aria-valuenow',String(Math.round(next)));}
trace.addEventListener('pointerdown',e=>{if(tracePointer!==null)return;tracePointer=e.pointerId;traceLast=[e.clientX,e.clientY];trace.setPointerCapture(e.pointerId);e.preventDefault();});
trace.addEventListener('pointermove',e=>{if(e.pointerId!==tracePointer||!traceLast)return;const step=Math.hypot(e.clientX-traceLast[0],e.clientY-traceLast[1]);traceLast=[e.clientX,e.clientY];traceAdvance(Math.min(12,step/8));});
function stopTrace(e){if(tracePointer!==e.pointerId)return;tracePointer=null;traceLast=null;}
trace.addEventListener('pointerup',stopTrace);trace.addEventListener('pointercancel',stopTrace);trace.addEventListener('lostpointercapture',stopTrace);
trace.addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();traceAdvance(5);}});
document.getElementById('openToran').addEventListener('click',()=>{const el=document.getElementById('entrance');el.dataset.toran='opened';document.getElementById('toranStatus').textContent='Welcome! Marigold petals fall as the doors open.';});
let litCount=0;const lamps=[...document.querySelectorAll('.diya')];lamps.forEach((lamp,i)=>{lamp.addEventListener('click',()=>{if(lamp.getAttribute('aria-pressed')==='true')return;lamp.setAttribute('aria-pressed','true');lamp.setAttribute('aria-label','Diya '+(i+1)+' lit');litCount++;document.getElementById('lampCount').textContent=litCount+' of 5 lit';if(litCount===lamps.length){document.getElementById('dateHeadline').textContent='Save our date';document.getElementById('datePrompt').hidden=true;document.getElementById('dateReveal').hidden=false;document.getElementById('celebrationNext').hidden=false;requestAnimationFrame(measure)}})});
const events=[
 {name:'Haldi',time:'19 FEB · 11 AM',detail:'Sunshine, turmeric and laughter.',color:'#d9a127',icon:'☀'},
 {name:'Sangeet',time:'19 FEB · 8 PM',detail:'A night of song and dance.',color:'#c33a88',icon:'♫'},
 {name:'Baarat',time:'20 FEB · 4 PM',detail:'The wedding procession arrives at the gates.',color:'#dd8030',icon:'❋'},
 {name:'Pheras',time:'20 FEB · 5:30 PM',detail:'Seven sacred vows. Two hearts, one promise.',color:'#a92f32',icon:'♡'},
 {name:'Reception',time:'20 FEB · 8 PM',detail:'Celebrate together over dinner.',color:'#234880',icon:'✦'}
];
events.forEach((ev,i)=>{const card=document.createElement('article');card.className='curtain-card';card.style.setProperty('--curtain',ev.color);const inside=document.createElement('div');inside.className='inside';const icon=document.createElement('span');icon.className='event-icon';icon.textContent=ev.icon;const title=document.createElement('h3');title.textContent=ev.name;const time=document.createElement('time');time.textContent=ev.time;const desc=document.createElement('p');desc.textContent=ev.detail;const back=document.createElement('button');back.type='button';back.className='flip-event';back.textContent='View details';back.setAttribute('aria-pressed','false');back.addEventListener('click',()=>{const flip=card.classList.toggle('flipped');back.setAttribute('aria-pressed',String(flip));back.textContent=flip?'Back to event':'View details';});inside.append(icon,title,time,desc,back);inside.setAttribute('aria-hidden','true');const cover=document.createElement('button');cover.type='button';cover.className='curtain-cover';cover.textContent='Open curtain '+(i+1);cover.setAttribute('aria-label','Open curtain '+(i+1)+' to reveal the celebration');cover.addEventListener('click',()=>{card.classList.add('revealed');inside.removeAttribute('aria-hidden');cover.disabled=true;title.setAttribute('tabindex','-1');title.focus({preventScroll:true})});card.append(inside,cover);document.getElementById('celebrationCards').append(card)});
const venueSlider=document.getElementById('venueAngle'),venueForward=document.getElementById('venueRotate');let venueDegrees=0;
function rotateVenue(delta,absolute=false){venueDegrees=absolute?delta:venueDegrees+delta;const display=((venueDegrees%360)+360)%360;venueSlider.value=String(display);venueForward.dataset.rotation=String(venueDegrees/90);venueView=venueDegrees/90;document.getElementById('venueInfo').textContent='Lake Palace · '+display+'°';render();}
venueForward.addEventListener('click',()=>rotateVenue(30));document.getElementById('venueRotateBack').addEventListener('click',()=>rotateVenue(-30));
venueSlider.addEventListener('input',()=>{const target=Number(venueSlider.value),current=((venueDegrees%360)+360)%360;let delta=(target-current+540)%360-180;rotateVenue(delta);});
const storyNotes=['The first hello. Three memories, one lifetime.','A little laughter, countless memories.','A promise to keep, forever.'];document.querySelectorAll('.story-pick').forEach(b=>b.addEventListener('click',()=>{storyPhoto=Number(b.dataset.photo);document.querySelectorAll('.story-pick').forEach(p=>p.setAttribute('aria-pressed',String(p===b)));document.getElementById('storyCaption').textContent=storyNotes[storyPhoto];document.getElementById('story').dataset.selectedPhoto=String(storyPhoto);render()}));
const dishDescriptions={'Dal baati':'Baked baati with comforting spiced dal and ghee.','Royal thali':'A festive selection of rich curries, breads and chutneys.','Kesar sweets':'A saffron-scented finish to the celebration.'};document.querySelectorAll('[data-dish]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-dish]').forEach(b=>{const on=b===btn;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',String(on))});document.getElementById('dishText').textContent=dishDescriptions[btn.dataset.dish];document.getElementById('feast').dataset.selectedDish=btn.dataset.dish}));
const petals=document.getElementById('petals');for(let i=0;i<38;i++){let p=document.createElement('i');p.style.setProperty('--x',((i*37.91)%100).toFixed(1)+'%');p.style.setProperty('--w',(7+i%8)+'px');p.style.setProperty('--h',(11+i%9)+'px');p.style.setProperty('--dur',(6+i%7)+'s');p.style.setProperty('--delay',-(i*1.17%11)+'s');petals.append(p)}
const target=Date.parse('2027-02-20T17:30:00+05:30');function tick(){const secs=Math.max(0,Math.floor((target-Date.now())/1000));const vals={days:Math.floor(secs/86400),hours:Math.floor(secs/3600)%24,minutes:Math.floor(secs/60)%60,seconds:secs%60};for(const [k,v] of Object.entries(vals))document.getElementById(k).textContent=k==='days'?v:String(v).padStart(2,'0')};tick();setInterval(tick,1000);
// Public showcase only: fictional text embedded in source, no input, storage or submissions.
const blessStatus=document.getElementById('blessingStatus'),wall=document.getElementById('blessingWall'),sampleButton=document.getElementById('sampleBlessing');
const samples=[{name:'Sample guest one',message:'Wishing the happy couple a lifetime of happiness and love.'},{name:'Sample guest two',message:'May every little moment become a beautiful memory.'},{name:'Sample guest three',message:'Sending smiles and warm wishes from the celebration.'}];let shown=1;
function renderBlessings(){wall.replaceChildren();for(const row of samples.slice(0,shown)){const card=document.createElement('article'),name=document.createElement('strong'),msg=document.createElement('p');name.textContent=row.name;msg.textContent=row.message;card.append(name,msg);wall.append(card);}sampleButton.disabled=shown>=samples.length;blessStatus.textContent=shown+' of '+samples.length+' fictional sample messages revealed. Nothing collected or saved.';}
sampleButton.addEventListener('click',()=>{shown=Math.min(samples.length,shown+1);renderBlessings();});
// Direct world-object actions. The renderer supplies projected targets from
// the same live camera used for the 3D model (including the canvas fallback).
const worldActions=document.getElementById('worldActions'),sceneHint=document.getElementById('sceneHint'),worldButtons=new Map();
const hasTouch=matchMedia('(pointer: coarse)');
const hints={arrival:'Tap to sail',approach:'Tap to dock',entrance:'Tap to open door',courtyard:'Tap to enter',mehndi:'Tap to view hands',story:'Tap next portrait',date:'Tap to light diya',ceremony:'Tap to open curtain',venue:'Tap to visit the feast',feast:'Tap to reveal a dish',blessings:'Tap for finale',forever:'Tap to replay'};
let hintScene='arrival';
const menuDishes=['Dal baati','Royal thali','Kesar sweets'];
const eventSequence=['Haldi','Sangeet','Baarat','Pheras','Reception'];
function curtainNext(){return [...document.querySelectorAll('.curtain-card')].findIndex(card=>!card.classList.contains('revealed'));}
function setSceneHint(chapter){hintScene=chapter;let value=hints[chapter]||'';if(introRunning){value=chapter==='entrance'?'Gate opening · Skip intro':'Sailing to the palace · Skip';sceneHint.hidden=false;sceneHint.textContent=value;sceneHint.setAttribute('aria-label','Skip automatic introduction');return;}if(chapter==='mehndi'&&mehndiOpen)value='Tap to continue the story';if(chapter==='date')value=litCount>=5?'Tap for celebrations':'Tap to light diya '+(litCount+1)+' of 5';if(chapter==='ceremony'){const i=curtainNext();value=i<0?'Tap for venue':'Tap to open '+eventSequence[i];}if(chapter==='story'&&storyPhoto===2)value='Tap for the diya terrace';if(chapter==='feast'){const k=menuDishes.indexOf(document.querySelector('#feast').dataset.selectedDish);value=k<2?'Tap to serve '+menuDishes[k+1]:'Tap for blessings';}sceneHint.hidden=!value;sceneHint.textContent=value;sceneHint.setAttribute('aria-label',value+'; you can also swipe or scroll');}
function chooseCurtain(i,flipIfOpen=true){const card=document.querySelectorAll('.curtain-card')[i];if(!card)return;cancelTravel();document.querySelector('#ceremony').dataset.selectedCurtain=String(i);
 // Align the scroll rail to the actual bay while the camera independently moves toward it.
 const section=document.querySelector('#ceremony'),top=section.getBoundingClientRect().top+scrollY;
 const fractions=[.04,.18,.34,.50,.70];window.scrollTo({top:top+section.offsetHeight*fractions[i],behavior:'instant'});
 if(card.classList.contains('revealed')){if(flipIfOpen)card.querySelector('.flip-event')?.click();}else card.querySelector('.curtain-cover')?.click();render();setSceneHint('ceremony');}
sceneHint.addEventListener('click',()=>{if(introRunning){cancelTravel();document.body.dataset.intro='skipped';document.getElementById('entrance').dataset.toran='opened';go('courtyard');return;}const chapter=hintScene;
 if(chapter==='arrival')go('approach');else if(chapter==='approach')go('entrance');else if(chapter==='entrance')document.getElementById('openToran').click();else if(chapter==='courtyard')go('mehndi');
 else if(chapter==='mehndi'){if(!mehndiOpen)document.getElementById('showMehndi').click();else go('story');}
 else if(chapter==='story'){if(storyPhoto===2)go('date');else document.querySelector('.story-pick[data-photo="'+(storyPhoto+1)+'"]')?.click();}
 else if(chapter==='date'){const lamp=lamps.find(l=>l.getAttribute('aria-pressed')!=='true');if(lamp)lamp.click();else go('ceremony');}
 else if(chapter==='ceremony'){const i=curtainNext();if(i<0)go('venue');else chooseCurtain(i,false);}
 else if(chapter==='venue')go('feast');else if(chapter==='feast'){const k=menuDishes.indexOf(document.querySelector('#feast').dataset.selectedDish);if(k<2)document.querySelector('[data-dish="'+menuDishes[k+1]+'"]')?.click();else go('blessings');}
 else if(chapter==='blessings')go('forever');else if(chapter==='forever')go('arrival');setSceneHint(chapter);
});
let dragTarget=null,dragLast=null,dragMoved=false;
document.addEventListener('click',()=>{requestAnimationFrame(()=>setSceneHint(document.body.dataset.activeScene||hintScene));});
window.addEventListener('royal:projection',event=>{
 const detail=event.detail,chapter=detail.chapter;setSceneHint(chapter);let live=new Set();
 // For narrow views the small physical lamps can be too close together. If
 // at least five distinct projections are not viable, keep the accessible row.
 document.body.dataset.directLamps=detail.directLamps?'true':'false';
 document.body.dataset.directGate=detail.targets.some(x=>x.id==='gate')?'true':'false';
 document.body.dataset.directVenue=detail.targets.some(x=>x.id==='venue')?'true':'false';
 for(const t of detail.targets){live.add(t.id);let button=worldButtons.get(t.id);
  if(!button){button=document.createElement('button');button.type='button';button.className='world-target';button.dataset.worldId=t.id;button.setAttribute('aria-label',t.label);button.addEventListener('click',e=>{e.stopPropagation();const id=button.dataset.worldId;if(id==='venue'){if(!dragMoved)rotateVenue(30);dragMoved=false;return;}if(id==='boat'){go('approach');return;}if(id==='facade'){go('entrance');return;}if(id==='gate'){document.getElementById('openToran').click();return;}if(id==='arch'){go('mehndi');return;}if(id==='hands'){cancelTravel();if(!mehndiOpen)document.getElementById('showMehndi').click();else if(traceButton.getAttribute('aria-pressed')!=='true')traceMode(true);return;}if(id.startsWith('lamp')){lamps[Number(id.slice(4))]?.click();return;}if(id.startsWith('portrait')){document.querySelector('.story-pick[data-photo="'+id.slice(8)+'"]')?.click();return;}if(id.startsWith('curtain')){chooseCurtain(Number(id.slice(7)),true);return;}});
   button.addEventListener('pointerdown',e=>{if(button.dataset.worldId!=='venue')return;dragTarget=e.pointerId;dragLast=e.clientX;dragMoved=false;button.setPointerCapture(e.pointerId);});
   button.addEventListener('pointermove',e=>{if(dragTarget!==e.pointerId)return;const dx=e.clientX-dragLast;dragLast=e.clientX;if(Math.abs(dx)>1){dragMoved=true;rotateVenue(dx*.9);}});
   const end=e=>{if(dragTarget===e.pointerId){dragTarget=null;dragLast=null;}};button.addEventListener('pointerup',end);button.addEventListener('pointercancel',end);button.addEventListener('lostpointercapture',end);
   worldActions.append(button);worldButtons.set(t.id,button);
  }
  button.hidden=false;button.setAttribute('aria-label',t.label);button.style.left=t.x+'px';button.style.top=t.y+'px';button.style.width=t.w+'px';button.style.height=t.h+'px';button.dataset.actionType=t.id==='venue'?'drag':'tap';
  if(t.id==='hands'&&ritual.dataset.traceMode==='manual')button.hidden=true;
 }
 for(const [id,b] of worldButtons)if(!live.has(id))b.hidden=true;
});
const fireworks=document.getElementById('fireworks');for(let i=0;i<7;i++){const burst=document.createElement('div');burst.className='burst';burst.style.setProperty('--bx',[18,68,45,82,30,58,76][i]+'%');burst.style.setProperty('--by',[24,17,12,31,38,27,9][i]+'%');burst.style.setProperty('--bd',-(i*1.34)+'s');burst.style.setProperty('--gold',i%3===0?'#ffcb7b':i%3===1?'#fde6b9':'#e8b1bf');for(let j=0;j<22;j++){const spark=document.createElement('i');spark.style.setProperty('--r',(j*360/22)+'deg');spark.style.setProperty('--distance',(44+((j*29+i*13)%76))+'px');burst.append(spark);}fireworks.append(burst);}
renderBlessings();measure();