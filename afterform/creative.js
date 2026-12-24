(() => {
 const q=(s)=>document.querySelector(s), qa=(s)=>Array.from(document.querySelectorAll(s));
 const scenes=[
 ['night-train.webp','A streetwear model on a luminous underground train platform','THE LAST TRAIN'],
 ['hero.webp','Two models in utility streetwear against concrete architecture','THE CONCRETE STUDY']
 ];
 let scene=0, paused=matchMedia('(prefers-reduced-motion:reduce)').matches, timer=null;
 const img=q('#campaign-image'),alt=q('#campaign-alt'),frame=q('#campaign-frame');
 const panels=[img,alt];alt.alt=scenes[1][1];
 function showScene(index){
   if(!scenes[index])return;
   scene=index;
   panels.forEach((el,i)=>{el.classList.toggle('scene-active',i===index);el.setAttribute('aria-hidden',String(i!==index))});
   q('#frame-count').textContent='FRAME 0'+(index+1)+' / 02';q('#scene-label').textContent=scenes[index][2];
   qa('.scene-tab[data-scene]').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
 }
 function schedule(){clearInterval(timer);timer=null;if(!paused&&!document.hidden)timer=setInterval(()=>showScene((scene+1)%scenes.length),3000)}
 function updatePause(){frame.classList.toggle('motion-paused',paused);q('#scene-pause').textContent=paused?'Play loop':'Pause loop';q('#scene-pause').setAttribute('aria-pressed',String(paused));schedule()}
 qa('.scene-tab[data-scene]').forEach(b=>b.addEventListener('click',()=>{showScene(Number(b.dataset.scene));schedule()}));
 q('#scene-pause').addEventListener('click',()=>{paused=!paused;updatePause()});document.addEventListener('visibilitychange',schedule);updatePause();
 const lookImg=q('#look-img');
 function syncLook(){
   qa('.look-thumb').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===look)));
   q('#look-frame').textContent='0'+(look+1)+'.03';
   lookImg.classList.remove('is-switching');void lookImg.offsetWidth;lookImg.classList.add('is-switching');
 }
 qa('.look-thumb').forEach(b=>b.addEventListener('click',()=>{showLook(Number(b.dataset.look));syncLook()}));
 q('#prev').addEventListener('click',syncLook);q('#next').addEventListener('click',syncLook);
 q('#look-shop').addEventListener('click',()=>{
   const id=data[look].id;
   openProduct(id);
 });

})();
