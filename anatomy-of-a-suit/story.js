"use strict";
(() => {
 const story=document.querySelector("#story"), stage=document.querySelector("#stage");
 const models=[...stage.querySelectorAll(".model")], captions=[...stage.querySelectorAll(".caption")], dots=[...stage.querySelectorAll(".chapters button")], count=document.querySelector("#num");
 const quiet=matchMedia("(prefers-reduced-motion: reduce)");
 const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
 const smooth=t=>{const x=clamp(t);return x*x*(3-2*x);};
 let current=-1,scheduled=false;
 const timeline=[0,.22,.42,.60,.75,.88,1];
 function getPhase(t){let i=0;while(i<timeline.length-2&&t>timeline[i+1])i++;
  return i+clamp((t-timeline[i])/(timeline[i+1]-timeline[i]));}
 function paint(){
  scheduled=false;
  const bounds=story.getBoundingClientRect(), available=bounds.height-stage.getBoundingClientRect().height*(stage.hasAttribute("data-scroll-finale")?2:1);
  const progress=clamp(-bounds.top/Math.max(1,available)), path=getPhase(progress);
  stage.style.setProperty("--progress",progress.toFixed(4));
  stage.style.setProperty("--opening",String(1-smooth(path/.8)));
  stage.style.setProperty("--beam",String(.78+.22*Math.sin(progress*4)));
  const step=Math.round(path);
  if(current!==step){
   stage.dataset.chapter=step;count.textContent=String(step+1).padStart(2,"0");
   captions.forEach((c,i)=>{c.inert=i!==step;c.setAttribute("aria-hidden",String(i!==step));});
   dots.forEach((d,i)=>i===step?d.setAttribute("aria-current","step"):d.removeAttribute("aria-current"));
   current=step;
  }
  models.forEach((model,i)=>{
   const d=path-i, u=quiet.matches?Number(i===step):1-smooth((Math.abs(d)-.13)/.7);
   const split=(i===1?19:i===2?13:24) + Math.sin(clamp((d+.6)/1.2)*Math.PI)*(i===3?26:16);
   model.style.setProperty("--split",quiet.matches?0:split.toFixed(1));
   model.style.opacity=(i===0 ? .79 : .98)*u;
   model.style.transform=quiet.matches?"none":`translateY(${clamp(d,-1,1)*-25}px) scale(${1-clamp(Math.abs(d))*.065})`;
  });
  captions.forEach((c,i)=>{
   c.style.opacity=quiet.matches?Number(i===step):1-smooth((Math.abs(path-i)-.26)/.48);
   c.style.translate=quiet.matches?"none":"0 "+Math.round(clamp(path-i,-1,1)*-15)+"px";
  });
 }
 function invalidate(){if(!scheduled){scheduled=true;requestAnimationFrame(paint);}}
 function go(i){
  const y=story.getBoundingClientRect().top+window.scrollY, end=story.getBoundingClientRect().height-stage.getBoundingClientRect().height*(stage.hasAttribute("data-scroll-finale")?2:1);
  window.scrollTo({top:y+end*(i===6&&stage.hasAttribute("data-scroll-finale")?.985:timeline[i]),behavior:quiet.matches?"instant":"smooth"});
 }
 window.addEventListener("scroll",invalidate,{passive:true});window.addEventListener("resize",invalidate,{passive:true});quiet.addEventListener?.("change",invalidate);
 window.addEventListener("pageshow",invalidate);
 document.querySelectorAll("[data-step]").forEach(b=>b.addEventListener("click",()=>go(Number(b.dataset.step))));
 stage.querySelector(".chapters").addEventListener("keydown",e=>{
  if(!["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Home","End"].includes(e.key))return;
  e.preventDefault();const source=dots.indexOf(document.activeElement), at=source<0?current:source;
  const i=e.key==="Home"?0:e.key==="End"?timeline.length-1:clamp(at+(["ArrowUp","ArrowLeft"].includes(e.key)?-1:1),0,timeline.length-1);
  dots[i].focus({preventScroll:true});go(i);
 });
 const dlg=document.querySelector("#fit"), form=document.querySelector("#fitting"), output=document.querySelector("#fitting-result");
 document.querySelectorAll("[data-fit]").forEach(b=>b.addEventListener("click",()=>{output.textContent="";dlg.showModal();}));
 document.querySelector("#exit").addEventListener("click",()=>dlg.close());
 form.addEventListener("submit",e=>{
  e.preventDefault();const data=new FormData(form);
  output.textContent=`Preview only: ${data.get("garment")} on ${data.get("date")}. Nothing was sent.`;
 });
 paint();
})();
