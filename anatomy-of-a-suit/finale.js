"use strict";
(()=>{
 const stage=document.querySelector("#stage"), story=document.querySelector("#story"), canvas=document.querySelector("#procession");
 if(!stage||!story||!canvas)return;
 const ctx=canvas.getContext("2d",{alpha:false}), reduction=matchMedia("(prefers-reduced-motion: reduce)");
 if(!ctx)return;
 const frames=27, sources=[1,2,3].map(i=>{const image=new Image();image.decoding="async";image.src="assets/procession-frames-"+i+".webp";return image;});
 let drawn=-1, framePending=false, ready=false;
 const clamp=x=>Math.min(1,Math.max(0,x));
 function bounds(){
  const stageH=stage.getBoundingClientRect().height, size=story.getBoundingClientRect().height;
  const early=size-stageH*2;
  return {y:window.scrollY+story.getBoundingClientRect().top, first:early*.985, last:size-stageH};
 }
 function paint(index){
  if(!ready||drawn===index)return;
  const slot=index%9, sheet=sources[Math.floor(index/9)];
  ctx.drawImage(sheet,(slot%3)*504,Math.floor(slot/3)*294,504,294,0,0,504,294);
  drawn=index;canvas.dataset.frame=String(index);canvas.dataset.ready="";
 }
 function update(){
  framePending=false;
  if(stage.dataset.chapter!=="6")return;
  const b=bounds();const p=clamp((window.scrollY-b.y-b.first)/(b.last-b.first));
  if(reduction.matches){paint(0);}
  else{paint(Math.round(p*(frames-1)));}
 }
 function askFrame(){if(!framePending){framePending=true;requestAnimationFrame(update);}}
 Promise.all(sources.map(image=>image.decode())).then(()=>{ready=true;paint(0);askFrame();}).catch(()=>{});
 window.addEventListener("scroll",askFrame,{passive:true});
 window.addEventListener("resize",askFrame,{passive:true});
 new MutationObserver(askFrame).observe(stage,{attributes:true,attributeFilter:["data-chapter"]});
 reduction.addEventListener?.("change",askFrame);
 if(location.hash==="#finale"){
  history.scrollRestoration="manual";
  const jump=()=>requestAnimationFrame(()=>{const b=bounds();scrollTo({top:b.y+b.first,behavior:"instant"});});
  jump();
  window.addEventListener("pageshow",jump,{once:true});
 }
})();
