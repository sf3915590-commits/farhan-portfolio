"use strict";
(()=>{
const defs={
 men:{title:"Men",intro:"Casual layers, lighter tailoring and a classic three-piece suit.",items:[
  ["Denim Layers","Casual","Indigo denim over a cream tee, with straight grey trousers."],
  ["Linen and Chinos","Smart casual","A sand linen shirt with olive chinos and brown shoes."],
  ["Charcoal Three-Piece","Classic","Charcoal tailoring with a pale shirt, fitted waistcoat and narrow tie."]]},
 women:{title:"Women",intro:"Relaxed daywear, a tailored co-ord and an evening dress.",items:[
  ["Soft Blue and Ecru","Casual","A dusty blue cotton top with straight ecru jeans and flats."],
  ["Camel Co-ord","Classic","A camel blazer, pale blouse and wide-leg trousers."],
  ["Burgundy Evening Dress","Occasion","A long-sleeve evening dress with a soft, flowing hem."]]},
 boys:{title:"Boys",intro:"Three looks from playtime to a family occasion.",items:[
  ["Teal and Indigo","Casual","A teal sweatshirt, dark joggers and white trainers."],
  ["Blue Shirt and Chinos","Smart casual","A pale shirt with sand trousers and brown shoes."],
  ["Navy Waistcoat","Occasion","A festive navy waistcoat and a clean white cotton shirt."]]},
 girls:{title:"Girls",intro:"An adult collection (18–28), from relaxed daywear to occasion looks.",items:[
  ["Sage Weekend Layers","Casual","A sage knit with relaxed ivory trousers and cream trainers."],
  ["Blue Floral Midi","Daywear","A dusty-blue adult midi dress with a floral print and light flats."],
  ["Lavender Occasion Midi","Occasion","A tiered lavender midi dress with coordinated flats and a matching bow."]]},
 baby:{title:"Baby Section",intro:"Soft, easy-to-move-in outfits, from rompers to partywear.",items:[
  ["Sage Cotton Romper","Everyday","A simple cotton romper with soft socks and shoes."],
  ["Baggy Cotton Trousers","Playwear","Loose sand trousers with an elastic waist and a dusty blue tee."],
  ["Mauve Party Dress","Occasion","A lined toddler dress with white tights and soft closed shoes."]]}
};
const pieces={
 men:[["Ivory cotton tee","Straight grey trousers","Indigo denim jacket"],["Sand linen shirt","Olive chinos","Brown leather shoes"],["Pale shirt and tie","Charcoal waistcoat and trousers","Charcoal suit jacket"]],
 women:[["Dusty-blue cotton top","Ecru straight-leg jeans","Taupe flats"],["Ivory blouse","Camel wide-leg trousers","Camel tailored blazer"],["Burgundy evening dress","Black flats","Burgundy clutch"]],
 boys:[["Teal cotton sweatshirt","Indigo joggers","White trainers"],["Pale blue button-up","Sand chinos","Brown shoes"],["White cotton shirt","Navy trousers","Navy waistcoat"]],
 girls:[["Ivory relaxed trousers","Sage knit cardigan","Cream trainers"],["Blue floral midi dress","Light flat shoes","Blue hair bow"],["Lavender layered midi dress","Lavender closed flats","Lavender hair bow"]],
 baby:[["Sage cotton romper","Cream cotton socks","Soft toddler shoes"],["Dusty-blue long-sleeve tee","Baggy cotton trousers","Soft toddler shoes"],["Mauve party dress","White toddler tights","Tiny party shoes"]]
};
const byId=id=>document.getElementById(id);
const requested=new URLSearchParams(location.search).get("section"), key=Object.hasOwn(defs,requested)?requested:"men", group=defs[key];
const quiet=matchMedia("(prefers-reduced-motion: reduce)");const rail=byId("looks"), timeline=byId("look-preview"), stage=timeline.querySelector(".look-stage"), canvas=byId("look-canvas"), ctx=canvas.getContext("2d");
const artwork=key==="girls"?"girls-adult":key;
const atlas=new Image(), atlasPath="assets/ward-"+artwork+".webp";let atlasReady=false;
let current=-1, queued=false, painted="", cellW=0,cellH=0,lastPiece=-1;
const fabrics=[...stage.querySelectorAll(".cloth-layer")], pieceCaption=byId("piece-caption"), railPieces=byId("piece-rail");
stage.style.setProperty("--piece-atlas",'url("assets/layers-'+artwork+'.webp")');
const partImage=new Image();partImage.src="assets/layers-"+artwork+".webp";

const clamp=(v)=>Math.max(0,Math.min(1,v));const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
document.title=group.title+" · Atelier No. 07";
const title=byId("wardrobe-title");title.replaceChildren(document.createTextNode(key==="baby"?"The ":""),Object.assign(document.createElement("em"),{textContent:group.title}));
byId("wardrobe-copy").textContent=group.intro;
document.querySelectorAll("[data-collection]").forEach(a=>{if(a.dataset.collection===key)a.setAttribute("aria-current","page");});
rail.style.setProperty("--atlas",'url("'+atlasPath+'")');stage.style.setProperty("--outfit-atlas",'url("'+atlasPath+'")');
const buttons=[], line=byId("hanger-line"), panel=document.querySelector(".editorial-focus");
const colors={men:["#223471","#ab6820","#a22850"],women:["#0b6770","#9a552f","#891d46"],boys:["#087367","#ac6421","#294596"],girls:["#267050","#2c5aa7","#6848a0"],baby:["#2d7255","#2b5e93","#9c466d"]};
let active=0, aiming=false, idle;
const crop=(group,n,type)=>"assets/editorial/"+group+"-"+n+"-"+type+".webp";
const fromLink=Number(new URLSearchParams(location.search).get("look"));
const within=(n)=>(n+group.items.length)%group.items.length;
const asset=(el,n)=>{const src=crop(key,n,"ward");if(el.getAttribute("src")!==src)el.src=src;};
const stepTo=(n,scroll=false)=>{
 active=within(n);
 const [name,style,detail]=group.items[active];
 byId("rail-name").textContent=name;byId("rail-desc").textContent=detail;
 byId("rail-count").textContent=String(active+1).padStart(2,"0")+" / 03 · "+style;
 const main=byId("focus-main");asset(main,active);main.alt=name;
 asset(byId("focus-before"),within(active-1));asset(byId("focus-after"),within(active+1));
 panel.style.setProperty("--focus-tone",colors[key][active]);
 main.animate?.(quiet.matches?[]:[{opacity:.45,scale:".94"},{opacity:1,scale:"1"}],{duration:350});
 buttons.forEach((b,j)=>{b.setAttribute("aria-pressed",String(j===active));b.style.setProperty("--tilt",(j-active)*5+"deg");});
 line.querySelectorAll("a").forEach(a=>a.toggleAttribute("data-current",a.dataset.look===key+":"+active));
 if(scroll && rail.scrollWidth>rail.clientWidth+2){
 const b=buttons[active],left=b.offsetLeft+(b.offsetWidth-rail.clientWidth)/2;
 clearTimeout(idle);aiming=!quiet.matches;rail.scrollTo({left,behavior:quiet.matches?"instant":"smooth"});
 idle=setTimeout(()=>{aiming=false;},500);
 }
};
Object.entries(defs).forEach(([k,g])=>g.items.forEach(([name],i)=>{
 const a=document.createElement("a"),img=document.createElement("img"),caption=document.createElement("span");
 a.href="?section="+k+"&look="+i+"#looks";a.dataset.look=k+":"+i;a.setAttribute("aria-label",g.title+": "+name);
 img.src=crop(k,i,"layers");img.alt="";img.loading="lazy";caption.textContent=name;a.append(img,caption);line.append(a);
 if(k===key)a.addEventListener("click",e=>{e.preventDefault();stepTo(i,true);rail.scrollIntoView({behavior:quiet.matches?"instant":"smooth",block:"center"});});
}));
group.items.forEach(([name,kind],i)=>{
 const b=document.createElement("button"), image=document.createElement("img"), label=document.createElement("span"), kindEl=document.createElement("small"),titleEl=document.createElement("strong");
 b.type="button";b.style.setProperty("--tone",colors[key][i]);b.setAttribute("aria-controls","rail-name");
 image.src=crop(key,i,"ward");image.alt="";label.className="card-copy";kindEl.textContent=kind;titleEl.textContent=name;
 label.append(kindEl,titleEl);b.append(image,label);rail.append(b);buttons.push(b);
 b.addEventListener("click",()=>stepTo(i,true));
});
const interrupt=()=>{aiming=false;clearTimeout(idle);};
rail.addEventListener("pointerdown",interrupt,{passive:true});rail.addEventListener("wheel",interrupt,{passive:true});
rail.addEventListener("scroll",()=>{
 if(aiming||rail.scrollWidth<=rail.clientWidth+2)return;
 const box=rail.getBoundingClientRect(), center=(box.left+box.right)/2;
 const ds=buttons.map(b=>{const r=b.getBoundingClientRect();return Math.abs((r.left+r.right)/2-center);});
 const i=ds.indexOf(Math.min(...ds));if(i!==active)stepTo(i);
},{passive:true});
rail.addEventListener("keydown",e=>{if(!["ArrowRight","ArrowLeft"].includes(e.key))return;e.preventDefault();stepTo(active+(e.key==="ArrowRight"?1:-1),true);buttons[active].focus({preventScroll:true});});
document.querySelectorAll("[data-rail-step]").forEach(b=>b.addEventListener("click",()=>stepTo(active+Number(b.dataset.railStep),true)));
byId("rail-preview").addEventListener("click",()=>choose(active));
const initial=Number.isInteger(fromLink)&&fromLink>=0&&fromLink<group.items.length?fromLink:0;
stepTo(initial);if(initial && rail.scrollWidth>rail.clientWidth+2){requestAnimationFrame(()=>{const b=buttons[initial];rail.scrollTo({left:b.offsetLeft+(b.offsetWidth-rail.clientWidth)/2,behavior:"instant"});});}
function draw(frame){
 if(!atlasReady||!ctx||current<0)return;
 const pos=clamp(frame/2)*2, a=Math.floor(pos), b=Math.min(2,a+1), mix=smooth(pos-a);
 const token=current+":"+pos.toFixed(3);
 if(token===painted)return;painted=token;
 ctx.clearRect(0,0,canvas.width,canvas.height);
 const put=(f,opacity)=>{ctx.globalAlpha=opacity;ctx.drawImage(atlas,f*cellW,current*cellH,cellW,cellH,0,0,canvas.width,canvas.height);};
 put(a,1);if(a!==b)put(b,mix);
 ctx.globalAlpha=1;canvas.dataset.painted="true";canvas.dataset.pose=pos.toFixed(3);
}
function previewPieces(progress){
 const simple=quiet.matches, seq=progress<.10?0:clamp((progress-.10)/.70)*2;
 const on=simple?2:Math.round(seq);
 if(on!==lastPiece){lastPiece=on;pieceCaption.textContent=pieces[key][current][on];
  fabrics.forEach((_,j)=>{const li=railPieces.children[j];li.toggleAttribute("data-selected",j===on);li.toggleAttribute("data-seen",simple||j<=on);});
 }
 fabrics.forEach((layer,j)=>{
  const dist=seq-j;
  const alpha=simple?Number(j===2):1-smooth((Math.abs(dist)-.13)/.65);
  layer.style.setProperty("--item-opacity",alpha.toFixed(3));
  layer.style.setProperty("--item-rise",(Math.max(-1,Math.min(1,dist))*-34).toFixed(2)+"px");
  layer.style.setProperty("--item-scale",(1-Math.min(1,Math.abs(dist))*.13).toFixed(3));
 });
 stage.dataset.layer=String(on+1);
}
function update(){
 queued=false;if(current<0||timeline.hidden)return;
 const b=timeline.getBoundingClientRect(), total=b.height-stage.getBoundingClientRect().height;
 const p=clamp(-b.top/Math.max(1,total));
 canvas.dataset.progress=p.toFixed(3);
 previewPieces(p);
 if(quiet.matches){draw(1);return;}
 const cycle=(p*1.65)%1;
 const gait=cycle<=.5?cycle*4:(1-cycle)*4;
 stage.style.setProperty("--drift-x",Math.sin(p*Math.PI*3.3)*5+"px");
 stage.style.setProperty("--step-lift",(-Math.abs(Math.sin(p*Math.PI*3.3))*7).toFixed(1)+"px");
 stage.style.setProperty("--approach",String(.94+p*.08));
 stage.style.setProperty("--appearance",String(.92+.08*smooth(p/.14)));
 draw(gait);
}
function schedule(){if(!queued){queued=true;requestAnimationFrame(update);}}
function choose(i){
 current=i;painted="";lastPiece=-1;timeline.hidden=false;
 railPieces.replaceChildren(...pieces[key][i].map((part,j)=>{
  const li=document.createElement("li"), tile=document.createElement("span"), text=document.createElement("span");
  tile.className="piece-mini";tile.setAttribute("aria-hidden","true");text.className="piece-name";text.textContent=part;
  const pos=(j*50)+"% "+(i*50)+"%";tile.style.backgroundPosition=pos;fabrics[j].style.backgroundPosition=pos;
  li.append(tile,text);return li;
 }));
 previewPieces(0);
 const [name,kind,detail]=group.items[i];
 stepTo(i);
 byId("look-title").textContent=name;byId("look-style").textContent=kind;byId("look-detail").textContent=detail;canvas.setAttribute("aria-label",name+" in a scroll-controlled fashion preview");stage.style.setProperty("--outfit-row",i*50+"%");
 draw(quiet.matches?1:0);
 timeline.scrollIntoView({behavior:quiet.matches?"instant":"smooth",block:"start"});
 schedule();
}
atlas.decoding="async";atlas.src=atlasPath;
atlas.decode().then(()=>{cellW=atlas.naturalWidth/3;cellH=atlas.naturalHeight/3;atlasReady=true;schedule();}).catch(()=>{});
addEventListener("scroll",schedule,{passive:true});addEventListener("resize",schedule,{passive:true});quiet.addEventListener?.("change",schedule);
})();
