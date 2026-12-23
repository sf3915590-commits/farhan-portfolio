'use strict';
const looks=[
 ['Crimson Banarasi','Brocade silk','#a52b48','Wine-red silk with an ornate gold border.','For the wedding evening','polygon(26% 18%,30% 17%,32% 19%,33% 25%,30% 29.5%,23.5% 28.7%,24% 24%)',[154,77,29]],
 ['Peacock Kanjeevaram','Woven silk','#1a776d','Teal silk with a warm amber border.','For a festive arrival','polygon(25% 17.8%,30.7% 16.6%,32.9% 24.7%,29.6% 29.7%,20.4% 29.2%,22.7% 23%,23.6% 19%)',[153,77,27]],
 ['Rose Organza','Sheer floral weave','#a33871','Sheer rose organza with floral details.','For an evening garden','polygon(25% 18.5%,29% 17.5%,31% 20%,30% 23%,27% 25%,26% 22%)',[145,77,24]],
 ['Ivory Kasavu','Cotton with a gold border','#d0a663','Soft ivory framed by gold.','For a quiet ceremony','polygon(25.5% 18.2%,30.8% 16.8%,33% 21%,31% 24.7%,30% 27.7%,21.9% 28.3%,23% 23%)',[151,76,25]],
 ['Indigo Ajrakh','Block-printed cotton','#33528f','A deep indigo print with earthy pink accents.','For an afternoon gathering','polygon(25.8% 18.3%,33% 16.2%,34.4% 21.2%,31.2% 30.9%,23.9% 30.3%,24.1% 26%)',[157,77,24]],
 ['Onyx Zari','Silk with copper trim','#553449','Dark silk edged in warm copper.','For a late evening','polygon(24.4% 18%,30% 16.5%,31.4% 21.3%,28.8% 27.4%,22% 29.3%,20.8% 27%,22% 23%)',[150,77,25]]
];
const shades=[['Original',null],['Ivory','#eee4cc'],['Wine','#a72042'],['Emerald','#269977'],['Ink','#47517e']];
const jewels=['None','Gold pendant','Pearl strand','Ruby collar'];
const id=x=>document.getElementById(x), image=i=>'assets/sarees/look-'+i+'.webp';
const garment=(i,k='sari')=>'assets/sarees/'+k+'-'+i+'.webp';
const reduce=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const full=id('full'), tint=id('tint'), jewel=id('jewel'), centre=id('centre'), dlg=id('detail-view'), fitting=id('look');
const selection=Array.from({length:looks.length},()=>[]);
let n=0, shade=0, necklace=0, rackFilter='All pieces', film=0, filmRun=null, filmFrame=0, startX, pointerDrag=false;
const bagKey='atelier07:saree-looks:v1';
let bag=[];
try {const value=JSON.parse(localStorage.getItem(bagKey)||'[]');bag=Array.isArray(value)?value.filter(x=>Number.isInteger(x.n)&&looks[x.n]&&Number.isInteger(x.shade)&&shades[x.shade]&&Number.isInteger(x.necklace)&&jewels[x.necklace]).slice(0,24):[];}catch{}
function button(label,fn){const b=document.createElement('button');b.type='button';b.textContent=label;b.addEventListener('click',fn);return b;}
function picture(src,alt=''){const a=new Image();a.src=src;a.alt=alt;a.decoding='async';return a;}
function pressed(el,on){el.setAttribute('aria-pressed',String(on))}
function navigate(target){target.scrollIntoView({behavior:reduce()?'instant':'smooth',block:'start'});}
function jewelSvg(i,j){
 if(!j)return '';
 const [x,y,w]=looks[i][6], c=j===1?'#d9a543':j===2?'#fff2d5':'#c64b67';
 const q=(x,y,r,f)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="#683a26" stroke-width=".45"/>`;
 const beads=Array.from({length:13},(_,a)=>{const t=a/12;return q(x-w/2+w*t,y+11*4*t*(1-t),j===2?1.55:1.25,c)}).join('');
 return `<path d="M${x-w/2} ${y} Q${x} ${y+22} ${x+w/2} ${y}" stroke="${c}" stroke-width="1.4" fill="none"/>${beads}${j===2?'':q(x,y+13,3.9,j===1?'#f2ce71':'#b43253')}`;
}
function stylePhoto(i,b,j,base,overlay,svg){
 base.src=image(i);base.alt=looks[i][0]+' on the atelier model';
 overlay.src=image(i);overlay.hidden=!b;
 overlay.style.clipPath=looks[i][5];overlay.style.filter='grayscale(1) brightness(1.26) contrast(.75)';
 if(b){overlay.style.filter=['','grayscale(1) sepia(.27) brightness(1.52)','sepia(.55) saturate(2) hue-rotate(297deg) brightness(.88)','sepia(.58) saturate(1.7) hue-rotate(83deg) brightness(.83)','grayscale(.5) sepia(.65) saturate(2.2) hue-rotate(174deg)'][b];overlay.style.mixBlendMode=b===1?'screen':'normal';overlay.style.opacity=b===1?'.55':'.83'}
 svg.innerHTML=jewelSvg(i,j);
}
function choose(i,{go=false,s=0,j=0,animate=true}={}){
 n=(i+looks.length)%looks.length;shade=s;necklace=j;
 const [name,fabric,,note]=looks[n];
 id('look-title').textContent=name;id('fabric').textContent=fabric;id('detail').textContent=note;
 id('count').textContent=String(n+1).padStart(2,'0')+' / 06';
 stylePhoto(n,shade,necklace,full,tint,jewel);
 for(const [sel,offset] of [['.previous',-1],['.next',1]])document.querySelector(sel+' img').src=image((n+offset+6)%6);
 selection.forEach((buttons,k)=>buttons.forEach(b=>pressed(b,k===n)));
 document.querySelectorAll('#rail-items [data-saree]').forEach(b=>pressed(b,Number(b.dataset.saree)===n));
 renderStyles();selectFilm(n,false);
 const current=new URL(location.href);current.searchParams.set('look',String(n+1));history.replaceState(null,'',current.href);
 if(animate&&!reduce())centre.animate([{opacity:.4,transform:'translateY(8px) scale(.97)'},{opacity:1,transform:'none'}],{duration:420,easing:'cubic-bezier(.22,.62,.35,1)'});
 updateUnfold(n,go,animate);
}
function renderStyles(){
 [...id('blouses').children].forEach((b,k)=>pressed(b,k===shade));
 [...id('jewels').children].forEach((b,k)=>pressed(b,k===necklace));
 const text='Blouse: '+shades[shade][0]+' · Necklace: '+jewels[necklace];
 id('style-status').textContent=text;
}
function restyle(s,j){shade=s;necklace=j;stylePhoto(n,shade,necklace,full,tint,jewel);renderStyles();}
function lookCard(host,i,src,label,sub,className){
 const b=button('',()=>choose(i,{go:true}));b.className=className||'';b.setAttribute('aria-label',label);
 const p=picture(src);p.loading='lazy';b.append(p);if(sub){const badge=document.createElement('small');badge.textContent=sub;b.append(badge)}
 host.append(b);selection[i].push(b);return b;
}
looks.forEach(([name,,tone,,occasion],i)=>{
 lookCard(id('arches'),i,image(i),name,name);
 lookCard(id('style-sarees'),i,image(i),name,name.split(' ')[0]);
 const card=lookCard(id('silk-cards'),i,garment(i),name);
 card.style.setProperty('--tone',tone);
 if(i===3)card.style.setProperty('--card-ink','#39201c');
 card.style.setProperty('--tilt',(i%2?5:-6)+'deg');
 const b=document.createElement('b');b.textContent=name;
 const plus=document.createElement('span');plus.textContent='↗';plus.setAttribute('aria-hidden','true');card.append(b,plus);
 const story=lookCard(id('stories'),i,image(i),name+' · '+occasion);
 const text=document.createElement('span'), sub=document.createElement('small');sub.textContent=name;text.append(sub,occasion);story.append(text);
 const filmButton=button(name,()=>selectFilm(i,true));id('film-choices').append(filmButton);
});
shades.forEach(([label],i)=>id('blouses').append(button(label,()=>restyle(i,necklace))));
jewels.forEach((label,i)=>id('jewels').append(button(label,()=>restyle(shade,i))));
id('reset').addEventListener('click',()=>restyle(0,0));
function drawRail(){
 const rail=id('rail-items');rail.replaceChildren();
 for(const k of rackFilter==='Sarees'?['sari']:rackFilter==='Blouses'?['blouse']:['sari','blouse']){
  looks.forEach(([name],i)=>{
   const label=k==='sari'?name:name+' blouse';
   const b=button('',()=>{choose(i,{go:k==='sari'});if(k==='blouse')openDetail('garment',i);});
   b.setAttribute('aria-label',label);if(k==='sari'){b.dataset.saree=i;pressed(b,i===n)}
   const p=picture(garment(i,k));p.loading='lazy';b.append(p,label);rail.append(b);
  });
 }
 rail.scrollLeft=0;
}
for(const name of ['All pieces','Sarees','Blouses']){
 const b=button(name,()=>{rackFilter=name;[...id('rail-filters').children].forEach(k=>pressed(k,k===b));drawRail();});
 pressed(b,name===rackFilter);id('rail-filters').append(b);
}
drawRail();
function microDrag(track){
 let start=0, old=0, moved=false, down=false;
 track.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0)return;down=true;moved=false;start=e.clientX;old=track.scrollLeft;});
 track.addEventListener('pointermove',e=>{if(!down||!e.buttons){down=false;return;}if(Math.abs(e.clientX-start)>6){moved=true;track.scrollLeft=old+start-e.clientX;}});
 track.addEventListener('pointerup',()=>{down=false;});
 track.addEventListener('click',e=>{if(moved){e.preventDefault();e.stopImmediatePropagation();moved=false;}},{capture:true});
 track.addEventListener('dragstart',e=>e.preventDefault());
}
[id('arches'),id('silk-cards'),id('rail-items'),id('stories')].forEach(microDrag);
for(const [sel,delta] of [['.previous',-1],['.next',1]])document.querySelector(sel).addEventListener('click',()=>choose(n+delta));
centre.addEventListener('touchstart',e=>{startX=e.touches[0].clientX;pointerDrag=false;},{passive:true});
centre.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-startX;if(Math.abs(dx)>50&&!dlg.open){pointerDrag=true;choose(n+(dx<0?1:-1));}},{passive:true});
function openDetail(mode,i=n){
 const target=id('zoom');target.replaceChildren();
 if(mode==='garment'){
  const p=picture(garment(i,'blouse'),looks[i][0]+' blouse on hanger');p.className='solo';target.append(p);id('detail-title').textContent=looks[i][0]+' · Matching blouse';
 }else{
  const modes={full:[1,'50%','Full look'],blouse:[2.75,'26%','Blouse detail'],pallu:[2.7,'47%','Pallu detail'],hem:[2.7,'81%','Border detail']};
  const [scale,y,label]=modes[mode], wrap=document.createElement('div');wrap.className='style-image';
  wrap.style.setProperty('--zoom',scale);wrap.style.setProperty('--y',y);
  const a=new Image(), t=new Image(), svg=document.createElementNS('http://www.w3.org/2000/svg','svg');t.className='tint';t.alt='';t.setAttribute('aria-hidden','true');svg.setAttribute('viewBox','0 0 350 512');svg.setAttribute('aria-hidden','true');
  wrap.append(a,t,svg);stylePhoto(i,shade,necklace,a,t,svg);target.append(wrap);id('detail-title').textContent=looks[i][0]+' · '+label;
 }
 dlg.showModal();
}
centre.addEventListener('click',()=>{if(pointerDrag){pointerDrag=false;return;}openDetail('full');});
document.querySelectorAll('[data-zoom]').forEach(b=>b.addEventListener('click',()=>openDetail(b.dataset.zoom)));
for(const d of [dlg,id('look-bag'),id('fabric-view')]){d.querySelector('[data-close]').addEventListener('click',()=>d.close());d.addEventListener('click',e=>{if(e.target===d)d.close()});}
function storeBag(){try{localStorage.setItem(bagKey,JSON.stringify(bag));}catch{}renderBag();}
function renderBag(){
 id('bag-count').textContent=bag.length;
 const root=id('saved-looks');root.replaceChildren();
 if(!bag.length){const empty=document.createElement('p');empty.className='note';empty.textContent='No saved looks. Style a saree and save it here.';root.append(empty);return}
 bag.forEach((item,i)=>{
  const row=document.createElement('div');row.className='saved-row';
  const restore=button(looks[item.n][0]+' · '+shades[item.shade][0]+' · '+jewels[item.necklace],()=>{id('look-bag').close();choose(item.n,{s:item.shade,j:item.necklace,go:true});});restore.className='restore';
  const remove=button('Remove',()=>{bag.splice(i,1);storeBag();});remove.setAttribute('aria-label','Remove '+looks[item.n][0]);
  row.append(picture(image(item.n)),restore,remove);root.append(row);
 });
}
id('bag').addEventListener('click',()=>{renderBag();id('look-bag').showModal();});
id('save-look').addEventListener('click',()=>{
 if(bag.some(x=>x.n===n&&x.shade===shade&&x.necklace===necklace)){id('style-status').textContent='This look is already saved.';return;}
 if(bag.length>=24){id('style-status').textContent='Look bag is full. Remove a look first.';return;}
 bag.push({n,shade,necklace});storeBag();id('style-status').textContent='Saved to your look bag.';
});
function selectFilm(i,replay){
 film=i;filmRun?.cancel();filmRun=null;filmFrame=0;
 const frame=id('film-image');frame.src=image(i);frame.alt=looks[i][0]+' weave and drape';id('film-chapter').textContent='Drape study · '+looks[i][0];id('play-film').textContent='▶ Play drape study';
 for(const [host,step] of [[id('film-left'),1],[id('film-right'),-1]]){
  const a=picture(image((i+step+6)%6)),b=picture(image((i+2*step+6)%6));a.loading=b.loading='lazy';host.replaceChildren(a,b);
 }
 if(replay)navigate(id('motion'));
}
id('play-film').addEventListener('click',()=>{
 const frame=id('film-image'), control=id('play-film');
 if(reduce()){
  filmFrame=(filmFrame+1)%3;frame.style.objectPosition=['50% 35%','50% 60%','50% 95%'][filmFrame];id('film-chapter').textContent=['01 / Weave','02 / Pleats','03 / Border'][filmFrame];control.textContent='Next detail';return;
 }
 if(filmRun?.playState==='running'){filmRun.pause();control.textContent='▶ Resume drape study';return;}
 if(filmRun?.playState==='paused'){filmRun.play();control.textContent='❚❚ Pause drape study';return;}
 filmRun=frame.animate([{objectPosition:'50% 15%',transform:'scale(1.04)'},{objectPosition:'50% 47%',transform:'scale(1.17)'},{objectPosition:'57% 90%',transform:'scale(1.10)'}],{duration:5400,easing:'ease-in-out',fill:'forwards'});
 control.textContent='❚❚ Pause drape study';id('film-chapter').textContent='Weave → pleats → border';
 filmRun.onfinish=()=>{control.textContent='↻ Replay drape study';id('film-chapter').textContent='Drape study · '+looks[film][0];};
});
const macro=i=>'assets/sarees/weave-'+i+'.webp';
const unfold=id('unfold'), cloth=id('cloth-block'), openingDisplay=id('opening-display');
const revealImage=picture(garment(0));
revealImage.draggable=false;
cloth.append(revealImage);
for(let k=0;k<looks.length;k++){
 const choice=button(String(k+1),()=>choose(k,{go:false,animate:true}));
 choice.setAttribute('aria-label','Show '+looks[k][0]);
 id('opening-choices').append(choice);selection[k].push(choice);
}
for(let k=0;k<12;k++){
 const prop=picture(garment(k%6,k%3===1?'blouse':'sari'));
 prop.draggable=false;
 const item=document.createElement('span');item.append(prop);id('opening-rack').append(item);
}
let revealAnimation,revealObserver, skipTapUntil=0;
function replayFold(){
 revealAnimation?.cancel();revealObserver?.disconnect();
 if(reduce())return;
 revealAnimation=revealImage.animate([
  {clipPath:'inset(0 0 67% 0)',transform:'translateY(-13%) scale(.80,.84)',opacity:.22,offset:0},
  {clipPath:'inset(0 0 23% 0)',transform:'translateY(-4%) scale(.93,.94)',opacity:1,offset:.48},
  {clipPath:'inset(0 0 0% 0)',transform:'translateY(1%) scale(1.015,1.02)',opacity:1,offset:.85},
  {clipPath:'inset(0 0 0% 0)',transform:'none',opacity:1,offset:1}
 ],{duration:950,easing:'cubic-bezier(.22,.70,.34,1)'});
}
function updateUnfold(i,reveal,animate){
 revealAnimation?.cancel();revealObserver?.disconnect();
 id('unfold-name').textContent=looks[i][0];
 id('unfold-material').textContent=looks[i][1];
 cloth.setAttribute('aria-label',looks[i][0]+' full saree. Open fabric zoom.');
 revealImage.src=garment(i);
 if(reveal)navigate(unfold);
 if(reduce()||(!animate&&!reveal))return;
 if(!reveal){replayFold();return;}
 revealObserver=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting))replayFold();},{threshold:.42});
 revealObserver.observe(cloth);
}
function moveOpening(dir){choose(n+dir);}
id('opening-prev').addEventListener('click',()=>moveOpening(-1));
id('opening-next').addEventListener('click',()=>moveOpening(1));
id('replay-fold').addEventListener('click',replayFold);
openingDisplay.addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveOpening(e.key==='ArrowLeft'?-1:1);}
});
let openingStart=null;
openingDisplay.addEventListener('touchstart',e=>{openingStart=e.touches.length===1?[e.touches[0].clientX,e.touches[0].clientY]:null;},{passive:true});
openingDisplay.addEventListener('touchend',e=>{
 if(!openingStart||e.touches.length){openingStart=null;return;}
 const [x,y]=openingStart;openingStart=null;
 const dx=e.changedTouches[0].clientX-x,dy=e.changedTouches[0].clientY-y;
 if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.25){skipTapUntil=performance.now()+300;moveOpening(dx<0?1:-1);}
},{passive:true});
openingDisplay.addEventListener('touchcancel',()=>{openingStart=null;},{passive:true});
window.addEventListener('pageshow',()=>{revealImage.decode().then(()=>{if(scrollY<110)replayFold();}).catch(()=>{});},{once:true});
const vd=id('fabric-view'), viewport=id('fabric-pan'), weave=id('fabric-image');
const pointers=new Map();
let factor=1,panX=0,panY=0,baseWidth=1,baseHeight=1;
function constrainPan(){
 const maxX=Math.max(0,(baseWidth*factor-viewport.clientWidth)/2);
 const maxY=Math.max(0,(baseHeight*factor-viewport.clientHeight)/2);
 panX=Math.max(-maxX,Math.min(maxX,panX));panY=Math.max(-maxY,Math.min(maxY,panY));
}
function paintWeave(){
 constrainPan();
 weave.style.transform='translate(-50%,-50%) translate('+panX+'px,'+panY+'px) scale('+factor+')';
 id('grain-level').textContent=Number(factor.toFixed(2))+'×';
 id('grain-minus').disabled=factor<=1;
 id('grain-plus').disabled=factor>=4;
 viewport.classList.toggle('can-pan',factor>1);
}
function sizeWeave(){
 if(!weave.naturalWidth||!vd.open)return;
 const fit=Math.min(viewport.clientWidth/weave.naturalWidth,viewport.clientHeight/weave.naturalHeight,1);
 baseWidth=weave.naturalWidth*fit;baseHeight=weave.naturalHeight*fit;
 weave.style.width=baseWidth+'px';weave.style.height=baseHeight+'px';paintWeave();
}
function zoomTo(amount,clientX,clientY){
 const next=Math.max(1,Math.min(4,amount)), rect=viewport.getBoundingClientRect();
 const anchorX=(clientX??(rect.left+rect.width/2))-rect.left-rect.width/2;
 const anchorY=(clientY??(rect.top+rect.height/2))-rect.top-rect.height/2;
 const ratio=next/factor;
 panX=anchorX-(anchorX-panX)*ratio;panY=anchorY-(anchorY-panY)*ratio;factor=next;paintWeave();
}
function openFabric(){
 factor=1;panX=0;panY=0;pointers.clear();
 id('fabric-title').textContent=looks[n][0]+' · '+looks[n][1]+' weave';
 weave.alt='Illustrative macro sample of '+looks[n][1].toLowerCase()+' for '+looks[n][0];
 weave.src=macro(n);vd.showModal();sizeWeave();paintWeave();
}
cloth.addEventListener('click',()=>{if(performance.now()>=skipTapUntil)openFabric();});id('open-weave').addEventListener('click',openFabric);id('look-weave').addEventListener('click',openFabric);
weave.addEventListener('load',sizeWeave);
window.addEventListener('resize',sizeWeave);
id('grain-plus').addEventListener('click',()=>zoomTo(factor*1.35));
id('grain-minus').addEventListener('click',()=>zoomTo(factor/1.35));
id('grain-reset').addEventListener('click',()=>{factor=1;panX=0;panY=0;paintWeave();});
viewport.addEventListener('wheel',e=>{e.preventDefault();zoomTo(factor*Math.exp(-Math.max(-110,Math.min(110,e.deltaY))*.006),e.clientX,e.clientY);},{passive:false});
viewport.addEventListener('dblclick',e=>zoomTo(factor>1?1:2.3,e.clientX,e.clientY));
viewport.addEventListener('keydown',e=>{
 if(e.key==='+'||e.key==='=')zoomTo(factor*1.35);
 else if(e.key==='-')zoomTo(factor/1.35);
 else if(e.key==='ArrowLeft')panX+=28;
 else if(e.key==='ArrowRight')panX-=28;
 else if(e.key==='ArrowUp')panY+=28;
 else if(e.key==='ArrowDown')panY-=28;
 else return;
 e.preventDefault();paintWeave();
});
const xy=e=>[e.clientX,e.clientY], distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
viewport.addEventListener('pointerdown', e=>{if(e.pointerType==='mouse'&&e.button!==0)return;pointers.set(e.pointerId,xy(e));viewport.setPointerCapture(e.pointerId);});
viewport.addEventListener('pointermove', e=>{
 const old=pointers.get(e.pointerId);if(!old)return;
 const now=xy(e), other=[...pointers].find(([k])=>k!==e.pointerId)?.[1];
 if(other)zoomTo(factor*distance(now,other)/Math.max(1,distance(old,other)),(now[0]+other[0])/2,(now[1]+other[1])/2);
 else{panX+=now[0]-old[0];panY+=now[1]-old[1];paintWeave();}
 pointers.set(e.pointerId,now);
});
for(const ev of ['pointerup','pointercancel','lostpointercapture'])viewport.addEventListener(ev,e=>pointers.delete(e.pointerId));

renderBag();
const initial=Number(new URL(location.href).searchParams.get('look'));choose(Number.isInteger(initial)&&initial>=1&&initial<=6?initial-1:0,{animate:false});
