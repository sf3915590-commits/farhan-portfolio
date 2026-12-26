import * as THREE from './three.module.js';
const $=id=>document.getElementById(id), sceneCanvas=$('scene'), panel=$('panel-body'), photo=$('interior-photo'), copy=$('scene-copy');
const towers=[
 {name:'Cove',tag:'01',floors:26,x:-17,z:1,w:8.4,d:7.2,accent:'#e9c294',desc:'The western residence, with broad sunset terraces and calm river views.'},
 {name:'Aurelia',tag:'02',floors:32,x:-6,z:-2,w:8.8,d:7.7,accent:'#e4b98a',desc:'The tallest residence, framed by sweeping city and waterfront panoramas.'},
 {name:'Mistral',tag:'03',floors:29,x:6,z:-.6,w:8.7,d:7.3,accent:'#b3d3dd',desc:'A slender eastern silhouette with layered balconies and a water-facing plan.'},
 {name:'Solace',tag:'04',floors:23,x:17,z:2.1,w:8.2,d:7,accent:'#f0c39b',desc:'The quieter garden residence, with generous terraces overlooking the promenade.'}
];const FLOOR=1.65,BASE=2.8;
const state={view:'site',tower:1,floor:23,room:'living',photo:true,render:true,hover:null,drag:null,webgl:true};
const roomData={living:{name:'Living & dining',subtitle:'Open-plan living with panoramic glazing',image:'living.webp',area:'48 m²'},bedroom:{name:'Primary bedroom',subtitle:'Private retreat with a waterfront outlook',image:'bedroom.webp',area:'28 m²'}};
const byFloor=()=>towers[state.tower],data=()=>({size:184+state.tower*8+(state.floor>=25?12:0),beds:3,baths:3,terrace:24+state.tower*2});
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches;const isMobile=()=>window.innerWidth<=700;
let renderer,siteScene,planScene,roomScene,camera,activeScene,clock,anim=null,frame=0,controls={az:.20,el:.40,r:75,target:new THREE.Vector3(0,22,0)},towerMeshes=[],floorHits=[],roomHits=[],floorHighlight,labels=[],pointer=new THREE.Vector2,raycaster=new THREE.Raycaster,waterMat,roomFullWalls=[],roomGroup,roomBackdrop,raf;
const clamp=(a,b,c)=>Math.min(c,Math.max(b,a));const lerp=(a,b,t)=>a+(b-a)*t;
const seeded=(seed)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const material=(c,opt={})=>new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.14,...opt});
function box(parent,x,y,z,w,h,d,mat){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m
}
function cyl(parent,x,y,z,r1,r2,h,mat,n=12){let m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),mat);m.position.set(x,y,z);parent.add(m);return m}
function sphere(parent,x,y,z,r,mat,sx=1,sy=1,sz=1){let m=new THREE.Mesh(new THREE.SphereGeometry(r,12,9),mat);m.position.set(x,y,z);m.scale.set(sx,sy,sz);parent.add(m);return m}
function texture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');draw(ctx,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
function skyTexture(){return texture(1024,512,(c,w,h)=>{
 const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#07162f');g.addColorStop(.34,'#183453');g.addColorStop(.60,'#705f79');g.addColorStop(.74,'#d29b90');g.addColorStop(.88,'#466781');g.addColorStop(1,'#173348');c.fillStyle=g;c.fillRect(0,0,w,h);
 const r=seeded(314);for(let i=0;i<160;i++){let x=r()*w,y=r()*h*.58,rx=24+r()*85,ry=3+r()*9;let grad=c.createRadialGradient(x,y,0,x,y,rx);grad.addColorStop(0,'rgba(231,201,200,.11)');grad.addColorStop(1,'rgba(118,155,179,0)');c.save();c.translate(x,y);c.scale(1,ry/rx);c.translate(-x,-y);c.fillStyle=grad;c.fillRect(x-rx,y-rx,rx*2,rx*2);c.restore()}
 })}
function windowTexture(floors,cols,seed){
 return texture(768,Math.min(2048,floors*50),(c,w,h)=>{
  let r=seeded(seed),cw=w/cols,ch=h/floors;c.fillStyle='#223547';c.fillRect(0,0,w,h);
  for(let f=0;f<floors;f++){for(let k=0;k<cols;k++){
   let x=k*cw,y=f*ch,lit=r()>.43, g=c.createLinearGradient(x,y,x+cw,y+ch);
   if(lit){let a=['#bda37e','#ecc18b','#b79761','#8e8069','#ffdc9e'][Math.floor(r()*5)];g.addColorStop(0,a);g.addColorStop(1,'#3b3944')}else{g.addColorStop(0,'#567084');g.addColorStop(1,'#10283b')}
   c.fillStyle=g;c.fillRect(x+2,y+2,cw-4,ch-4);
   // Individual mullions, curtains and faint interior silhouettes.
   c.fillStyle=lit?'#483c32aa':'#0b1b2caf';c.fillRect(x+cw*.47,y+2,2,ch-4);
   if(lit&&r()>.45){c.fillStyle='#e4c6a178';c.fillRect(x+cw*.73,y+3,Math.max(3,cw*.2),ch-6);c.fillStyle='#382f3b88';c.fillRect(x+cw*.12,y+ch*.58,cw*.34,ch*.38)}
   c.fillStyle='rgba(212,230,243,.13)';c.fillRect(x+3,y+3,cw-7,2);
  }c.fillStyle='#536571';c.fillRect(0,f*ch,w,3);c.fillStyle='#152331';c.fillRect(0,f*ch+3,w,1)}
 })
}
function facadeMat(floors,cols,seed){let t=windowTexture(floors,cols,seed);return material('#cad8e2',{map:t,emissive:'#6b6d6b',emissiveMap:t,emissiveIntensity:.9,roughness:.28,metalness:.31})}
function sceneLighting(s,bright=false){
 s.add(new THREE.HemisphereLight(bright?0xc8e0f1:0x8baece,bright?0x805d48:0x2b3640,bright?2.6:2.1));
 const sun=new THREE.DirectionalLight(bright?0xffe0b6:0xffcda4,bright?2.8:3.0);sun.position.set(-25,40,19);s.add(sun);
 const rim=new THREE.DirectionalLight(0xc5ddff,bright?1.6:2.7);rim.position.set(20,24,-25);s.add(rim);
 const fill=new THREE.DirectionalLight(0xabc5de,.7);fill.position.set(15,12,70);s.add(fill);
}
const concrete=material('#a8a39d',{roughness:.82,metalness:.02}), trim=material('#a6b4bc',{roughness:.42,metalness:.32}), balcony=material('#647c91',{metalness:.35,roughness:.26}), gold=material('#d3b485',{emissive:'#d39850',emissiveIntensity:.32,metalness:.3,roughness:.3});
function makeSite(){
 const s=new THREE.Scene();s.background=skyTexture();s.fog=new THREE.FogExp2(0x95a5b0,.0034);sceneLighting(s);
 // Shore platform, landscaped promenade and recessed access lanes.
 box(s,0,-.55,-6,74,1.2,47,material('#3d4c4c',{roughness:.92,metalness:0}));
 box(s,0,.03,13.6,74,.12,5.4,material('#a8a59d',{roughness:.9,metalness:.02}));
 box(s,0,-.06,16.8,74,.58,1,concrete);box(s,0,.34,16.25,74,.14,.18,gold);
 box(s,0,.04,9.35,74,.16,2.8,material('#434e52',{roughness:.9,metalness:.01}));
 // Fine stone paving bands and waterfront rail.
 for(let k=0;k<37;k++){box(s,-36+k*2,.11,13.6,.025,.02,5.25,material('#647273',{roughness:.9}));}
 const rail=material('#8d9c9c',{metalness:.65,roughness:.35});let posts=[];
 for(let x=-36;x<=36;x+=2.4){posts.push([x,.61,16.01,.055,.94,.055]);}
 instBoxes(s,posts,rail);box(s,0,1.08,16.0,73,.055,.055,rail);
 let lampmat=material('#ffcf85',{emissive:'#ffb24f',emissiveIntensity:2.2});
 for(let x=-32;x<=32;x+=8){cyl(s,x,.95,14.7,.06,.08,1.9,rail);sphere(s,x,1.96,14.7,.16,lampmat);box(s,x,.14,10.9,1,.2,1.3,concrete)}
 // Blue-hour water and glints, reflected columns from lit façades.
 waterMat=new THREE.ShaderMaterial({uniforms:{time:{value:0}},vertexShader:`varying vec3 wp;void main(){vec4 p=modelMatrix*vec4(position,1.0);wp=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,fragmentShader:`varying vec3 wp;uniform float time;float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec2 p=wp.xz;float a=sin(p.y*4.1+p.x*.6+time*.8)*.5+.5;float b=sin(p.y*1.4-p.x*.9-time*.35)*.5+.5;float n=hash(floor(p*vec2(1.3,8.0)));vec3 c=mix(vec3(.025,.09,.15),vec3(.15,.28,.36),a*.37+b*.43);float shore=exp(-max(0.,p.y-17.)*.032);float stripes=0.;for(int i=0;i<4;i++){float x=-17.+float(i)*11.4;stripes+=exp(-abs(p.x-x+sin(p.y*.42+time*.4)*1.2)*.28);}float spec=pow(max(0.,a*.5+b*.4+n*.1),6.);c+=vec3(.47,.32,.13)*stripes*spec*shore*.8;c+=vec3(.12,.18,.23)*pow(n,12.)*.12;gl_FragColor=vec4(c,1.);}`});
 const water=new THREE.Mesh(new THREE.PlaneGeometry(230,170),waterMat);water.rotation.x=-Math.PI/2;water.position.set(0,-.17,100);s.add(water);
 // Detailed four glass towers. Floor meshes are indexed with hit data independent of façade texture.
 towerMeshes=[];floorHits=[];let slabRows=[],rails=[],fins=[],roofEdges=[];
 for(let idx=0;idx<towers.length;idx++){
  let t=towers[idx],g=new THREE.Group();g.position.set(t.x,0,t.z);s.add(g);towerMeshes.push(g);
  const podiumMat=material('#526575',{roughness:.35,metalness:.38}),plinth=box(g,0,1.0,0,t.w+2.1,2,t.d+2.1,podiumMat);
  let pm=facadeMat(2,8,71+idx);box(g,0,1.58,.15,t.w+1.6,1.7,t.d+1.8,pm);box(g,0,2.53,0,t.w+2,.25,t.d+2,concrete);box(g,0,.54,t.d*.5+1.15,t.w+1.9,.21,1.2,gold);
  const h=t.floors*FLOOR, mats=[facadeMat(t.floors,6,99+idx*4),facadeMat(t.floors,6,92+idx*5),trim,trim,facadeMat(t.floors,8,114+idx*9),facadeMat(t.floors,8,213+idx*5)];
  box(g,0,BASE+h/2,0,t.w,h,t.d,mats);
  for(let f=1;f<=t.floors;f++){
   let y=BASE+(f-1)*FLOOR;
   let extend=(idx===1?1.03:idx===2?(.78+.23*Math.sin(f*.36)):.82+.1*Math.sin(f*.6));let ww=t.w+extend,dd=t.d+extend*.96;
   slabRows.push([t.x,y+.12,t.z,ww,.12,dd]);
   rails.push([t.x,y+.58,t.z+dd/2,ww-.12,.08,.1],[t.x,y+.59,t.z-dd/2,ww-.12,.08,.1]);
   // Balcony glass is transparent-look, with slim continuous rim.
   rails.push([t.x-ww/2,y+.57,t.z,.08,.07,dd],[t.x+ww/2,y+.57,t.z,.08,.07,dd]);
   const hit=new THREE.Mesh(new THREE.BoxGeometry(ww,FLOOR-.04,dd),new THREE.MeshBasicMaterial({visible:false}));hit.position.set(t.x,y+FLOOR/2,t.z);hit.userData={tower:idx,floor:f};s.add(hit);floorHits.push(hit)
  }
  // Recessed vertical spines and articulated crown.
  for(let x of [-t.w*.46,t.w*.46]){fins.push([t.x+x,BASE+h/2,t.z+t.d*.51,.16,h,.22]);fins.push([t.x+x,BASE+h/2,t.z-t.d*.51,.16,h,.22])}
  for(let z of [-t.d*.46,t.d*.46]){fins.push([t.x+t.w*.51,BASE+h/2,t.z+z,.22,h,.16]);fins.push([t.x-t.w*.51,BASE+h/2,t.z+z,.22,h,.16])}
  box(g,0,BASE+h+.13,0,t.w+.92,.3,t.d+.92,trim);box(g,0,BASE+h+.65,0,t.w*.68,.8,t.d*.7,facadeMat(1,4,221+idx));box(g,0,BASE+h+1.15,0,t.w*.74,.18,t.d*.75,gold);
  for(let z of [-t.d*.41,t.d*.41])roofEdges.push([t.x,BASE+h+.42,t.z+z,t.w+.25,.12,.10]);for(let x of [-t.w*.43,t.w*.43])roofEdges.push([t.x+x,BASE+h+.42,t.z,.1,.12,t.d+.15]);
 }
 instBoxes(s,slabRows,trim);instBoxes(s,rails,balcony);instBoxes(s,fins,gold);instBoxes(s,roofEdges,gold);
 // Urban backdrop, garden greenery, promenade landscaping.
 let rr=seeded(987),cityRows=[];for(let i=0;i<38;i++){let x=(i-19)*4.5,z=-34-rr()*25,h=5+rr()*29,w=2.5+rr()*4,d=3+rr()*5;let fm=facadeMat(Math.max(4,Math.floor(h/1.6)),4,400+i);box(s,x,h/2,z,w,h,d,fm);box(s,x,h+.15,z,w+.2,.3,d+.2,trim)}
 let treeMat=material('#375b4b',{roughness:1,metalness:0}),leafMat=material('#49695a',{roughness:1,metalness:0}),bark=material('#675342',{roughness:.9,metalness:0});
 for(let i=0;i<28;i++){let x=-33+i*2.45,z=7.9+(rr()-.5)*.9; if(i%4===0)continue;cyl(s,x,.9,z,.08,.12,1.8,bark,7);sphere(s,x,2.06,z,.65,treeMat,.88,1.3,.85);sphere(s,x+.35,1.85,z,.4,leafMat,.9,1,.8);}
 for(let x of [-24,-12,0,12,24]){box(s,x,.23,5.8,3,.45,2.2,concrete);for(let i=0;i<7;i++){sphere(s,x-1.2+i*.38,.58,5.8,.32,i%2?treeMat:leafMat,1,.75,1)}}
 let car=material('#c9b49d',{metalness:.45,roughness:.3}),car2=material('#697d8d',{metalness:.4,roughness:.35});for(let i=0;i<8;i++){let x=-30+i*8,z=9.45;box(s,x,.33,z,1.8,.47,.88,i%2?car:car2);box(s,x,.63,z,1.0,.24,.82,balcony)}
 // Hover floor outline rings, deliberately non-blocking.
 floorHighlight=new THREE.Group();let glow=material('#ffcf82',{emissive:'#ffc372',emissiveIntensity:1.8,roughness:.25,metalness:.2});let shade=new THREE.MeshBasicMaterial({color:0xf5ca89,transparent:true,opacity:.17,depthWrite:false});floorHighlight.add(new THREE.Mesh(new THREE.BoxGeometry(1,1,1),shade));floorHighlight.userData.glow=glow;
 for(let i=0;i<4;i++)box(floorHighlight,0,0,0,1,.07,.07,glow);
 floorHighlight.visible=false;s.add(floorHighlight);return s
}
function instBoxes(s,rows,mat){if(!rows.length)return;const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),mat,rows.length),m=new THREE.Matrix4(),q=new THREE.Quaternion(),v=new THREE.Vector3(),scale=new THREE.Vector3();rows.forEach((a,i)=>{v.set(...a.slice(0,3));scale.set(...a.slice(3));m.compose(v,q,scale);mesh.setMatrixAt(i,m)});mesh.instanceMatrix.needsUpdate=true;s.add(mesh)}
function highlight(tower,fl){if(!floorHighlight)return;let t=towers[tower],w=t.w+1.13,d=t.d+1.1;floorHighlight.position.set(t.x,BASE+(fl-1)*FLOOR+FLOOR/2,t.z);let ch=floorHighlight.children;ch[0].scale.set(w,FLOOR*.85,d);ch[1].position.set(0,-FLOOR*.43,d/2);ch[1].scale.set(w,1,1);ch[2].position.set(0,-FLOOR*.43,-d/2);ch[2].scale.set(w,1,1);ch[3].position.set(w/2,-FLOOR*.43,0);ch[3].rotation.y=Math.PI/2;ch[3].scale.set(d,1,1);ch[4].position.set(-w/2,-FLOOR*.43,0);ch[4].rotation.y=Math.PI/2;ch[4].scale.set(d,1,1);floorHighlight.visible=true}
function woodTexture(){return texture(512,512,(c,w,h)=>{let r=seeded(930);c.fillStyle='#9c7851';c.fillRect(0,0,w,h);for(let i=0;i<14;i++){let y=i*h/14;c.fillStyle=['#96724e','#b58c63','#9e7952','#c4a17c'][i%4];c.fillRect(0,y,w,h/14-2);for(let j=0;j<17;j++){c.fillStyle='rgba(72,49,29,.15)';c.fillRect(0,y+r()*h/14,w,1)}}})}
const oak=material('#bf9c72',{map:woodTexture(),roughness:.8,metalness:.01}), marble=material('#ded7c8',{roughness:.39,metalness:.03}), wall=material('#eee6d7',{roughness:.85,metalness:0}), black=material('#232b31',{roughness:.54,metalness:.28}), pale=material('#c9b7a2',{roughness:1,metalness:0}), cushion=material('#e1d9c9',{roughness:1,metalness:0}), walnut=material('#68523b',{map:woodTexture(),roughness:.66,metalness:.02}), glass=material('#9bc6d6',{transparent:true,opacity:.16,roughness:.16,metalness:.2,depthWrite:false}), cloth=material('#8b958e',{roughness:1,metalness:0});
function wallseg(g,x,z,w,d){box(g,x,.62,z,w,1.16,d,wall);let full=box(g,x,1.72,z,w,1.05,d,wall);full.visible=false;roomFullWalls.push(full)}
function sofa(g,x,z,rot=0){let a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a);box(a,0,.25,0,3.0,.4,1.17,pale);box(a,0,.79,-.49,3.02,.68,.30,cushion);for(let i=0;i<3;i++)box(a,-.97+i*.97,.52,.04,.90,.18,.88,cushion);box(a,-1.48,.62,0,.24,.58,1.15,pale);box(a,1.48,.62,0,.24,.58,1.15,pale);for(let i=0;i<3;i++){let c=box(a,-.85+i*.83,.86,-.31,.57,.45,.22,i===1?cloth:cushion);c.rotation.z=(i-1)*.11}return a}
function chair(g,x,z,rot=0){let a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a);box(a,0,.48,0,.68,.15,.68,cushion);box(a,0,.87,-.3,.73,.68,.13,pale);for(let i of [-1,1])for(let j of [-1,1])box(a,i*.26,.23,j*.26,.058,.44,.058,walnut)}
function bed(g,x,z,rot=0,w=2.2){let a=new THREE.Group();a.position.set(x,0,z);a.rotation.y=rot;g.add(a);box(a,0,.22,0,w,.39,2.64,walnut);box(a,0,.50,0,w-.09,.25,2.5,cushion);box(a,0,.63,.32,w-.13,.16,1.72,pale);box(a,0,.92,-1.29,w+.25,1.34,.19,cloth);for(let i of [-1,1])box(a,i*(w*.24),.72,-.84,w*.42,.2,.55,cushion);box(a,0,.72,.86,w-.13,.1,.58,cloth);return a}
function plant(g,x,z,h=.8){cyl(g,x,.17,z,.23,.17,.32,marble,12);cyl(g,x,.17+h/2,z,.026,.033,h,walnut,7);let green=material('#467053',{roughness:1,metalness:0});for(let i=0;i<6;i++){let a=i*Math.PI/3;let m=sphere(g,x+Math.cos(a)*.21,.37+h*.5+i*.07,z+Math.sin(a)*.21,.19,green,.65,1.75,.6);m.rotation.z=Math.sin(a)*.65}}
function rug(g,x,z,w,d,color='#a29c8d'){box(g,x,.045,z,w,.035,d,material(color,{roughness:1,metalness:0}))}
function makePlan(){
 let s=new THREE.Scene();s.background=new THREE.Color(0x142533);s.fog=new THREE.FogExp2(0x142533,.012);sceneLighting(s,true);
 const platform=box(s,0,-.25,0,15.3,.40,11.4,material('#e1d9c9',{roughness:.5,metalness:.03}));box(s,0,-.06,0,14.9,.12,11.0,oak);box(s,-4.9,.015,-3.65,4.9,.04,3.7,marble);box(s,4.75,.015,-3.8,5,.04,3.5,marble);box(s,0,.015,5.07,14.9,.04,.88,marble);
 roomFullWalls=[];roomHits=[];
 // Apartment cutaway: living/dining occupies southern waterfront wing, primary suite east, guest rooms west.
 wallseg(s,0,-5.42,15,.16);wallseg(s,-7.49,-.5,.15,9.85);wallseg(s,7.49,-.6,.15,9.65);wallseg(s,0,-1.8,5.4,.13);wallseg(s,-5.3,-1.8,4.3,.13);wallseg(s,5.45,-1.8,4.1,.13);wallseg(s,2.65,-3.75,.13,3.2);wallseg(s,-2.7,-3.75,.13,3.2);wallseg(s,2.75,1.5,.13,5.8);
 // Water-facing window frames and privacy glass.
 for(let x=-7.3;x<=7.4;x+=1.9){box(s,x,1.38,4.62,.07,2.76,.07,black);box(s,x+.91,1.39,4.62,1.82,2.65,.045,glass)}
 box(s,0,.12,5.55,14.95,.12,.10,black);box(s,0,.95,5.55,14.95,.07,.06,black);for(let x=-7.3;x<=7.3;x+=1.5)box(s,x,.55,5.55,.055,.83,.07,black);
 // Kitchen island and cabinetry.
 box(s,-.05,.48,-4.93,5.0,.93,.82,walnut);box(s,-.05,.99,-4.93,5.04,.11,.87,marble);
 for(let i=0;i<5;i++)box(s,-2.02+i*.98,.52,-4.48,.02,.83,.02,black);box(s,1.1,.48,-3.33,2.6,.94,.92,walnut);box(s,1.1,1.0,-3.33,2.68,.12,1.0,marble);for(let i=0;i<3;i++)chair(s,.15+i*.95,-2.65,Math.PI);
 // Dwellings: living furniture; primary suite.
 rug(s,-4.25,2.0,4.9,3.6);sofa(s,-4.8,.20,Math.PI);sofa(s,-6.6,2.0,Math.PI/2);box(s,-4.65,.38,2.15,1.6,.20,.8,walnut);box(s,-4.65,.5,2.15,1.68,.06,.88,marble);plant(s,-6.8,3.85,1.1);box(s,-5.3,.45,-1.65,2.6,.85,.34,walnut);box(s,-5.3,1.12,-1.62,2.2,.76,.09,black);
 let dt=box(s,.38,.7,2.0,2.1,.12,1.22,walnut);for(let i of [-1,1])for(let j of [-1,1])box(s,.38+i*.83,.32,2.0+j*.44,.055,.65,.06,walnut);chair(s,-.45,2.86,0);chair(s,.92,2.86,0);chair(s,-.45,1.15,Math.PI);chair(s,.92,1.15,Math.PI);plant(s,1.88,3.75,.8);
 rug(s,5.18,2.1,3.9,3.55,'#9c968b');bed(s,5.15,1.97,0,2.3);for(let i of [-1,1]){box(s,5.15+i*1.61,.37,.78,.66,.69,.63,walnut);sphere(s,5.15+i*1.61,.86,.78,.18,gold,1,.9,1)}box(s,5.0,.45,-1.62,3.6,.88,.37,walnut);plant(s,6.8,4.0,1);
 // Guest and utility rooms.
 bed(s,-5.1,-3.58,Math.PI/2,1.75);box(s,-6.9,.35,-4.5,.72,.67,.7,walnut);bed(s,4.7,-3.55,-Math.PI/2,1.75);box(s,6.9,.35,-4.5,.72,.67,.7,walnut);box(s,-3.65,.44,-4.92,.95,.89,.69,marble);box(s,3.55,.44,-4.9,.95,.89,.69,marble);
 for(let x of [-6.3,0,6.4]){chair(s,x,5.1,Math.PI);plant(s,x+.75,5.05,.50)}
 // Raycast invisible floor areas; each room has real camera and optional photo presentation.
 for(let [r,x,z,w,d] of [['living',-2.42,1.45,9.2,5.8],['bedroom',5.14,1.45,4.62,5.8]]){let m=new THREE.Mesh(new THREE.BoxGeometry(w,.03,d),new THREE.MeshBasicMaterial({visible:false}));m.position.set(x,.09,z);m.userData={room:r};s.add(m);roomHits.push(m)}
 return s
}
function buildRoomEnvironment(){// Same plan scene is used for true in-room camera movement. Low partitions become full walls in this view.
 let s=planScene;const r=seeded(2027);let y=0.2;const plane=new THREE.Mesh(new THREE.PlaneGeometry(130,110),material('#183a50',{metalness:.5,roughness:.3}));plane.rotation.x=-Math.PI/2;plane.position.set(0,-4.4,48);s.add(plane);roomBackdrop=new THREE.Group();s.add(roomBackdrop);roomBackdrop.visible=false;for(let k=0;k<27;k++){let x=(k-13)*4.8,z=25+r()*20,h=4+r()*15;box(roomBackdrop,x,h/2-5,z,2.7+r()*2,h,2.8+r()*3,facadeMat(Math.floor(h/1.6)+1,4,820+k))}
}
function mobileOffset(){return isMobile()? .13:0}
function setCamera(target,az,el,r,ms=1050){if(!camera)return;const from={target:controls.target.clone(),az:controls.az,el:controls.el,r:controls.r};let diff=az-from.az;while(diff>Math.PI)diff-=Math.PI*2;while(diff<-Math.PI)diff+=Math.PI*2;anim={from,to:{target:target.clone(),az:from.az+diff,el,r},start:performance.now(),ms:reduced?0:ms};if(!anim.ms)applyCamera(1)}
function applyCamera(q){if(!anim)return;let a=anim;let e=q<.5?2*q*q:1-Math.pow(-2*q+2,2)/2;controls.target.copy(a.from.target).lerp(a.to.target,e);controls.az=lerp(a.from.az,a.to.az,e);controls.el=lerp(a.from.el,a.to.el,e);controls.r=lerp(a.from.r,a.to.r,e);if(q>=1)anim=null}
function pose(){const {target,az,el,r}=controls;camera.position.set(target.x+Math.sin(az)*Math.cos(el)*r,target.y+Math.sin(el)*r,target.z+Math.cos(az)*Math.cos(el)*r);camera.lookAt(target);if(isMobile()){camera.setViewOffset(window.innerWidth,window.innerHeight,0,Math.round(window.innerHeight*.07),window.innerWidth,window.innerHeight)}else{camera.setViewOffset(window.innerWidth,window.innerHeight,Math.round(window.innerWidth*.10),0,window.innerWidth,window.innerHeight)}}
function sceneFor(view){if(!renderer)return;activeScene=view==='site'||view==='tower'?siteScene:planScene;const r=view==='room'&&!state.photo;roomFullWalls.forEach(o=>o.visible=r);if(roomBackdrop)roomBackdrop.visible=r;floorHighlight.visible=false}
function targetView(){if(!camera)return;const t=byFloor();if(state.view==='site')setCamera(new THREE.Vector3(0,22,0),.16,.37,isMobile()?116:91);if(state.view==='tower'){setCamera(new THREE.Vector3(t.x,BASE+t.floors*FLOOR*.53,t.z),.22,.22,isMobile()?76:60,1150);highlight(state.tower,state.floor)}if(state.view==='plan')setCamera(new THREE.Vector3(0,0,0),.57,.92,isMobile()?30:24,1150);if(state.view==='room'){let x=state.room==='living'?-3.65:5.08;setCamera(new THREE.Vector3(x,1.15,2.2),Math.PI*.91,.16,state.room==='living'?6.2:4.2,1250)}}
function setView(view){state.view=view;state.hover=null;$('tooltip').hidden=true;sceneFor(view);targetView();updateUI();updateRender(true);if(view==='room')setPhoto(state.photo,false)}
function showToast(s){let el=$('toast');el.textContent=s;el.classList.add('visible');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('visible'),2000)}
function selectTower(i,f){state.tower=i;state.floor=clamp(f||23,1,towers[i].floors);setView('tower')}
function selectFloor(f){state.floor=clamp(f,1,byFloor().floors);updateUI();if(renderer)highlight(state.tower,state.floor);updateRender(false)}
function openPlan(){setView('plan')}
function openRoom(r){state.room=r;state.photo=true;photoPan=0;photoZoom=1;setView('room');adjustPhoto()}
function setPhoto(v,refresh=true){state.photo=v;if(state.view!=='room'){photo.hidden=true;return}if(!v&&!renderer){v=true;state.photo=true;showToast('3D model requires WebGL; interactive rendering stays available.')}if(v){photo.style.backgroundImage='url("./assets/'+roomData[state.room].image+'")';photo.hidden=false;photo.style.opacity='1'}else{photo.hidden=true;sceneFor('room');targetView()}if(refresh){updateUI();updateRender(false)}}
function goBack(){if(state.view==='room')setView('plan');else if(state.view==='plan')setView('tower');else setView('site')}
function updateUI(){
 const t=byFloor(),d=data(), view=state.view;copy.classList.toggle('room',view==='room');photo.hidden=view!=='room'||!state.photo;$('inspector').classList.remove('collapsed');document.body.classList.remove('panel-collapsed');$('collapse').setAttribute('aria-expanded','true');$('back').hidden=view==='site';
 let title,intro,hint,eyebrow,step,html,crumbs=[['Waterfront','site']];
 if(view==='site'){eyebrow='THE COLLECTION';title='A life<br> above the tide.';intro='Four sculptural residences, a single waterfront. Explore the architecture, discover your floor and step inside.';hint=state.render?(renderer?'Select a tower or hover a floor · 3D mode available':'Select a tower or hover a floor · Interactive visualisation'):'Drag to orbit · Select a tower or a floor';step='EXPLORE THE COLLECTION';html='<h2>Four residences.</h2><p class="lead">Select an architectural silhouette to discover its floors.</p><div class="tower-list">'+towers.map((a,i)=>'<button class="tower-card" data-tower="'+i+'"><span class="nr">'+a.tag+'</span><div><b>'+a.name+'</b><small>'+a.floors+' floors · Waterfront</small></div><span class="chev">›</span></button>').join('')+'</div><button class="primary" data-tower="1">Explore the residences</button>'}
 else if(view==='tower'){eyebrow='RESIDENCE '+t.tag;title=t.name+'<br> Tower.';intro=t.desc;hint=state.render?'Interactive rendering · Select a floor band':'Hover a floor or tap a number · Select to inspect';step='SELECT YOUR FLOOR';crumbs.push([t.name,'tower']);html='<h2>'+t.name+' Tower</h2><p class="lead">'+t.desc+'</p><div class="floor-row"><label>Selected floor</label><strong>'+String(state.floor).padStart(2,'0')+' / '+t.floors+'</strong></div><div class="floor-grid" role="group" aria-label="Select floor">'+Array.from({length:t.floors},(_,i)=>t.floors-i).map(f=>'<button data-floor="'+f+'" aria-pressed="'+(f===state.floor)+'" aria-label="Floor '+f+'">'+String(f).padStart(2,'0')+'</button>').join('')+'</div><div class="stats"><div class="stat"><strong>'+d.size+' m²</strong><small>Illustrative area</small></div><div class="stat"><strong>3 bed</strong><small>Typical apartment</small></div></div><button class="primary" data-action="plan">Explore floor '+state.floor+'</button>'}
 else if(view==='plan'){eyebrow=t.name.toUpperCase()+' / FLOOR '+state.floor;title='Inside<br> your floor.';intro='An elevated open-plan residence with living spaces opening onto the waterfront.';hint=state.render?'Select a room in the rendered floorplan':'Drag to orbit · Select a room or use the inspector';step='INTERACTIVE FLOORPLAN';crumbs.push([t.name,'tower'],['Floor '+state.floor,'plan']);html='<h2>Floor '+state.floor+'</h2><p class="lead">Illustrative three-bedroom layout at '+t.name+'. Explore the furnished 3D plan.</p><div class="stats"><div class="stat"><strong>'+d.size+' m²</strong><small>Indicative interior</small></div><div class="stat"><strong>'+d.terrace+' m²</strong><small>Terrace concept</small></div><div class="stat"><strong>3</strong><small>Bedrooms</small></div><div class="stat"><strong>3</strong><small>Bathrooms</small></div></div><button class="room-row" data-room="living"><img src="./assets/living.webp" alt=""><div><strong>Living & dining</strong><small>Explore waterfront view</small></div><span>›</span></button><button class="room-row" data-room="bedroom"><img src="./assets/bedroom.webp" alt=""><div><strong>Primary bedroom</strong><small>Explore private retreat</small></div><span>›</span></button><button class="secondary" data-action="tower">Choose another floor</button>'}
 else {let room=roomData[state.room];eyebrow=t.name.toUpperCase()+' / FLOOR '+state.floor;title=state.room==='living'?'Framing<br> the horizon.':'A quieter<br> perspective.';intro=room.subtitle;hint=state.photo?(renderer?'Rendered interior concept · Switch to 3D for orbit controls':'Rendered interior concept · Pan and zoom with controls'):'3D room camera · Drag to turn';step='ROOM EXPLORER';crumbs.push([t.name,'tower'],['Floor '+state.floor,'plan'],[room.name,'room']);html='<h2>'+room.name+'</h2><p class="lead">'+room.subtitle+'. This is a fictional design visualization.</p><div class="stats"><div class="stat"><strong>'+room.area+'</strong><small>Illustrative room area</small></div><div class="stat"><strong>West</strong><small>Water-facing concept</small></div></div><div class="room-controls"><button class="secondary '+(state.photo?'active':'')+'" data-photo="true">Render</button><button class="secondary '+(!state.photo?'active':'')+'" data-photo="false">3D view</button></div><button class="room-row" data-room="'+(state.room==='living'?'bedroom':'living')+'"><img src="./assets/'+(state.room==='living'?'bedroom':'living')+'.webp" alt=""><div><strong>'+roomData[state.room==='living'?'bedroom':'living'].name+'</strong><small>Explore another room</small></div><span>›</span></button><button class="primary" data-action="plan">Return to floorplan</button>'}
 $('scene-label').textContent=eyebrow;$('scene-title').innerHTML=title;$('scene-intro').textContent=intro;$('scene-hint').textContent=hint;$('panel-step').textContent=step;panel.innerHTML=html;panel.scrollTop=0;
 $('breadcrumbs').innerHTML=crumbs.map(([label,target],i)=>'<button data-view="'+target+'" '+(i===crumbs.length-1?'aria-current="page"':'')+'>'+label+'</button>').join('<i> / </i>');
 $('tower-labels').hidden=view!=='site'||state.render;if(view==='room'&&state.photo){photo.style.backgroundImage='url("./assets/'+roomData[state.room].image+'")'}
}
panel.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.tower!==undefined)selectTower(+b.dataset.tower);else if(b.dataset.floor!==undefined)selectFloor(+b.dataset.floor);else if(b.dataset.action==='plan')openPlan();else if(b.dataset.action==='tower')setView('tower');else if(b.dataset.room)openRoom(b.dataset.room);else if(b.dataset.photo!==undefined)setPhoto(b.dataset.photo==='true')});
$('breadcrumbs').addEventListener('click',e=>{let b=e.target.closest('[data-view]');if(b)setView(b.dataset.view)});
$('back').addEventListener('click',goBack);$('home').addEventListener('click',()=>setView('site'));$('reset').addEventListener('click',()=>{if(state.view==='room'&&state.photo){photoPan=0;photoZoom=1;adjustPhoto()}targetView();updateRender(true);showToast('View reset')});$('collapse').addEventListener('click',()=>{let v=$('inspector').classList.toggle('collapsed');document.body.classList.toggle('panel-collapsed',v);$('collapse').textContent=v?'+':'—';$('collapse').setAttribute('aria-expanded',String(!v))});
function rotate(a){if(state.view==='room'&&state.photo){photoZoom=Math.max(photoZoom,1.17);photoPan=clamp(photoPan+a*24,-6,6);adjustPhoto();return}if(state.render&&state.view!=='room'){renderPan(a);return}if(!renderer){showToast('3D controls require WebGL. Use the residence explorer.');return}if(state.view==='room'&&state.photo)setPhoto(false);anim=null;controls.az+=a}
function zoom(k){if(state.view==='room'&&state.photo){photoZoom=clamp(photoZoom/k,1,1.8);if(photoZoom===1)photoPan=0;adjustPhoto();return}if(state.render&&state.view!=='room'){renderZoom(k);return}if(!renderer){showToast('3D controls require WebGL. Use the residence explorer.');return}if(state.view==='room'&&state.photo)setPhoto(false);anim=null;controls.r=clamp(controls.r*k,state.view==='room'?2:state.view==='plan'?12:26,state.view==='site'?145:state.view==='tower'?110:34)}
$('orbit-left').addEventListener('click',()=>rotate(-.20));$('orbit-right').addEventListener('click',()=>rotate(.20));$('zoom-in').addEventListener('click',()=>zoom(.88));$('zoom-out').addEventListener('click',()=>zoom(1.13));
function getHit(ev,arr){let r=sceneCanvas.getBoundingClientRect();pointer.set((ev.clientX-r.left)/r.width*2-1,-(ev.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(pointer,camera);return raycaster.intersectObjects(arr,false)[0]?.object?.userData}
function onMove(ev){if(!renderer)return;if(state.drag){let dx=ev.clientX-state.drag.x,dy=ev.clientY-state.drag.y;if(Math.abs(dx)+Math.abs(dy)>5)state.drag.moved=true;if(state.drag.moved){anim=null;controls.az-=dx*.007;controls.el=clamp(controls.el+dy*.004,state.view==='room'?.03:.08,state.view==='plan'?1.43:1.1);state.drag.x=ev.clientX;state.drag.y=ev.clientY;return}}if(ev.pointerType==='touch'||state.view==='room')return;let tt=$('tooltip');let hit=getHit(ev,state.view==='plan'?roomHits:floorHits);if(hit&&state.view==='plan'&&hit.room){tt.innerHTML='<strong>'+roomData[hit.room].name+'</strong>Click to explore';tt.hidden=false}else if(hit&&hit.tower!==undefined&&['site','tower'].includes(state.view)){highlight(hit.tower,hit.floor);tt.innerHTML='<strong>'+towers[hit.tower].name+' · Floor '+hit.floor+'</strong>Click to explore';tt.hidden=false}else{tt.hidden=true;if(state.view==='tower')highlight(state.tower,state.floor);else if(floorHighlight)floorHighlight.visible=false}if(!tt.hidden){tt.style.left=Math.min(window.innerWidth-240,ev.clientX+15)+'px';tt.style.top=Math.min(window.innerHeight-75,ev.clientY-55)+'px'}}
sceneCanvas.addEventListener('pointerdown',e=>{if(!renderer||state.view==='room'&&state.photo)return;state.drag={x:e.clientX,y:e.clientY,moved:false};sceneCanvas.setPointerCapture?.(e.pointerId);$('tooltip').hidden=true});
sceneCanvas.addEventListener('pointermove',onMove);sceneCanvas.addEventListener('pointerup',e=>{let drag=state.drag;state.drag=null;if(!drag||drag.moved||!renderer)return;if(['site','tower'].includes(state.view)){let h=getHit(e,floorHits);if(h){if(state.view==='site'||h.tower!==state.tower)selectTower(h.tower,h.floor);else {selectFloor(h.floor);openPlan()}}}else if(state.view==='plan'){let h=getHit(e,roomHits);if(h?.room)openRoom(h.room)}});sceneCanvas.addEventListener('pointercancel',()=>state.drag=null);sceneCanvas.addEventListener('pointerleave',()=>{$('tooltip').hidden=true;if(state.view==='tower')highlight(state.tower,state.floor);else if(floorHighlight)floorHighlight.visible=false});
sceneCanvas.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY>0?1.08:.93)},{passive:false});
function resize(){if(!renderer)return;renderer.setSize(window.innerWidth,window.innerHeight,false);camera.aspect=window.innerWidth/window.innerHeight;camera.fov=isMobile()?49:42;camera.updateProjectionMatrix();targetView()}
window.addEventListener('resize',resize);
function tick(now){raf=requestAnimationFrame(tick);if(!renderer)return;if(anim)applyCamera(Math.min(1,(now-anim.start)/Math.max(anim.ms,1)));pose();if(waterMat)waterMat.uniforms.time.value=now*.001;if(!state.render||state.view==='room'&&!state.photo)renderer.render(activeScene,camera);if(state.view==='site'&&frame++%3===0){towers.forEach((t,i)=>{let v=new THREE.Vector3(t.x,BASE+t.floors*FLOOR+3,t.z).project(camera);let label=labels[i];label.style.left=(v.x*.5+.5)*window.innerWidth+'px';label.style.top=(-v.y*.5+.5)*window.innerHeight+'px';label.style.visibility=Math.abs(v.x)>1||Math.abs(v.y)>1?'hidden':'visible'})}}
// Rendered elevation navigator: exact artboard coordinate mapping with floor bands, room hotspots and cinematic pan/zoom.
const svg=$('render-svg'), marker=$('render-markers'), stage=$('render-stage'), sim=$('render-image'), NS='http://www.w3.org/2000/svg';
const imageTowers=[{lx:184,rx:431,top:126,bot:617,skew:-7},{lx:617,rx:784,top:225,bot:565,skew:2},{lx:952,rx:1131,top:225,bot:566,skew:3},{lx:1274,rx:1428,top:272,bot:565,skew:2}];
let photoPan=0,photoZoom=1;let artbox=[0,0,1672,941], artAnim,renderHover=null,renderDown=null;
function node(tag,attrs={}){let e=document.createElementNS(NS,tag);for(let [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e}
function visbox(v){artbox=v;svg.setAttribute('viewBox',v.join(' '))}
function goArt(to,animate){cancelAnimationFrame(artAnim);let from=[...artbox];if(!animate||reduced){visbox(to);return}let start=performance.now();function f(now){let q=clamp((now-start)/850,0,1),a=1-Math.pow(1-q,3);visbox(from.map((v,i)=>lerp(v,to[i],a)));if(q<1)artAnim=requestAnimationFrame(f)}artAnim=requestAnimationFrame(f)}
function renderTarget(){if(state.view==='tower'){let a=imageTowers[state.tower],mid=(a.lx+a.rx)/2,w=770,h=640;return [clamp(mid-w/2,0,1672-w),clamp((a.top+a.bot)/2-h/2,5,941-h),w,h]}return state.view==='plan'?[0,0,1672,1115]:[0,0,1672,941]}
function updateRender(animate){
 let active=state.render&&state.view!=='room';stage.hidden=!active;document.body.classList.toggle('mode-render',state.render||state.view==='room'&&state.photo);document.body.classList.toggle('room-view',state.view==='room');document.body.classList.toggle('plan-view',state.view==='plan');document.body.classList.toggle('tower-view',state.view==='tower');$('mode').textContent=state.render?'3D model':'Photo render';$('mode').title=state.render?'Switch to real 3D model when supported':'Return to interactive concept render';
 if(!active){marker.innerHTML='';return}const plan=state.view==='plan';sim.setAttribute('href',plan?'./assets/floorplan.webp':'./assets/hero.webp');sim.setAttribute('width','1672');sim.setAttribute('height',plan?'1115':'941');sim.setAttribute('preserveAspectRatio','xMidYMid meet');goArt(renderTarget(),animate);drawMarkers();
}
function makeBand(t,f,outline=false){const a=imageTowers[t],levels=towers[t].floors,dy=(a.bot-a.top)/levels,y=a.bot-f*dy;let p=node('polygon',{points:`${a.lx},${y} ${a.rx},${y+a.skew} ${a.rx},${y+a.skew+dy} ${a.lx},${y+dy}`,class:outline?'floor-outline':'floor-band'});marker.append(p)}
function addMarker(x,y,label,click){let g=node('g',{class:'tower-marker',transform:`translate(${x} ${y})`});let rect=node('rect',{x:-62,y:-15,width:124,height:30,rx:3});let text=node('text',{x:0,y:1});text.textContent=label;g.append(rect,text);g.addEventListener('click',e=>{e.stopPropagation();click()});marker.append(g)}
function drawMarkers(){
 marker.innerHTML='';if(!state.render||state.view==='room')return;
 if(state.view==='plan'){
  for(let [id,x,y,label] of [['living',922,572,'LIVING & DINING'],['bedroom',1436,567,'PRIMARY BEDROOM']]){
   let g=node('g',{class:'room-marker',transform:`translate(${x} ${y})`});g.append(node('circle',{cx:0,cy:0,r:16}));g.append(node('circle',{cx:0,cy:0,r:5,fill:'#102234'}));let t=node('text',{x:0,y:48});t.textContent=label;g.append(t);g.addEventListener('click',e=>{e.stopPropagation();openRoom(id)});marker.append(g)
  }return
 }
 if(state.view==='tower')makeBand(state.tower,state.floor);
 if(renderHover)makeBand(renderHover.tower,renderHover.floor,true);
 for(let i=0;i<towers.length;i++){if(state.view==='tower'&&i!==state.tower)continue;let a=imageTowers[i];addMarker((a.lx+a.rx)/2,a.top-27,towers[i].name.toUpperCase(),()=>selectTower(i))}
}
function artPoint(ev){let p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;try{return p.matrixTransform(svg.getScreenCTM().inverse())}catch{return {x:0,y:0}}}
function artHit(ev){let p=artPoint(ev);for(let i=0;i<imageTowers.length;i++){let a=imageTowers[i];if(p.x>=a.lx&&p.x<=a.rx&&p.y>=a.top&&p.y<=a.bot){let f=clamp(Math.floor((a.bot-p.y)/(a.bot-a.top)*towers[i].floors)+1,1,towers[i].floors);return {tower:i,floor:f}}}return null}
svg.addEventListener('pointermove',ev=>{if(!state.render||state.view==='room'||state.view==='plan')return;if(ev.pointerType==='touch')return;let h=artHit(ev),prev=renderHover;renderHover=h;if(h&&(!prev||prev.floor!==h.floor||prev.tower!==h.tower)||!h&&prev)drawMarkers();const tt=$('tooltip');tt.hidden=!h;if(h){tt.innerHTML='<strong>'+towers[h.tower].name+' · Floor '+h.floor+'</strong>Click to explore';tt.style.left=Math.min(innerWidth-195,ev.clientX+12)+'px';tt.style.top=Math.max(75,ev.clientY-55)+'px'}});
svg.addEventListener('pointerleave',()=>{renderHover=null;$('tooltip').hidden=true;drawMarkers()});
svg.addEventListener('click',ev=>{if(!state.render||state.view==='room')return;if(state.view==='plan'){let p=artPoint(ev);if(p.x>650&&p.x<1230&&p.y>355&&p.y<730)openRoom('living');else if(p.x>1280&&p.x<1610&&p.y>350&&p.y<730)openRoom('bedroom');return}let h=artHit(ev);if(h){renderHover=null;if(state.view==='tower'&&state.tower===h.tower){selectFloor(h.floor);openPlan()}else selectTower(h.tower,h.floor)}});
function adjustPhoto(){photo.style.transform='translateX('+photoPan+'%) scale('+photoZoom+')'}
function renderZoom(k){const [x,y,w,h]=artbox;let a=clamp(k,.7,1.4),newW=clamp(w*a,400,1672),newH=clamp(h*a,370,state.view==='plan'?1115:941);goArt([clamp(x+(w-newW)/2,0,1672-newW),clamp(y+(h-newH)/2,0,(state.view==='plan'?1115:941)-newH),newW,newH],true)}
function renderPan(a){let [x,y,w,h]=artbox;goArt([clamp(x+a*w*.6,0,1672-w),y,w,h],true)}
$('mode').addEventListener('click',()=>{if(state.render&&!renderer){showToast('3D graphics are unsupported in this browser; the interactive photo view remains available.');return}state.render=!state.render;if(state.view==='room')setPhoto(state.render,false);updateUI();updateRender(true);if(!state.render){sceneFor(state.view);targetView()}});
function init(){
 updateUI();updateRender(true);try{renderer=new THREE.WebGLRenderer({canvas:sceneCanvas,antialias:true,powerPreference:'high-performance',alpha:false});renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.65));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;camera=new THREE.PerspectiveCamera(42,window.innerWidth/window.innerHeight,.1,600);siteScene=makeSite();planScene=makePlan();buildRoomEnvironment();activeScene=siteScene;camera.fov=isMobile()?49:42;renderer.setSize(window.innerWidth,window.innerHeight,false);labels=towers.map(t=>{let l=document.createElement('span');l.className='tower-label';l.textContent=t.name.toUpperCase();$('tower-labels').append(l);return l});controls={az:.16,el:.37,r:isMobile()?116:91,target:new THREE.Vector3(0,22,0)};pose();renderer.render(activeScene,camera);sceneCanvas.dataset.ready='true';raf=requestAnimationFrame(tick);setTimeout(()=>$('loading').classList.add('hide'),400);updateUI();
 }catch(err){console.error('3D renderer unavailable',err);state.webgl=false;renderer=null;$('fallback').classList.add('show');$('loading').classList.add('hide');updateUI();showToast('Interactive rendering ready. 3D model needs a WebGL-enabled browser.')}
}
init();
