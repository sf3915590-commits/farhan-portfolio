import * as T from './vendor/three.module.js';
import {makeSoftwareRenderer} from './software.js?v=10';
// Mesh assets in the public static build are losslessly compressed for faster mobile loading.
async function loadMesh(path,options){
 const response=await fetch(path+'.gz',options);
 if(!response.ok)return response;
 const bytes=new Uint8Array(await response.arrayBuffer());
 // Some hosting proxies decode gzip before JavaScript receives it; support either.
 if(bytes[0]!==31||bytes[1]!==139)return new Response(bytes,{headers:{'Content-Type':'application/json'}});
 if(typeof DecompressionStream!=='function')throw Error('Mesh decompression unavailable; procedural fallback active.');
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')),{headers:{'Content-Type':'application/json'}});
}
let node=document.querySelector('#palace3d'); const sections=[...document.querySelectorAll('.chapter')];
const V=(x,y,z)=>new T.Vector3(x,y,z), smooth=t=>t*t*(3-2*t), clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const scene=new T.Scene(), camera=new T.PerspectiveCamera(52,1,.12,235);
let renderer,software=false;
try { renderer=new T.WebGLRenderer({canvas:node,antialias:true,alpha:false,powerPreference:'high-performance'}); } catch(e){const fresh=document.createElement('canvas');fresh.id=node.id;fresh.setAttribute('aria-hidden','true');node.replaceWith(fresh);node=fresh;software=true;renderer=makeSoftwareRenderer(node);}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
const amb=new T.HemisphereLight(0xffdfb2,0x946441,2.0), sun=new T.DirectionalLight(0xffe0ae,2.5), fill=new T.DirectionalLight(0xc0d9ff,.55);sun.position.set(-28,35,25);fill.position.set(15,12,-22);scene.add(amb,sun,fill);
function canvasTexture(draw, size=256){const c=document.createElement('canvas');c.width=c.height=size;draw(c.getContext('2d'),size);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
let seed=578;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
const marble=canvasTexture((c,s)=>{c.fillStyle='#e8d2ae';c.fillRect(0,0,s,s);for(let i=0;i<1600;i++){c.fillStyle='rgba(99,72,47,'+(rand()*.065)+')';let x=rand()*s,y=rand()*s;c.fillRect(x,y,rand()*5+1,rand()*3+1)}for(let j=0;j<16;j++){c.beginPath();c.strokeStyle='rgba(128,91,69,.08)';c.lineWidth=rand()*2+.4;let x=rand()*s;c.moveTo(x,0);for(let y=0;y<=s;y+=6)c.lineTo(x+Math.sin(y*.035+j)*9+Math.sin(y*.09)*3,y);c.stroke()}});
const floor=canvasTexture((c,s)=>{c.fillStyle='#e1cfae';c.fillRect(0,0,s,s);c.strokeStyle='#8b6a49';c.lineWidth=2;c.strokeRect(0,0,s,s);c.save();c.translate(s/2,s/2);for(let k=0;k<8;k++){c.rotate(Math.PI/4);c.beginPath();c.moveTo(0,-s*.34);c.quadraticCurveTo(s*.1,-s*.1,0,0);c.quadraticCurveTo(-s*.1,-s*.1,0,-s*.34);c.fillStyle=k%2?'#704650':'#98744e';c.fill();}c.beginPath();c.arc(0,0,s*.06,0,Math.PI*2);c.fillStyle='#ccae78';c.fill();c.restore();for(let q of [[0,0],[s,0],[s,s],[0,s]]){c.beginPath();c.arc(...q,s*.12,0,Math.PI*2);c.fillStyle='#8e7559';c.fill()}});
const floral=canvasTexture((c,s)=>{c.fillStyle='#362822';c.fillRect(0,0,s,s);for(let x=16;x<s;x+=32)for(let y=16;y<s;y+=32){c.strokeStyle='#8c6b3a';c.lineWidth=1;c.strokeRect(x-14,y-14,28,28);for(let i=0;i<4;i++){c.save();c.translate(x,y);c.rotate(i*Math.PI/2);c.beginPath();c.ellipse(0,-7,3,8,0,0,Math.PI*2);c.fillStyle=i%2?'#d3a85c':'#795150';c.fill();c.restore()}c.fillStyle='#d9ae61';c.fillRect(x-2,y-2,4,4)}});
const rug=canvasTexture((c,s)=>{c.fillStyle='#7a2837';c.fillRect(0,0,s,s);for(let i=0;i<5;i++){c.strokeStyle=i%2?'#d1a267':'#361d29';c.lineWidth=2;c.strokeRect(5+i*6,5+i*6,s-10-i*12,s-10-i*12)}for(let x=45;x<s-30;x+=42)for(let y=45;y<s-30;y+=42){c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#be9b62';c.fillRect(-7,-7,14,14);c.fillStyle='#3c5960';c.fillRect(-3,-3,6,6);c.restore()}});
function mat(color,more={}){return new T.MeshStandardMaterial({color,roughness:.72,...more})}
const stone=mat(0xfff2d6,{map:marble}),cream=mat(0xffdfac),trim=mat(0xb8915f),gold=mat(0xd4a75a,{metalness:.46,roughness:.35}),dark=mat(0x352624),wood=mat(0x603623),teal=mat(0x1b6174),wine=mat(0x7b203f),green=mat(0x456446),white=mat(0xffe4bc),wallpaper=mat(0xf5d9a2,{map:floral}),rugMat=mat(0xffbfc5,{map:rug}),flameMat=new T.MeshBasicMaterial({color:0xffd16b});
const grid=floor.clone();grid.repeat.set(1,1);const floorMat=mat(0xffffff,{map:grid,roughness:.5});floorMat.userData.floor=true;
const box=new T.BoxGeometry(1,1,1),cyl=new T.CylinderGeometry(1,1,1,12), sphere=new T.SphereGeometry(1,software?8:18,software?5:12),cone=new T.ConeGeometry(1,1,12),domeGeo=new T.SphereGeometry(1,software?16:24,software?8:14,0,Math.PI*2,0,Math.PI/2);
const groups=new Map(), tmp=new T.Object3D();
function inst(g,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0){let k=g.uuid+m.uuid,a=groups.get(k);if(!a)groups.set(k,a={g,m,ms:[]});tmp.position.set(x,y,z);tmp.scale.set(sx,sy,sz);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();a.ms.push(tmp.matrix.clone())}
const cube=(m,x,y,z,w,h,d,ry=0)=>inst(box,m,x,y,z,w,h,d,0,ry);
const column=(x,z,h=5,r=.24)=>{inst(cyl,stone,x,h/2+.13,z,r,h,r);for(let y of [.17,.35,h+.12,h+.28])cube(trim,x,y,z,r*2.9,.16,r*2.9);inst(cyl,cream,x,h-.09,z,r*1.3,.25,r*1.3)};
function dome(x,y,z,r){inst(domeGeo,cream,x,y,z,r,r*.75,r);inst(cyl,trim,x,y-.12,z,r*1.06,.22,r*1.06);inst(cone,gold,x,y+r*.82,z,.12,r*.35,.12)}
function arc(x,y,z,w,h,m=trim,rotation=0){let pts=[];for(let i=0;i<=24;i++){let a=i*Math.PI/24;let xx=Math.cos(a)*w/2,yy=Math.sin(a)*h;pts.push(V(xx,yy,0))}const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),32,.075,6,false);const a=new T.Mesh(g,m);a.position.set(x,y,z);a.rotation.y=rotation;scene.add(a)}
function arch(x,z,w=4.8,h=5.2,m=stone){const s=h-w*.38;for(let i of [-1,1]){cube(m,x+i*(w/2+.25),s/2,z,.5,s,.85);cube(trim,x+i*(w/2+.25),.22,z,.8,.24,1);cube(trim,x+i*(w/2+.25),s,z,.7,.19,1)}arc(x,s,z,w+.4,w*.38,trim);arc(x,s,z-.43,w+.4,w*.38,cream);arc(x,s,z+.43,w+.4,w*.38,cream)}
function windowFront(x,y,z,w=1.5,h=2.4){cube(dark,x,y,z,w,h,.12);for(let i of [-1,1])cube(trim,x+i*w/2,y,z+.09,.11,h,.16);arc(x,y+h/2,z+.13,w,.45,gold);cube(trim,x,y-h/2-.1,z+.16,w+.35,.16,.35);for(let a=-1;a<=1;a++)cube(gold,x+a*w/3,y,z+.18,.035,h,.035);for(let a=-1;a<=1;a++)cube(gold,x,y+a*h/3,z+.18,w,.035,.035)}
function frontPalace(scale=1,offX=0,offY=0,offZ=0){
 const B=(m,x,y,z,w,h,d)=>cube(m,offX+x*scale,offY+y*scale,offZ+z*scale,w*scale,h*scale,d*scale);
 for(const side of [-1,1]){B(stone,side*14,4.6,0,18,9.2,2.5);B(cream,side*14,9.2,0,18.5,.35,3);B(trim,side*14,6.1,1.4,18,.25,.35);for(let j=0;j<6;j++){let x=side*(6+j*2.7);if(scale===1){windowFront(x,3,1.38,1.4,2.8);windowFront(x,7.25,1.38,1.5,2.0)}else{B(teal,x,3,1.4,1.4,2.8,.12);B(teal,x,7.2,1.4,1.4,1.8,.12)}B(cream,x,9.65,1.2,.55,.8,.55)}
 for(let j of [9.5,20]){B(stone,side*j,10.05,0,2.8,1.9,2.8);dome(offX+side*j*scale,offY+11*scale,offZ,1.65*scale)}}
 B(stone,0,7.7,0,10,4.4,3.0);B(cream,0,10,0,10.6,.35,3.5);dome(offX,offY+10.4*scale,offZ,3.1*scale);
}
// Taj Mahal-inspired exterior: ivory marble, pointed iwan, bulbous dome,
 // four freestanding minarets and corner chhatris. Interior rooms stay intact.
const legacyExterior=new T.Group(),legacyBefore=new Set(scene.children);scene.add(legacyExterior);
const tajMarble=mat(0xf4f0e7,{roughness:.57}),tajWhite=mat(0xfff9f0,{roughness:.48}),tajShadow=mat(0xbbb7a9),tajInlay=mat(0x443a2e),tajGold=mat(0xc3a260,{metalness:.38});
function tajDome(x,y,z,r,h){const profile=[[0,0],[.73,0],[.89,.09],[.99,.27],[.96,.43],[.83,.60],[.60,.75],[.35,.87],[.12,.95],[.025,1.0]].map(([a,b])=>new T.Vector2(a*r,b*h));const g=new T.LatheGeometry(profile,software?36:64);const m=new T.Mesh(g,tajWhite);m.userData.softShading=true;m.position.set(x,y,z);scene.add(m);inst(cyl,tajMarble,x,y-.16,z,r*.81,.31,r*.81);inst(cyl,tajShadow,x,y-.03,z,r*.88,.09,r*.88);inst(cyl,tajGold,x,y+h+.29,z,.045,.58,.045);inst(sphere,tajGold,x,y+h+.48,z,.11,.13,.11);inst(cone,tajGold,x,y+h+.81,z,.08,.43,.08);}
function iwanOutline(x,y,z,w,h,m=tajShadow,thick=.10){const pts=[];const base=h*.47;pts.push(V(x-w/2,y,z),V(x-w/2,y+base,z));for(let i=0;i<=18;i++){const t=i/18;pts.push(V(x-w/2*Math.cos(t*Math.PI/2),y+base+(h-base)*t,z));}for(let i=17;i>=0;i--){const t=i/18;pts.push(V(x+w/2*Math.cos(t*Math.PI/2),y+base+(h-base)*t,z));}pts.push(V(x+w/2,y,z));const path=new T.CatmullRomCurve3(pts,false,'centripetal');scene.add(new T.Mesh(new T.TubeGeometry(path,64,thick,8,false),m));}
function tajNiche(x,y,z,w,h){cube(tajShadow,x,y+h*.47,z,w*.83,h*.88,.06);iwanOutline(x,y,z+.10,w,h,tajWhite,.07);iwanOutline(x,y+.12,z+.15,w*.79,h*.83,tajInlay,.025);for(let j=-1;j<=1;j++)cube(tajMarble,x+j*w*.24,y+h*.39,z+.18,.058,h*.48,.06);cube(tajWhite,x,y-.05,z+.10,w+.24,.12,.28)}
for(const side of [-1,1]){
 const x=side*10.0;cube(tajMarble,x,4.2,-.48,12.8,8.4,3.0);cube(tajWhite,x,8.42,-.44,13.0,.26,3.35);cube(tajShadow,x,8.06,1.19,12.9,.11,.24);
 for(let n=0;n<3;n++){const wx=side*(5.72+n*3.54);tajNiche(wx,.60,1.12,1.8,3.3);tajNiche(wx,4.47,1.12,1.65,2.65);}
 for(let i=0;i<16;i++)cube(tajWhite,side*(4.35+i*.72),8.69,1.08,.25,.40,.23);
 for(let z of [-1.45,.15]){const cx=side*10.45;inst(cyl,tajMarble,cx,8.67,z,1.45,.36,1.45);for(let k=0;k<8;k++){let t=k*Math.PI/4;inst(cyl,tajWhite,cx+Math.cos(t)*1.12,9.75,z+Math.sin(t)*1.12,.13,2,.13)}inst(cyl,tajWhite,cx,10.79,z,1.5,.25,1.5);tajDome(cx,10.92,z,1.52,1.8);}
 for(let z of [6.0,-11.3]){
  const mx=side*21.3;inst(cyl,tajMarble,mx,.33,z,.93,.62,.93);
  inst(cyl,tajWhite,mx,2.27,z,.58,3.55,.58);inst(cyl,tajShadow,mx,4.03,z,.72,.17,.72);inst(cyl,tajWhite,mx,5.75,z,.50,3.25,.50);
  inst(cyl,tajWhite,mx,7.41,z,.78,.19,.78);inst(cyl,tajShadow,mx,7.63,z,.71,.22,.71);inst(cyl,tajMarble,mx,9.11,z,.43,2.78,.43);
  inst(cyl,tajWhite,mx,10.64,z,.81,.22,.81);for(let k=0;k<8;k++){const a=k*Math.PI/4;inst(cyl,tajWhite,mx+Math.cos(a)*.58,11.30,z+Math.sin(a)*.58,.075,1.25,.075);}inst(cyl,tajWhite,mx,11.99,z,.81,.18,.81);tajDome(mx,12.08,z,.82,1.02);
 }
}
// Central iwan stays genuinely open; side piers and upper marble block frame the old hinged gate.
for(const side of [-1,1]){cube(tajMarble,side*3.38,4.4,.0,1.56,8.8,3.18);cube(tajWhite,side*4.125,4.47,1.70,.23,8.9,.26);cube(tajInlay,side*3.12,3.82,1.72,.065,7.1,.055);}
cube(tajMarble,0,7.47,-.05,8.3,2.65,3.35);cube(tajWhite,0,8.86,-.03,8.85,.26,3.59);
iwanOutline(0,.22,1.72,5.44,6.58,tajShadow,.16);iwanOutline(0,.19,1.91,5.76,6.99,tajWhite,.09);
for(let x of [-1.75,-.9,0,.9,1.75]){cube(tajShadow,x,7.75,1.75,.10,.55,.03);}
inst(cyl,tajMarble,0,9.24,-1.8,3.55,.78,3.55);inst(cyl,tajWhite,0,9.76,-1.8,3.72,.22,3.72);tajDome(0,9.88,-1.8,4.27,5.18);
for(const o of [...scene.children])if(!legacyBefore.has(o)&&o!==legacyExterior){scene.remove(o);legacyExterior.add(o);}
const legacyMaterials=new Set([tajMarble,tajWhite,tajShadow,tajInlay,tajGold]);
const weddingLights=new T.Group();scene.add(weddingLights);
const warmBulb=new T.MeshBasicMaterial({color:0xffd78b,toneMapped:false});
const warmGlow=mat(0xedd294,{emissive:0xffba42,emissiveIntensity:.85,roughness:.36});
function bulb(x,y,z,r=.08){const o=new T.Mesh(sphere,warmBulb);o.position.set(x,y,z);o.scale.setScalar(r);o.userData.exteriorReflection=true;weddingLights.add(o);}
function lamp(x,z){const base=new T.Mesh(cyl,warmGlow);base.position.set(x,.08,z);base.scale.set(.15,.10,.15);weddingLights.add(base);bulb(x,.19,z,.12);}
for(const side of [-1,1]){for(let i=0;i<10;i++){let x=side*(3.1+i*.67);lamp(x,2.55);if(i%2===0)bulb(x,5.52,.30,.075);}
 for(let i=0;i<20;i++){const theta=i*2*Math.PI/20;for(const y of [3.65,6.34,8.86]){bulb(side*22.15+Math.cos(theta)*.74,y,4.18+Math.sin(theta)*.74,.065);}}
 for(let i=0;i<15;i++)bulb(side*3.04,.53+i*.315,.48,.058);
}
for(let i=0;i<26;i++){const x=-2.75+i*5.50/25,y=5.15-.31*Math.sin(i*Math.PI/25);bulb(x,y,.67,.07);}
if(!software){
 const accent=new T.DirectionalLight(0xffb65c,1.70);accent.position.set(4,7,15);weddingLights.add(accent);
 for(const x of [-10.4,-3.6,3.6,10.4]){const o=new T.SpotLight(0xffb34b,55,20,Math.PI/5,.65,1.4);o.position.set(x,.22,3.2);o.target.position.set(x*.82,5,-.7);weddingLights.add(o,o.target);}
 const domeLight=new T.PointLight(0xffd078,24,19,1.6);domeLight.position.set(0,7.9,3.6);weddingLights.add(domeLight);
}

// Floating palace platform, water and entry causeway.
for(let j=0;j<15;j++)cube(stone,0,-.34,1-j*9.6,47,.65,9.62);cube(trim,0,-.15,4.1,15,.42,9.0);
for(let s of [-1,1]){cube(stone,s*7.4,.56,4.2,.32,1.1,8.8);for(let z=1;z<9;z+=1.4)column(s*7.4,z,1.0,.14)}
const waterHeight=-.65;
const waterUniforms={uTime:{value:0},uLight:{value:0.65},uReflection:{value:null},uReflectionMatrix:{value:new T.Matrix4()},uReflectOn:{value:0}};
const water=new T.Mesh(new T.PlaneGeometry(390,390,1,1),new T.ShaderMaterial({
 uniforms:waterUniforms,
 vertexShader:'varying vec3 vP;varying vec4 vRef;uniform mat4 uReflectionMatrix;void main(){vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vRef=uReflectionMatrix*p;gl_Position=projectionMatrix*viewMatrix*p;}',
 fragmentShader:`varying vec3 vP;varying vec4 vRef;uniform float uTime;uniform float uLight;uniform sampler2D uReflection;uniform float uReflectOn;
 void main(){float x=vP.x,z=vP.z;float wave=sin(x*.85+z*2.75+uTime*1.05)*sin(z*3.8-x*.31+uTime*.74);float ripple=sin(x*.51+z*1.61-uTime*.7);float streak=pow(max(0.,sin(z*5.+sin(x*.6)*2.+uTime*.55)),14.);float gleam=exp(-abs(x)*.04)*streak;
 vec3 base=mix(vec3(.027,.06,.13),vec3(.14,.28,.36),uLight);
 vec2 uv=vRef.xy/max(vRef.w,.0001);uv+=vec2(wave*.0045,ripple*.004+wave*.003);vec3 reflected=texture2D(uReflection,clamp(uv,.01,.99)).rgb;
 vec3 view=normalize(cameraPosition-vP);float fresnel=pow(1.-abs(view.y),2.5);float valid=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.)*step(.001,vRef.w);
 vec3 colour=mix(base,reflected*.88,valid*uReflectOn*(.25+.68*fresnel));colour+=wave*.012+gleam*vec3(.20,.13,.06)*uLight;
 gl_FragColor=vec4(colour,1.);}`
}));water.rotation.x=-Math.PI/2;water.position.y=waterHeight;scene.add(water);
// Actual half-resolution mirrored scene in WebGL, never invoked on CPU fallback.
let reflectionTarget=null,reflectionFrame=0;const reflectionCamera=new T.PerspectiveCamera();
const reflectMatrix=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
function updateWaterReflection(){
 if(software)return;
 const should=pos<2.2||pos>9.75;if(!should){waterUniforms.uReflectOn.value=0;return;}
 const w=Math.min(720,Math.max(256,Math.round(node.clientWidth*(camera.aspect<.8?.48:.54)))),h=Math.min(512,Math.max(192,Math.round(node.clientHeight*.48)));
 if(!reflectionTarget){reflectionTarget=new T.WebGLRenderTarget(w,h,{depthBuffer:true,stencilBuffer:false});reflectionTarget.texture.colorSpace=T.SRGBColorSpace;waterUniforms.uReflection.value=reflectionTarget.texture;}
 else if(reflectionTarget.width!==w||reflectionTarget.height!==h)reflectionTarget.setSize(w,h);
 const dir=new T.Vector3();camera.getWorldDirection(dir);const target=camera.position.clone().add(dir);
 reflectionCamera.copy(camera,false);reflectionCamera.position.y=2*waterHeight-camera.position.y;target.y=2*waterHeight-target.y;
 reflectionCamera.up.copy(camera.up);reflectionCamera.up.y=-reflectionCamera.up.y;reflectionCamera.lookAt(target);reflectionCamera.updateMatrixWorld(true);
 if(++reflectionFrame%(camera.aspect<.8?3:2)!==0&&waterUniforms.uReflectOn.value===1)return;
 waterUniforms.uReflectionMatrix.value.copy(reflectMatrix).multiply(reflectionCamera.projectionMatrix).multiply(reflectionCamera.matrixWorldInverse);
 const old=renderer.getRenderTarget(),oldPlanes=renderer.clippingPlanes;water.visible=false;
 try{renderer.clippingPlanes=[new T.Plane(new T.Vector3(0,1,0),-waterHeight)];renderer.setRenderTarget(reflectionTarget);renderer.clear();renderer.render(scene,reflectionCamera);waterUniforms.uReflectOn.value=1;}
 finally{water.visible=true;renderer.clippingPlanes=oldPlanes;renderer.setRenderTarget(old);}
}
const skyUniforms={uLight:{value:.6}};
const sky=new T.Mesh(new T.SphereGeometry(210,32,18),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:skyUniforms,vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 vD;uniform float uLight;void main(){float h=max(0.,normalize(vD).y);vec3 night=mix(vec3(.14,.19,.29),vec3(.025,.045,.13),pow(h,.45));vec3 day=mix(vec3(.98,.71,.49),vec3(.35,.59,.76),pow(h,.45));gl_FragColor=vec4(mix(night,day,uLight),1.);}' }));scene.add(sky);
// The camera sits just behind the bow of a wooden boat. It physically travels
// across the same water toward the palace; the boat docks before the gate.
const boat=new T.Group();scene.add(boat);
const boatWood=mat(0x6e3925),boatTrim=mat(0xbc8048),boatDeck=mat(0x8b5635),boatInside=mat(0x39231f);
const outline=[[-.95,1.7],[-1.05,.3],[-.89,-1.2],[-.46,-2.32],[0,-3.05],[.46,-2.32],[.89,-1.2],[1.05,.3],[.95,1.7]];
let vertices=[],indices=[];
for(let i=0;i<outline.length;i++){let [x,z]=outline[i];vertices.push(x,.35,z,x*.67,-.18,z*.83);}for(let i=0;i<outline.length;i++){let j=(i+1)%outline.length,a=i*2,b=j*2;indices.push(a,b,b+1,a,b+1,a+1)}
const hullGeo=new T.BufferGeometry();hullGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));hullGeo.setIndex(indices);hullGeo.computeVertexNormals();
const hullMat=boatWood.clone();hullMat.side=T.DoubleSide;boat.add(new T.Mesh(hullGeo,hullMat));
function boatPolygon(points,y,material){const g=new T.BufferGeometry(),v=[];for(let i=1;i<points.length-1;i++){for(let q of [points[0],points[i],points[i+1]])v.push(q[0],y,q[1])}g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();const mm=material.clone();mm.side=T.DoubleSide;const o=new T.Mesh(g,mm);boat.add(o)}
boatPolygon(outline.map(([x,z])=>[x*.92,z*.94]),.24,boatDeck);
for(let i=0;i<outline.length;i++){const a=outline[i],b=outline[(i+1)%outline.length];let curve=new T.LineCurve3(V(a[0],.39,a[1]),V(b[0],.39,b[1]));let rail=new T.Mesh(new T.TubeGeometry(curve,1,.045,6,false),boatTrim);boat.add(rail);}
for(let z=-1.65;z<1.4;z+=.32){let ww=1.75*Math.min(1,(z+2.75)/1.65);const plank=new T.Mesh(new T.BoxGeometry(ww,.025,.285),boatWood);plank.position.set(0,.26,z);boat.add(plank)}
const prow=new T.Mesh(new T.SphereGeometry(.11,10,6),gold);prow.position.set(0,.54,-2.98);boat.add(prow);
const wakeGroup=new T.Group();scene.add(wakeGroup);const foamMat=new T.MeshBasicMaterial({color:0xd0e5dc,transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
for(let i=0;i<2;i++){const sh=new T.Shape();sh.moveTo(0,0);sh.lineTo((i===0?-1:1)*1.7,4.7);sh.lineTo((i===0?-1:1)*1.9,4.7);sh.lineTo((i===0?-1:1)*.16,0);const w=new T.Mesh(new T.ShapeGeometry(sh),foamMat);w.rotation.x=-Math.PI/2;w.position.y=-.61;wakeGroup.add(w)}
// Background shore and skyline, so the horizon moves naturally with the boat.
const hill=mat(0x677c78);for(let i=0;i<14;i++){const x=(i-7)*22;for(let z of [-209,89])inst(sphere,hill,x,-2.2,z,21,4+rand()*5,12);}
// Opening doors, hinged in the actual entrance.
const gate=[];
for(let side of [-1,1]){const p=new T.Group();p.position.set(side*2.65,0,.35);let panel=new T.Mesh(new T.BoxGeometry(2.61,5.0,.15),wood);panel.position.set(-side*1.305,2.5,0);p.add(panel);for(let a=0;a<4;a++)for(let b=0;b<7;b++){let stud=new T.Mesh(sphere,gold);stud.scale.set(.065,.065,.055);stud.position.set(-side*(.22+a*.68),.37+b*.70,.11);p.add(stud)};const border=new T.Mesh(new T.BoxGeometry(.10,4.95,.2),gold);border.position.set(-side*2.5,2.5,.02);p.add(border);scene.add(p);gate.push([p,side])}
// Original marigold toran in the entrance: small clustered blooms with green leaf pendants.
const marigold=new T.Group();scene.add(marigold);
const flowerColors=[mat(0xe5a01b),mat(0xffc340),mat(0xd97516)],leafMat=mat(0x4d673a);
for(let i=0;i<37;i++){const x=-2.58+i*5.16/36,y=4.76-.42*Math.sin(Math.PI*i/36);const bloom=new T.Mesh(sphere,flowerColors[i%3]);bloom.position.set(x,y,.61);bloom.scale.set(.10,.12,.10);marigold.add(bloom);if(i%3===0){const leaf=new T.Mesh(sphere,leafMat);leaf.position.set(x,y-.15,.64);leaf.scale.set(.047,.13,.035);leaf.rotation.z=(i%2?.3:-.3);marigold.add(leaf);}}
const gatePetals=new T.Group();scene.add(gatePetals);const falling=[];
for(let i=0;i<40;i++){const petal=new T.Mesh(sphere,flowerColors[i%3]);petal.scale.set(.045,.075,.018);gatePetals.add(petal);falling.push(petal);}gatePetals.visible=false;
let toranStarted=-1;
// Palace suites share walls, the same continuous marble walkway and open archways.
const roomZ=[-10,-29,-48,-67,-86,-105,-124,-143];
function room(z,wall=stone,roof=true){for(let i=-5;i<=5;i++)for(let j=-4;j<=4;j++)cube(floorMat,i*2.2,.02,z+j*2.08,2.21,.15,2.09);for(let s of [-1,1]){for(let j=-4;j<=4;j++)cube(wall,s*12,3.5,z+j*2.08,.55,7,2.09);cube(trim,s*11.65,5.7,z,.25,.22,19);cube(trim,s*11.65,.28,z,.24,.32,19);for(let dz of (z===-67&&s===1?[]:[-7,-2,3,8])){if(z===-29){inst(cyl,dark,s*10.7,3,z+dz,.29,5.7,.29);for(let y of [.17,.36,5.72,5.95])cube(gold,s*10.70,y,z+dz,.66,.18,.66);}else{column(s*10.7,z+dz,5.9,.28);cube(cream,s*10.72,5.95,z+dz,.75,.28,.75)}}}
if(z===-67){for(let i=0;i<6;i++){const boundary=-57.15-3.7*i;column(10.72,boundary,5.75,.14);}}
if(roof){for(let j=-4;j<=4;j++)cube(stone,0,7.05,z+j*2.08,24,.4,2.09);cube(trim,0,6.75,z,22,.12,18);for(let s of [-1,1])cube(cream,s*10.1,6.48,z,.6,.24,19)}
if(z!==-143){const wallZ=z-9.5,curtainEdge=z===-48||z===-67;for(let s of [-1,1]){if(curtainEdge&&s===1){cube(wall,11.85,3.0,wallZ,.28,6,.7);cube(trim,11.85,5.9,wallZ,.30,.25,.85);}else{cube(wall,s*8.2,3.0,wallZ,7.4,6,0.7);cube(trim,s*8.2,5.9,wallZ,7.5,.25,.85)}}cube(wall,0,6.25,wallZ,24,1.3,.75);arch(0,wallZ,7.1,5.8);for(let s of [-1,1])if(!(curtainEdge&&s===1))column(s*4.0,wallZ,5.8,.25);}
if(roof)for(let dz of [-4,4]){inst(cyl,gold,0,6.55,z+dz,.06,.8,.06);inst(sphere,gold,0,5.92,z+dz,.45,.18,.45);for(let a=0;a<6;a++){let th=a*Math.PI/3;inst(sphere,white,Math.cos(th)*.42,6.0,z+dz+Math.sin(th)*.42,.085,.12,.085)}}}
roomZ.forEach((z,i)=>{room(z,i===1?wallpaper:stone,i!==0&&i!==3&&i!==7);for(let j=-8;j<=8;j+=2){cube(trim,0,.112,z+j,22,.013,.025);cube(trim,j,.112,z,.025,.013,18)}for(let side of [-1,1])cube(trim,side*4,.12,z,.10,.015,18);});
// The courtyard fountain is the first reveal directly through the opening gate.
const fountainStone=mat(0xe4cba4,{roughness:.45}), pool=mat(0x83a7a5,{metalness:.2,roughness:.24});
inst(cyl,fountainStone,0,.26,-10,2.33,.48,2.33);inst(cyl,pool,0,.52,-10,2.12,.045,2.12);inst(cyl,fountainStone,0,.86,-10,.36,.69,.36);
for(let j=0;j<2;j++){let y=1.21+j*.56,r=1.12-j*.46;inst(cyl,fountainStone,0,y,-10,r,.19,r);inst(cyl,pool,0,y+.11,-10,r*.82,.045,r*.82);inst(cyl,fountainStone,0,y+.25,-10,.16,.36,.16)}
const fountainWater=new T.Group();scene.add(fountainWater);const dropMat=new T.MeshBasicMaterial({color:0xd8f4f5,transparent:true,opacity:.65});
const droplets=[];for(let i=0;i<26;i++){const m=new T.Mesh(new T.SphereGeometry(.037,5,4),dropMat);fountainWater.add(m);droplets.push(m)}
// Red fabric marks the arched mehndi entrance after the fountain.
for(let side of [-1,1])for(let k=0;k<8;k++)cube(wine,side*(3.15+k*.18),2.72,-19.04,.20,4.68,.20);
// Furnishings in the mehndi chamber.
function seat(x,z,color=wine){cube(trim,x,.25,z,4.3,.4,1.8);cube(color,x,.52,z,4.2,.28,1.65);cube(color,x,.9,z-0.72,4.2,.55,.25);for(let f of [-1,1])inst(sphere,gold,x+f*1.7,.77,z,.28,.26,.45)}
function planter(x,z){inst(cyl,trim,x,.37,z,.36,.7,.36);for(let j=0;j<8;j++){let a=j*2.4;inst(sphere,green,x+Math.cos(a)*.27,1.08+j*.065,z+Math.sin(a)*.27,.21,.55,.13,0,a,Math.sin(a)*.45)}}
cube(rugMat,6.75,.105,-10,7,.025,10);for(let side of [-1,1]){for(let j=0;j<13;j++){const x=side*(8.8+j*.11);cube(wine,x,3.48,-17.0,.14,4.5,.13);}for(let j=0;j<6;j++){inst(sphere,gold,side*(8.8+j*.25),5.68,-16.86,.13,.13,.13)}}seat(-6.1,-13);seat(6,-6,teal);for(let s of [-1,1]){planter(s*9,-5);planter(s*9,-15)}
// Portrait gallery, framed against intricate wallpaper.
const loader=new T.TextureLoader();function art(file,x,y,z,w,h,angle=0,crop){const texture=loader.load('assets/'+file+'.webp',()=>{dirty=true});texture.colorSpace=T.SRGBColorSpace;if(crop){texture.offset.set(crop[0],crop[1]);texture.repeat.set(crop[2],crop[3])}const a=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,side:T.DoubleSide}));a.position.set(x,y,z);a.rotation.y=angle;scene.add(a)}
// Deep arched niches, patterned carved panels and marble jambs in every connected suite.
function framedWall(file,x,z,w=7,h=4,y=3,crop){const side=Math.sign(x),angle=side>0?-Math.PI/2:Math.PI/2;
cube(gold,x,y,z,.15,h+.26,w+.28);cube(dark,x-side*.09,y,z,.11,h+.07,w+.10);art(file,x-side*.17,y,z,w,h,angle,crop);
for(let k of [-1,1]){cube(trim,x-side*.20,y,z+k*(w/2+.20),.20,h+.7,.17);cube(cream,x-side*.20,y-h/2-.30,z+k*(w/2+.20),.34,.16,.36)}arc(x-side*.22,y+h/2,z,w,.45,gold,Math.PI/2);
}
for(let z of roomZ.filter(z=>z!==-29)){for(let side of [-1,1])for(let dz of [-6,0,6]){let x=side*11.58;cube(trim,x,3.0,z+dz,.13,4.65,5.25);cube(stone,x-side*.10,3.0,z+dz,.12,4.37,4.96);for(let i=-2;i<=2;i++){cube(gold,x-side*.18,1.12,z+dz+i*.77,.04,.28,.11);cube(gold,x-side*.18,4.89,z+dz+i*.77,.04,.28,.11)}arc(x-side*.19,4.45,z+dz,4.7,.72,trim,Math.PI/2);}}

framedWall('court',-11.28,-10,7.2,4.0,3.0,[.05,.05,.9,.88]);
framedWall('date',11.28,-48,8.4,4.7,3.0,[.06,.05,.88,.9]);
framedWall('court',-11.28,-67,8.3,4.65,3.0,[.05,.0,.9,1]);
framedWall('miniature',-11.28,-86,7.8,4.4,3.0,[.05,.05,.9,.9]);
framedWall('feast',11.28,-105,8.2,4.5,3.0,[.06,.02,.88,.94]);
framedWall('terrace',11.28,-124,8,4.5,3.0,[.06,.05,.88,.9]);
// Original fictional couple portraits inside real moulded arches.
const galleryMap=loader.load('assets/gallery-pattern.webp',()=>{dirty=true});galleryMap.colorSpace=T.SRGBColorSpace;galleryMap.wrapS=galleryMap.wrapT=T.RepeatWrapping;
const galleryTapestry=mat(0xc9a287,{map:galleryMap,roughness:.96});
for(let side of [-1,1]){
  for(let z=-21.1;z>-38;z-=2.1){
    const patch=new T.Mesh(new T.PlaneGeometry(2.12,5.1),galleryTapestry);patch.position.set(side*11.42,3.0,z);patch.rotation.y=-side*Math.PI/2;scene.add(patch);
  }
  for(let j=0;j<3;j++){let z=-24-j*4.9,x=side*11.03;
    cube(dark,x,2.78,z,.16,3.6,3.55);cube(gold,x-side*.09,2.78,z,.17,3.37,3.28);
    art('story-'+(j+1),x-side*.20,2.75,z,3.02,3.02,-side*Math.PI/2);
    for(let dir of [-1,1]){cube(gold,x-side*.25,2.98,z+dir*1.67,.17,3.63,.18);cube(trim,x-side*.23,1.0,z+dir*1.67,.23,.20,.30);}
    arc(x-side*.23,4.25,z,3.30,.72,gold,-side*Math.PI/2);
    arc(x-side*.24,4.26,z,3.62,.86,trim,-side*Math.PI/2);
    cube(gold,x-side*.23,1.06,z,.20,.18,3.55);
  }
  // dado panelling and ornamental golden wainscoting
  for(let z=-20;z>-38;z-=1.7){cube(dark,side*10.98,.55,z,.20,1.08,1.61);cube(trim,side*10.85,.54,z,.08,.75,1.26);}
  cube(gold,side*10.85,1.15,-29,.21,.08,18);
}
// Ribbed vault following the visitor along the story gallery.
for(let z=-22;z>-37;z-=2.4){arc(0,5.48,z,19.7,1.22,gold);arc(0,5.41,z,19.3,1.13,trim);}
for(let x=-9;x<=9;x+=1.5){let y=5.48+1.14*Math.sqrt(Math.max(0,1-(x/9.85)**2));cube(trim,x,y,-29,.08,.08,15.2);}

cube(rugMat,0,.11,-29,5.5,.025,16);

const flames=[];
// First-person henna ritual, entirely built in world geometry.
const hennaRoot=new T.Group(),hennaCenter=V(6.15,1.10,-13.35);hennaRoot.position.copy(hennaCenter);hennaRoot.scale.setScalar(.58);scene.add(hennaRoot);hennaRoot.visible=false;
const silk=mat(0x91264a,{roughness:.72,map:rug}),silkDark=mat(0x60213a,{roughness:.90}),hennaGold=mat(0xb89453,{metalness:.55,roughness:.32});
const mhX=6.15,mhZ=-13.35;
cube(wood,mhX,.47,mhZ,2.65,.16,2.10);for(let i of [-1,1])for(let j of [-1,1]){inst(cyl,wood,mhX+i*1.11,.22,mhZ+j*.85,.12,.43,.12)}
cube(hennaGold,mhX,.56,mhZ,2.72,.08,2.19);const pillow=new T.Mesh(new T.BoxGeometry(2.42,.41,1.91,4,3,4),silk);pillow.position.set(mhX,.79,mhZ);pillow.userData.renderBehind=true;scene.add(pillow);
for(let side of [-1,1]){for(let z=-12.45;z>=-14.25;z-=.19){inst(sphere,hennaGold,mhX+side*1.22,.95,z,.025,.031,.025);}for(let x=mhX-1.15;x<=mhX+1.16;x+=.19){inst(sphere,hennaGold,x,.95,mhZ+side*.96,.025,.031,.025)}}
cube(rugMat,mhX,.17,mhZ,4.95,.02,4.3);
for(let k=0;k<39;k++){let x=3.70+k*.126;let z=-16.7;let shade=k%3===0?silkDark:wine;cube(shade,x,2.95,z+.08*Math.sin(k*2),.13,5.45,.19);}
cube(gold,6.15,5.59,-16.60,5.5,.15,.25);for(let i=0;i<14;i++){let x=3.88+i*.35;inst(sphere,gold,x,5.20,-16.45,.11,.11,.11);inst(sphere,wine,x,5.02,-16.45,.085,.10,.085);}
for(let side of [-1,1]){const x=mhX+side*2.35;column(x,-15.4,4.95,.20);planter(x,-12.1);inst(cyl,gold,x,.17,-14.5,.27,.29,.27);inst(sphere,white,x,.42,-14.5,.10,.17,.10);}
const ritualLight=new T.PointLight(0xffd395,.9,6);ritualLight.position.set(mhX-.7,3.5,mhZ+1);scene.add(ritualLight);
let hennaGeo=null,hennaTips=[],hennaReady=false,hennaProgress=0,hennaLast=0,hennaRequest='',hennaClose=0,coneCurrent=null;
const applique=new T.Group(),coneBody=new T.Mesh(new T.ConeGeometry(.058,.36,12),mat(0x386642,{metalness:.17,roughness:.47,side:T.DoubleSide}));
coneBody.position.y=-.18;applique.add(coneBody);const nozzle=new T.Mesh(new T.CylinderGeometry(.006,.009,.045,8),mat(0xc0a26b));nozzle.position.y=.015;applique.add(nozzle);hennaRoot.add(applique);applique.visible=false;
const gestureDir=V(-.42,-.84,.23).normalize();applique.quaternion.setFromUnitVectors(V(0,1,0),gestureDir);
loadMesh('assets/mehndi-hands-v9.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Hand mesh '+r.status);return r.json()}).then(async data=>{
 if(!Array.isArray(data.parts)||!Array.isArray(data.hennaPaths)||!data.parts.every(part=>part.textureRelief&&part.map&&Array.isArray(part.uv)&&part.uv.length===part.p.length/3*2))throw Error('Hand mesh data invalid');
 node.dataset.hennaVersion='v9';node.dataset.hennaTexture='loading';const maps=new Map();for(const key of new Set(data.parts.map(p=>p.map))){const t=await loader.loadAsync('assets/'+key+'?v=9');t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;maps.set(key,t);}node.dataset.hennaTexture='loaded';
 const hands=blenderMeshes(data.parts,maps);hands.traverse(o=>{if(o.isMesh){o.userData.softShading=true;o.userData.ritualLayer=1;}});hennaRoot.add(hands);
 let vertices=[];const tips=[];
 // A narrow 3D ribbon follows the actual Blender-raycast skin coordinates.
 for(const [si,path] of data.hennaPaths.entries())for(let j=1;j<path.length;j++){
   let a=path[j-1],b=path[j],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz);if(l<.00001)continue;
   let w=.0040;const nx=-dz/l*w,nz=dx/l*w;
   let A=[a[0]+nx,a[1]+.001,a[2]+nz],B=[a[0]-nx,a[1]+.001,a[2]-nz],C=[b[0]+nx,b[1]+.001,b[2]+nz],D=[b[0]-nx,b[1]+.001,b[2]-nz];
   vertices.push(...A,...B,...C,...B,...D,...C);tips.push({p:b,stroke:si});
 }
 hennaGeo=new T.BufferGeometry();hennaGeo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));hennaGeo.computeVertexNormals();hennaGeo.computeBoundingSphere();hennaGeo.setDrawRange(0,0);hennaTips=tips;
 const marks=new T.Mesh(hennaGeo,new T.MeshBasicMaterial({color:0x64351f,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));marks.userData.ritualLayer=2;hennaRoot.add(marks);applique.traverse(o=>{if(o.isMesh)o.userData.ritualLayer=3;});hennaReady=true;node.dataset.hennaMesh='loaded';dirty=true;
}).catch(e=>{node.dataset.hennaMesh='failed';node.dataset.hennaTexture='failed';const label=document.querySelector('#hennaStatus');if(label)label.textContent='Hand model could not load; reload this chapter.';console.warn(e.message);});
// Real stairs ascend to a raised marble terrace, then descend toward events.
for(let j=0;j<7;j++){let h=(j+1)*.17;cube(stone,0,h/2,-40.45-j*.57,8,h,.58);cube(trim,0,h+.014,-40.18-j*.57,8,.03,.07);}
cube(stone,0,.595,-48.1,11.0,1.19,7.6);
for(let j=0;j<7;j++){let h=(7-j)*.17;cube(stone,0,h/2,-52.2-j*.46,8,h,.48);cube(trim,0,h+.014,-52+j*-.46,8,.03,.06);}
for(let side of [-1,1])for(let k=0;k<8;k++){let z=-40.4-k*.5;inst(cyl,trim,side*4.0,.80+k*.16,z,.075,.70,.075);}
for(let j=0;j<5;j++){let x=-4+j*2,z=-49.5;cube(wood,x,1.55,z,1.5,.75,1.5);inst(cyl,gold,x,2.09,z,.43,.17,.43);const f=new T.Mesh(sphere,flameMat);f.position.set(x,2.39,z);f.scale.set(.098,.27,.098);f.visible=false;scene.add(f);flames.push(f);const light=new T.PointLight(0xff9e4b,0,2.5);light.position.set(x,2.46,z);scene.add(light);f.userData.light=light;}

// Curtains housed in five bays, inside an open colonnaded celebration courtyard.
const curtains=[],worldEventPanels=[], curtainColors=[0xe9b247,0xca367a,0xe08b36,0xa93039,0x3763a1];
for(let j=0;j<5;j++){let z=-59-j*3.7;const x=10.15;const material=mat(curtainColors[j],{roughness:.96,side:T.DoubleSide});cube(stone,10.85,3,z,.35,5.9,3.55);arc(x,4.75,z,3.0,.55,trim,Math.PI/2);cube(gold,x,4.68,z,.15,.17,3.4);let pair=[];for(let s of [-1,1]){const grp=new T.Group();grp.position.set(x,2.64,z+s*.79);for(let p=0;p<7;p++){const strip=new T.Mesh(box,material);strip.position.set(.10*Math.sin(p*1.7),0,(p-3)*.225);strip.scale.set(.14,4.05,.24);grp.add(strip)}scene.add(grp);pair.push([grp,s,z]);}curtains.push(pair)}
// A real texture-mapped rectangular announcement mounted on the back of
// each archway, covered until the actual curtain slides apart. No duplicate HTML cards.
const worldEvents=[
 ['HALDI','19 FEB · 11 AM','Sunshine, turmeric and laughter.','#d5a13b'],
 ['SANGEET','19 FEB · 8 PM','A night of song and dance.','#ac3770'],
 ['BAARAT','20 FEB · 4 PM','The wedding procession arrives at the gate.','#c36d36'],
 ['PHERAS','20 FEB · 5:30 PM','Seven sacred vows. Two hearts, one promise.','#983c42'],
 ['RECEPTION','20 FEB · 8 PM','Celebrate together over dinner.','#28507e']
];
function eventTexture(ev,back){const c=document.createElement('canvas');c.width=512;c.height=660;const x=c.getContext('2d');let g=x.createLinearGradient(0,0,0,660);g.addColorStop(0,'#fff7df');g.addColorStop(1,'#e5cda4');x.fillStyle=g;x.fillRect(0,0,512,660);x.strokeStyle='#a07538';x.lineWidth=3;x.strokeRect(13,13,486,634);x.strokeRect(24,24,464,612);
 x.fillStyle=ev[3];x.beginPath();x.ellipse(256,124,54,54,0,0,Math.PI*2);x.fill();x.fillStyle='#fff9df';x.font='36px Georgia';x.textAlign='center';x.textBaseline='middle';x.fillText('✦',256,125);
 x.fillStyle='#39291c';x.font='46px Georgia';x.fillText(ev[0],256,228);x.fillStyle=ev[3];x.font='bold 27px Arial';x.fillText(ev[1],256,291);
 x.strokeStyle='#ad864c';x.beginPath();x.moveTo(88,334);x.lineTo(424,334);x.stroke();
 const words=(back?ev[2]:'A celebration to remember.').split(' ');let line='',yy=398;x.font='30px Georgia';x.fillStyle='#4c3b25';for(const word of words){if(x.measureText(line+' '+word).width>408){x.fillText(line.trim(),256,yy);yy+=42;line=word;}else line+=' '+word;}if(line)x.fillText(line.trim(),256,yy);
 x.font='bold 18px Arial';x.fillStyle='#806231';x.fillText(back?'TAP AGAIN TO TURN OVER':'TAP TO READ MORE',256,580);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
for(let i=0;i<worldEvents.length;i++){const z=-59-i*3.7,front=eventTexture(worldEvents[i],false),back=eventTexture(worldEvents[i],true);const p=new T.Mesh(new T.PlaneGeometry(2.52,3.25),new T.MeshBasicMaterial({map:front,side:T.DoubleSide,toneMapped:false}));p.position.set(10.60,2.66,z);p.rotation.y=-Math.PI/2;p.visible=false;scene.add(p);worldEventPanels.push({p,front,back,open:0});}
for(let z=-60;z>-77;z-=4)planter(-8.8,z);for(let j=0;j<6;j++)planter(11.30,-57.15-j*3.7);
// Miniature palace rising from its turquoise model basin.
inst(cyl,stone,6,.52,-86,4.1,1.0,4.1);inst(cyl,teal,6,1.04,-86,3.8,.08,3.8);
const venueModel=new T.Group();venueModel.position.set(6,1.10,-86);scene.add(venueModel);
const tinyBase=new T.Mesh(new T.BoxGeometry(4.7,.20,3.5),stone);tinyBase.position.y=.10;venueModel.add(tinyBase);
for(let x of [-1.55,0,1.55]){const tiny=new T.Mesh(new T.BoxGeometry(1.3,1.15,2.7),cream);tiny.position.set(x,.78,0);venueModel.add(tiny);const cap=new T.Mesh(domeGeo,cream);cap.position.set(x,1.36,0);cap.scale.set(.65,.60,.65);venueModel.add(cap);}
function blenderMeshes(parts,preloaded=new Map()){
 const holder=new T.Group();
 for(const part of parts){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(part.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(part.n,3));if(Array.isArray(part.uv)&&part.uv.length===part.p.length/3*2)g.setAttribute('uv',new T.Float32BufferAttribute(part.uv,2));g.computeBoundingSphere();const m=part.textureRelief?new T.MeshBasicMaterial({color:0xffffff,toneMapped:false,side:T.DoubleSide}):mat(part.color,{roughness:part.roughness,metalness:part.metalness,side:T.DoubleSide});if(part.map&&g.attributes.uv){m.map=preloaded.get(part.map)||loader.load('assets/'+part.map,()=>{dirty=true});m.map.colorSpace=T.SRGBColorSpace;m.map.anisotropy=4;}const mesh=new T.Mesh(g,m);if(part.map&&g.attributes.uv&&part.textureRelief)mesh.userData.textureRelief=true;if(Array.isArray(part.fc))mesh.userData.faceColors=part.fc;holder.add(mesh);}
 return holder;
}
// Genuine CC0 architectural geometry (Rail Island); detailed dome, inlay,
 // niches and four freestanding minarets. The portal was cut for our existing
 // interior. Render only outside, so the mosque mesh cannot cover inner rooms.
let actualTaj=null,detailedVenue=false;
loadMesh('assets/taj-exterior.json',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Taj model '+r.status);return r.json();}).then(data=>{
 if(!Array.isArray(data.parts)||!data.parts.length||!data.parts.every(p=>Array.isArray(p.p)&&p.p.length%9===0&&p.n?.length===p.p.length&&p.p.every(Number.isFinite)))throw Error('Bad exterior geometry');
 const holder=blenderMeshes(data.parts);holder.scale.set(1.71,1.02,1.0);holder.position.set(0,.04,0);
 holder.traverse(o=>{if(o.isMesh){o.userData.softShading=true;o.userData.exteriorReflection=true;o.material.roughness=Math.max(.58,o.material.roughness);}});
 actualTaj=holder;scene.add(actualTaj);legacyExterior.visible=false;const replica=holder.clone(true);replica.scale.setScalar(.15);replica.position.set(0,.24,1.31);replica.traverse(o=>{if(o.isMesh)o.userData.exteriorReflection=false;});venueModel.clear();venueModel.add(replica);detailedVenue=true;node.dataset.taj='cc0-detailed';dirty=true;
}).catch(e=>{node.dataset.taj='legacy-fallback';console.warn('Detailed exterior unavailable',e.message)});
loadMesh('assets/palace-meshes.json',{cache:'force-cache'}).then(r=>{if(!r.ok)throw Error('Mesh load '+r.status);return r.json()}).then(data=>{
 if(!Array.isArray(data.gate)||!Array.isArray(data.venue))throw Error('Invalid palace meshes');
 const newGate=gate.map(([pivot,side])=>{const holder=blenderMeshes(data.gate);holder.position.x=-side*1.305;holder.scale.x=-side;return [pivot,holder]});
 const loadedVenue=new T.Group();
 const add=(g,m,x,y,z,sx=1,sy=1,sz=1)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);loadedVenue.add(o);return o};
 const whiteM=tajWhite,baseM=tajMarble,baseGeo=new T.BoxGeometry(1,1,1);
 add(baseGeo,baseM,0,.09,0,4.7,.18,3.5);add(baseGeo,baseM,0,.69,0,2.85,1.0,1.9);add(baseGeo,whiteM,0,1.29,0,1.78,.30,1.48);
 const prof=[[.01,0],[.76,0],[1,.32],[.86,.63],[.50,.84],[.02,1]].map(([r,h])=>new T.Vector2(r,h));const bulb=new T.LatheGeometry(prof,24);
 add(bulb,whiteM,0,1.43,0,.79,.97,.79);add(cyl,tajGold,0,2.47,0,.016,.18,.016);
 for(const x of [-1.65,1.65])for(const z of [-1.18,1.18]){add(cyl,whiteM,x,.78,z,.09,1.44,.09);for(const y of [.5,1.08,1.48])add(cyl,baseM,x,y,z,.15,.055,.15);add(cyl,whiteM,x,1.57,z,.11,.16,.11);add(bulb,whiteM,x,1.66,z,.14,.18,.14);}
 for(const x of [-.94,.94]){add(bulb,whiteM,x,1.22,-.35,.33,.40,.33);add(bulb,whiteM,x,1.22,.35,.33,.40,.33);}
 for(const x of [-1.06,-.60,0,.60,1.06]){add(baseGeo,tajShadow,x,.65,.965,x===0?.27:.13,.54,.025);add(baseGeo,whiteM,x,.91,.985,.28,.05,.035);}

 for(const [pivot,holder] of newGate){const basic=new T.Group();for(const child of [...pivot.children]){pivot.remove(child);basic.add(child);}pivot.add(basic,holder);pivot.userData.detail=holder;pivot.userData.basic=basic;}
 if(!detailedVenue){venueModel.clear();venueModel.add(loadedVenue);}node.dataset.blender='loaded';dirty=true;
}).catch(e=>{node.dataset.blender='fallback';console.warn('Blender assets unavailable:',e.message);});

for(let s of [-1,1])planter(s*9,-85);
// Feast room: actual long carved dining tables with cloth, legs and platters.
const feastTables=new T.Group();scene.add(feastTables);
const tableSilk=mat(0x652731,{roughness:.9}),tableGold=mat(0x9d7748,{metalness:.25,roughness:.4});
function tableItem(g,m,x,y,z,sx,sy,sz,layer=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.userData.ritualLayer=layer;feastTables.add(o);return o;}
for(let s of [-1,1]){
 tableItem(box,wood,s*6,.85,-105,4.5,.18,12.5,1);
 tableItem(box,tableSilk,s*6,1.0,-105,3.95,.025,11.85,2);
 tableItem(box,tableGold,s*6,.66,-105,4.55,.12,12.55,1);
 for(let x of [s*6-1.9,s*6+1.9])for(let z of [-110.7,-99.3])tableItem(cyl,wood,x,.43,z,.12,.78,.12,1);
 for(let z=-100;z>-111;z-=2){
  if(s===1&&z===-104)continue;
  tableItem(cyl,trim,s*6,1.045,z,.66,.065,.66,3);tableItem(cyl,gold,s*6,1.105,z,.57,.05,.57,3);
  for(let a=0;a<5;a++){let t=a*Math.PI*2/5;tableItem(cyl,a%2?gold:cream,s*6+Math.cos(t)*.35,1.16,z+Math.sin(t)*.35,.13,.09,.13,3);}
  tableItem(sphere,wine,s*6,1.22,z,.18,.05,.18,3);cube(wine,s*8.7,.55,z,.9,.28,.8);
 }
}
art('feast',-11.35,3,-105,5.7,3.1,Math.PI/2);
// Selected dish is served on the actual dining table, not a floating photo.
const serving=new T.Group();serving.position.set(6.05,1.035,-104);scene.add(serving);const placeMat=mat(0x7d3c38,{roughness:.85,map:rug});const setting=new T.Mesh(new T.PlaneGeometry(2.15,2.15),placeMat);setting.rotation.x=-Math.PI/2;setting.position.set(6.05,1.018,-104);setting.userData.ritualLayer=3;scene.add(setting);const dishModels=new Map();const dishKeys={'Dal baati':'dalBaati','Royal thali':'royalThali','Kesar sweets':'kesarSweets'};let dishReady=false,served='',foodFocus=0;
const silver=mat(0xd7cfb9,{metalness:.72,roughness:.24}),tray=new T.Mesh(new T.CylinderGeometry(.82,.82,.055,40),silver);tray.position.y=.035;tray.userData.ritualLayer=4;serving.add(tray);
const domeLid=new T.Mesh(new T.SphereGeometry(.78,24,12,0,Math.PI*2,0,Math.PI/2),silver);domeLid.scale.y=.58;domeLid.position.y=.065;domeLid.userData.ritualLayer=5;serving.add(domeLid);const lidHandle=new T.Mesh(sphere,gold);lidHandle.scale.set(.12,.055,.12);lidHandle.position.set(0,.54,0);lidHandle.userData.ritualLayer=6;serving.add(lidHandle);
loadMesh('assets/feast-v9.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('Dish mesh '+r.status);return r.json()}).then(data=>{
 for(const k of Object.values(dishKeys)){if(!Array.isArray(data[k])||!data[k].length)throw Error('Missing dish '+k);const o=blenderMeshes(data[k]);o.visible=false;o.traverse(m=>{if(m.isMesh){m.userData.softShading=true;m.userData.ritualLayer=4;}});serving.add(o);dishModels.set(k,o);}dishReady=true;node.dataset.feastMesh='loaded';dirty=true;
}).catch(e=>{node.dataset.feastMesh='failed';console.warn(e.message)});
function updateServing(){const selected=document.getElementById('feast').dataset.selectedDish||'',target=dishKeys[selected]||'';const near=pos>7.57&&pos<8.77,goal=near&&dishReady&&target?1:0;serving.visible=near;setting.visible=near;feastTables.visible=near;
 foodFocus=reduce.matches?goal:T.MathUtils.lerp(foodFocus,goal,.10);if(Math.abs(goal-foodFocus)>.005)dirty=true;
 if(target!==served){served=target;for(const [k,o] of dishModels)o.visible=k===target&&!!target;dirty=true;}
 const show=!!served&&dishReady;tray.visible=!show;domeLid.position.y=.065+foodFocus*.78;domeLid.position.x=foodFocus*.95;lidHandle.position.y=.54+foodFocus*.78;lidHandle.position.x=foodFocus*.95;
 domeLid.visible=lidHandle.visible=!show||foodFocus<.68;
 node.dataset.selectedDish=show?served:'none';
 return foodFocus;}

// Final terrace is genuinely behind the same palace; open railing facing the lake.
for(let x=-11.5;x<=11.6;x+=.6)inst(cyl,stone,x,.55,-153,.12,1.2,.12);
cube(trim,0,1.19,-153,24,.15,.30);for(let s of [-1,1]){column(s*9.5,-150,5.8,.34);column(s*9.5,-139,5.8,.34);planter(s*8,-146)}
// Illuminated lake pavilion seen from the final terrace.
const nightGold=mat(0xffc66d,{emissive:0xd68d34,emissiveIntensity:.75,roughness:.38});const nightStone=mat(0xd1b49b,{emissive:0x7c5026,emissiveIntensity:.30,roughness:.7});
for(let side of [-1,1]){cube(nightStone,side*10,3.4,-183,13,6.8,4);cube(nightGold,side*10,6.85,-181.0,13.3,.19,.25);for(let j=0;j<5;j++){let x=side*(4.4+j*2.55);cube(dark,x,3.55,-180.84,1.15,2.75,.13);cube(nightGold,x,3.58,-180.69,.72,2.18,.13);arc(x,4.63,-180.59,.87,.34,gold);}}
cube(nightStone,0,5.0,-183,7,10,4.5);dome(0,10.0,-183,2.8);
for(let s of [-1,1]){dome(s*13.0,7,-183,1.7);dome(s*5,7,-183,1.4);}
for(let j=0;j<10;j++){let x=-15+j*3.3;cube(nightGold,x,1.08,-179.6,.2,1.2,.2);}
cube(nightStone,0,.08,-184,37,.65,9);

// Batch repeated architecture into instanced draw calls.
for(const {g,m,ms} of groups.values()){const o=new T.InstancedMesh(g,m,ms.length);ms.forEach((v,i)=>o.setMatrixAt(i,v));o.instanceMatrix.needsUpdate=true;(legacyMaterials.has(m)?legacyExterior:scene).add(o)}
// A single continuous camera route, in world coordinates. No image chapter crossfades.
const route=[
 // time, camera xyz, target xyz, sunrise
 [0,-1.4,1.45,81,0,3.1,0,.17],
 [.36,-1.65,1.4,63,-1.0,3.2,0,.35],
 [.72,-1.20,1.42,45,-.6,3.5,0,.64],
 [1,-.55,1.44,29,0,4.0,0,.86],
 [1.42,-.20,1.46,18,0,3.25,0,.95],
 [1.72,0,1.53,12.2,0,2.85,0,.95],
 [2,0,2.12,7.4,0,2.7,-9,.92],
 [2.14,0,2.2,3.8,0,2.4,-10,.92],
 [2.38,0,2.25,-2.7,0,1.8,-10,.92],
 [2.60,1.0,2.45,-5.2,0,1.4,-10,.92],
 [2.82,3.6,2.5,-6.2,6.0,2.1,-13.35,.89],
 [3,5.0,2.52,-9.2,6.15,1.15,-13.35,.88],
 [3.12,6.12,2.32,-11.55,6.15,1.13,-13.32,.87],
 [3.28,6.15,2.15,-12.20,6.15,1.15,-13.48,.83],
 [3.43,6.15,2.16,-12.21,6.15,1.15,-13.48,.83],
 [3.60,3.4,2.55,-16.7,1,2.8,-29,.82],
 [3.76,2.4,2.6,-21.8,10.8,3.1,-24,.70],
 [4,4.0,2.65,-24.5,10.8,2.85,-24,.56],
 [4.33,4.0,2.65,-29.2,10.8,2.85,-28.9,.56],
 [4.6,3.7,2.60,-33.8,10.8,2.9,-33.8,.59],
 [4.78,0,2.6,-38.5,0,3.1,-47,.70],
 [5,0,3.56,-45,0,2.4,-49.5,.72],
 [5.44,0,3.05,-54,0,2.6,-66,.82],
 [5.75,0,2.75,-54.5,10.15,2.7,-59,.92],
 [6,0,2.75,-59.05,10.2,2.75,-59.0,.95],
 [6.18,0,2.7,-60.6,10.2,2.7,-62.7,.95],
 [6.34,0,2.7,-64.4,10.2,2.7,-66.4,.95],
 [6.51,0,2.7,-68.2,10.2,2.7,-70.1,.95],
 [6.69,0,2.7,-71.9,10.2,2.7,-73.8,.95],
 [6.85,0,2.8,-76.4,0,2.6,-84,.94],
 [7,-1.6,4.0,-82.0,6,1.25,-86,.93],
 [7.45,1.4,2.9,-92,0,2.6,-102,.9],
 [8,0,2.7,-103,6,1.2,-108,.86],
 [8.42,1.5,2.6,-109,0,2.7,-123,.84],
 [9,0,2.5,-124,1,2.5,-134,.82],
 [9.55,0,2.55,-135,0,2.3,-168,.78],
 [10,0,3.15,-150,0,5.3,-183,.20]
];
// Dedicated portrait camera choreography. Phone sights look straight at the
// specific object, rather than cropping the wide desktop shot.
const portraitShots=new Map([
 [0,[-1.2,1.5,88,0,4.1,0]],[.36,[-1.25,1.4,70,-.7,3.8,0]],[.72,[-.9,1.45,49,-.4,4.0,0]],[1,[-.4,1.6,36,0,4.3,0]],
 [1.42,[-.1,1.6,23,0,3.65,0]],[1.72,[0,1.8,15,0,3.1,0]],[2,[0,2.12,9.6,0,2.75,0]],[2.14,[0,2.25,4.8,0,2.5,-10]],
 [2.38,[0,2.6,-2.2,0,1.8,-10]],[2.60,[1.2,2.6,-5.2,0,1.65,-10]],
 [3,[5.0,2.75,-9.0,6.15,1.22,-13.35]],[3.12,[6.12,2.65,-11.55,6.15,1.13,-13.32]],[3.28,[6.15,2.46,-12.14,6.15,1.13,-13.48]],[3.43,[6.15,2.46,-12.14,6.15,1.13,-13.48]],
 [4,[2.5,2.8,-24.1,10.8,2.85,-24]],[4.33,[2.5,2.8,-28.9,10.8,2.85,-28.9]],[4.6,[2.5,2.8,-33.8,10.8,2.85,-33.8]],
 [5,[0,3.6,-41.0,0,2.35,-49.5]],[5.44,[0,3.0,-54,0,2.6,-63]],[5.75,[0,2.8,-54.5,10.15,2.75,-59]],
 [6,[5.3,2.78,-59,10.28,2.72,-59]],[6.18,[5.3,2.78,-62.7,10.28,2.72,-62.7]],[6.34,[5.3,2.78,-66.4,10.28,2.72,-66.4]],[6.51,[5.3,2.78,-70.1,10.28,2.72,-70.1]],[6.69,[5.3,2.78,-73.8,10.28,2.72,-73.8]],[6.85,[.4,3.0,-76.2,0,2.6,-84]],
 [7,[-1.7,4.8,-81.2,6,1.5,-86]],[7.45,[1.4,3.0,-91.8,0,2.6,-102]],[8,[0,2.95,-102.3,6,1.14,-104]],[9.55,[0,3.0,-134.2,0,2.2,-168]],[10,[0,3.6,-149,0,5.4,-183]]
 ]);
const portraitRoute=route.map(key=>{const override=portraitShots.get(key[0]);return override?[key[0],...override,key[7]]:key.slice();});
const isPortrait=()=>camera.aspect<.83&&node.clientWidth<700;
// Continuous time-parametrized Catmull/Hermite interpolation through hand-set waypoints.
function sampleRoute(t){
 const path=isPortrait()?portraitRoute:route;let i=0;while(i<path.length-2&&t>path[i+1][0])i++;
 const a=path[i],b=path[i+1],p=path[Math.max(0,i-1)],n=path[Math.min(path.length-1,i+2)],span=b[0]-a[0],u=clamp((t-a[0])/span);
 const h00=2*u*u*u-3*u*u+1,h10=u*u*u-2*u*u+u,h01=-2*u*u*u+3*u*u,h11=u*u*u-u*u;
 return a.slice(1).map((v,j)=>{j++;let ma=(b[j]-p[j])/Math.max(.001,b[0]-p[0]),mb=(n[j]-a[j])/Math.max(.001,n[0]-a[0]);let val=h00*v+h10*span*ma+h01*b[j]+h11*span*mb;return j===7?clamp(val):val;});
}
let pos=0, desired=0,dirty=true, last=-1, tops=[], frame=0,sceneReady=false;const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const chapterMap={arrival:0,approach:1,entrance:2,courtyard:2.46,mehndi:3,story:4,date:5,ceremony:6,venue:7,feast:8,blessings:9.55,forever:10};const chapterTimes=sections.map(e=>chapterMap[e.id]);
function scrollProgress(){tops=sections.map(e=>e.getBoundingClientRect().top+scrollY);let i=0;while(i<tops.length-1&&scrollY>=tops[i+1])i++;let u=clamp((scrollY-tops[i])/Math.max(1,(tops[i+1]??tops[i]+innerHeight)-tops[i]));const chapter=sections[i].id;const hold=chapter==='ceremony'?.03:['venue','feast','blessings'].includes(chapter)?.66:(i>=3?.16:0);const phase=clamp((u-hold)/(1-hold));desired=T.MathUtils.lerp(chapterTimes[i],chapterTimes[Math.min(i+1,chapterTimes.length-1)],phase);dirty=true;}
let lastWidth=0,lastHeight=0,lastRenderer=null;
function size(){const w=node.clientWidth,h=node.clientHeight;camera.aspect=w/Math.max(1,h);const portrait=isPortrait();document.documentElement.dataset.cameraMode=portrait?'portrait':'wide';camera.fov=portrait?72:53;camera.updateProjectionMatrix();
 if(w!==lastWidth||h!==lastHeight||lastRenderer!==renderer){renderer.setPixelRatio(software?(portrait?.78:1):Math.min(devicePixelRatio,portrait?1.12:1.5));renderer.setSize(w,h,false);lastWidth=w;lastHeight=h;lastRenderer=renderer;}scrollProgress();}
document.addEventListener('click',()=>{dirty=true});window.addEventListener('resize',size,{passive:true});window.addEventListener('scroll',scrollProgress,{passive:true});size();
const lamps=[...document.querySelectorAll('.diya')];const curtainCards=()=>[...document.querySelectorAll('.curtain-card')];
// Screen-space projection of actual world AABBs into accessible invisible
// interaction regions. Scroll/touch travel remains native; no overlay grid.
const worldBoxes={
 boat:[[0,.05,1.5],[1.1,.75,3.2]],facade:[[0,4,1],[5,3.6,.05]],gate:[[0,2.65,.72],[2.70,2.60,.04]],
 arch:[[0,3.05,-19],[3.45,2.65,.07]],hands:[[6.15,1.18,-13.35],[.66,.13,.95]],venue:[[6,1.91,-86],[2.5,1.1,1.85]]
};
const proj=new T.Vector3(),viewP=new T.Vector3();let projectionKey='';
function boxRect(center,half,min=45){
 const rect=node.getBoundingClientRect(),viewWidth=Math.min(innerWidth,document.documentElement.clientWidth);let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,points=0;
 for(const a of [-1,1])for(const b of [-1,1])for(const c of [-1,1]){
  proj.set(center[0]+a*half[0],center[1]+b*half[1],center[2]+c*half[2]);viewP.copy(proj).applyMatrix4(camera.matrixWorldInverse);if(viewP.z>=-.15)continue;proj.project(camera);
  if(!Number.isFinite(proj.x)||!Number.isFinite(proj.y))continue;let x=rect.left+(proj.x+1)*rect.width/2,y=rect.top+(1-proj.y)*rect.height/2;minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);points++;
 }
 if(!points||maxX<8||minX>viewWidth-8||maxY<65||minY>innerHeight-60)return null;
 let x=Math.max(4,minX),right=Math.min(viewWidth-4,maxX),y=Math.max(56,minY),bottom=Math.min(innerHeight-61,maxY);
 if(right<=x||bottom<=y)return null;
 let w=right-x,h=bottom-y;if(w<min){x=Math.max(4,Math.min(viewWidth-min-4,x-(min-w)/2));w=min;}if(h<min){y=Math.max(56,Math.min(innerHeight-min-61,y-(min-h)/2));h=min;}
 return {x:Math.round(x),y:Math.round(y),w:Math.round(w),h:Math.round(h)};
}
function projectWorldActions(){
 camera.updateMatrixWorld(true);
 const chapter=sections.find(s=>s.classList.contains('in-view'))?.id||'arrival';let out=[],directLamps=false;
 const add=(id,label,box,min)=>{let r=boxRect(...box,min);if(r)out.push({id,label,...r});};
 if(chapter==='arrival'&&pos<.82){if(isFinite(boat.position.z))add('boat','Board the boat',[[boat.position.x,boat.position.y+.25,boat.position.z],[1.0,.4,2.0]],64);}
 if(chapter==='approach'&&pos<1.92)add('facade','Tap the palace to dock',worldBoxes.facade,65);
 if(chapter==='entrance'&&pos>1.68&&pos<2.36)add('gate','Open the palace door',worldBoxes.gate,64);
 if(chapter==='courtyard'&&pos>2.32&&pos<2.85)add('arch','Enter the next archway',worldBoxes.arch,55);
 if(chapter==='mehndi'&&pos>2.75&&pos<3.55)add('hands','Explore and trace bridal henna',worldBoxes.hands,72);
 if(chapter==='story'&&pos>3.65&&pos<4.75)for(let i=0;i<3;i++)add('portrait'+i,'View portrait '+(i+1),[[10.62,2.82,-24-i*4.9],[.06,1.65,2.4]],44);
 if(chapter==='date'&&pos>4.68&&pos<5.40){
  for(let i=0;i<5;i++)add('lamp'+i,'Light lamp '+(i+1),[[-4+i*2,2.17,-49.5],[.47,.35,.50]],40);
  directLamps=out.length===5&&out.every((a,i)=>out.slice(i+1).every(b=>Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<8||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<8));
 }
 if(chapter==='ceremony'&&pos>5.55&&pos<6.82)for(let i=0;i<5;i++)add('curtain'+i,curtainCards()[i]?.classList.contains('revealed')?'Read more about '+worldEvents[i][0]:'Open '+worldEvents[i][0]+' curtain',[[10.15,2.65,-59-i*3.7],[.07,1.92,1.5]],44);
 if(chapter==='venue'&&pos>6.73&&pos<7.36)add('venue','Drag to rotate the miniature palace',worldBoxes.venue,72);
 const key=JSON.stringify([chapter,directLamps,out]);if(key!==projectionKey){projectionKey=key;window.dispatchEvent(new CustomEvent('royal:projection',{detail:{chapter,directLamps,targets:out}}));}
}
let frameCount=0,curtainFocus=0,curtainTarget=0,curtainCameraZ=NaN;
function render(now){frame=requestAnimationFrame(render);let moving=Math.abs(pos-desired)>.001||Math.abs(hennaClose-(document.querySelector('#showMehndi')?.getAttribute('aria-pressed')==='true'&&pos>2.73&&pos<3.74?1:0))>.01;if(reduce.matches)pos=desired;else pos+=(desired-pos)*(1-Math.exp(-Math.max(16,now-(last<0?now-16:last))/170));
if(software&&now-last<(moving?45:110))return;if(!dirty&&!moving&&now-last<(software?500:100))return;last=now;dirty=false;
let r=sampleRoute(pos),index=Math.round(pos);const selectedCurtain=document.querySelector('#ceremony')?.dataset.selectedCurtain;const curtainGoal=selectedCurtain!==undefined&&pos>5.63&&pos<6.9?1:0;if(curtainGoal)curtainTarget=Number(selectedCurtain);curtainFocus=reduce.matches?curtainGoal:T.MathUtils.lerp(curtainFocus,curtainGoal,.13);if(Math.abs(curtainFocus-curtainGoal)>.005)dirty=true;if(curtainFocus>.001){const z=-59-curtainTarget*3.7;if(!Number.isFinite(curtainCameraZ))curtainCameraZ=r[2];curtainCameraZ=reduce.matches?z:T.MathUtils.lerp(curtainCameraZ,z,.18);if(Math.abs(curtainCameraZ-z)>.025)dirty=true;const view=[isPortrait()?5.3:3.0,2.78,curtainCameraZ,10.28,2.73,curtainCameraZ];for(let i=0;i<6;i++)r[i]=T.MathUtils.lerp(r[i],view[i],curtainFocus);}else curtainCameraZ=NaN;const closeFood=updateServing();if(closeFood>.001){const view=isPortrait()?[3.25,3.50,-102.95,6.05,1.1,-104]:[3.6,2.8,-102.65,6.05,1.1,-104];for(let i=0;i<6;i++)r[i]=T.MathUtils.lerp(r[i],view[i],closeFood);}if(!isPortrait()&&camera.aspect<.8&&pos>4.8&&pos<5.3){const weight=smooth(clamp((pos-4.8)/.2))*smooth(clamp((5.3-pos)/.23));r[2]+=3.4*weight;r[1]+=.2*weight;}
const storySelection=document.querySelector('#story')?.dataset.selectedPhoto;if(index===4&&storySelection!==undefined){const k=Number(storySelection);const goal=-24-k*4.9;if(!Number.isFinite(node.storyZ))node.storyZ=r[2];node.storyZ=reduce.matches?goal:T.MathUtils.lerp(node.storyZ,goal,.16);r[0]=isPortrait()?2.5:4.3;r[1]=isPortrait()?2.86:2.7;r[2]=node.storyZ;r[3]=10.7;r[4]=2.75;r[5]=node.storyZ;}else node.storyZ=NaN;const ritual=document.querySelector('#mehndi'),m=document.querySelector('#showMehndi')?.getAttribute('aria-pressed')==='true',nearRitual=pos>2.73&&pos<3.74;
let closeGoal=m&&nearRitual?1:0;hennaClose=reduce.matches?closeGoal:T.MathUtils.lerp(hennaClose,closeGoal,.13);
if(nearRitual&&hennaClose>.001){let view=isPortrait()?[6.15,2.55,-12.05,6.15,1.10,-13.47]:[6.15,2.18,-12.10,6.15,1.13,-13.47];for(let j=0;j<6;j++)r[j]=T.MathUtils.lerp(r[j],view[j],hennaClose);}
const closeView=nearRitual&&(hennaClose>.72||(pos>3.13&&pos<3.49));
hennaRoot.visible=nearRitual&&hennaReady;if(hennaReady&&closeView){let key=ritual.dataset.hennaReplay||'0';if(key!==hennaRequest){hennaProgress=0;hennaRequest=key;coneCurrent=null;}let elapsed=hennaLast?Math.min(260,now-hennaLast):0;const manual=ritual.dataset.traceMode==='manual';hennaProgress=manual?clamp(Number(ritual.dataset.traceProgress||0)/100):reduce.matches?1:Math.min(1,hennaProgress+elapsed/9500);hennaLast=now;const seg=Math.min(hennaTips.length,Math.floor(hennaTips.length*hennaProgress));hennaGeo.setDrawRange(0,seg*6);if(seg>0&&seg<hennaTips.length){const point=V(...hennaTips[seg-1].p);if(!coneCurrent)coneCurrent=point.clone();else coneCurrent.lerp(point,.50);applique.position.copy(coneCurrent);applique.position.y+=.018;applique.visible=true;}else applique.visible=false;node.dataset.hennaProgress=String(Math.round(hennaProgress*100));const label=document.querySelector('#hennaStatus');if(label)label.textContent=hennaProgress>=1?'The henna is complete.':(manual?'Trace to draw · ':'Henna being drawn · ')+Math.round(hennaProgress*100)+'%';if(hennaProgress<1)dirty=true;}
else{hennaLast=0;applique.visible=false;}

const venueState=Number(document.querySelector('#venueRotate')?.dataset.rotation||0);const targetAngle=venueState*Math.PI/2;if(!Number.isFinite(venueModel.userData.angle))venueModel.userData.angle=0;if(reduce.matches)venueModel.userData.angle=targetAngle;else venueModel.userData.angle+=(targetAngle-venueModel.userData.angle)*.11;venueModel.rotation.y=venueModel.userData.angle;node.dataset.venueRotation=venueModel.rotation.y.toFixed(2);
// Boat bob and steering are tied to lake travel; after docking, disembark
// and walk the marble threshold without dragging the boat inside.
const isAfloat=pos<1.74,bob=reduce.matches?0:Math.sin(now*.0027)*.045;
boat.position.set(isAfloat?r[0]:0,-.35+(isAfloat?bob:0),isAfloat?r[2]-1.15:11.0);
boat.rotation.z=isAfloat?Math.sin(now*.0018)*.013:0;
boat.rotation.y=isAfloat?-.02*Math.sin(pos*2.8):0;
wakeGroup.position.copy(boat.position);wakeGroup.position.y=0;wakeGroup.position.z+=1.45;wakeGroup.visible=isAfloat;
boat.visible=pos<2.18;
camera.position.set(r[0],r[1]+(isAfloat?bob:0),r[2]);if(actualTaj)actualTaj.visible=r[2]>-.35;else legacyExterior.visible=r[2]>-.35;weddingLights.visible=r[2]>-.35;camera.lookAt(...r.slice(3,6));
camera.rotation.z+=(isAfloat&&!reduce.matches?Math.sin(now*.0018)*.012:0);
sky.position.copy(camera.position);
droplets.forEach((d,i)=>{let u=((now*.00055+i/26)%1),a=i*2.39996,rad=u*.75;d.position.set(Math.cos(a)*rad,1.8+u*1.2-u*u*1.6,-10+Math.sin(a)*rad)});
node.dataset.boat=isAfloat?'sailing':pos<2.18?'docked':'ashore';
skyUniforms.uLight.value=r[6];waterUniforms.uLight.value=r[6];waterUniforms.uTime.value=now*.001;amb.intensity=pos<2.2?T.MathUtils.lerp(.43,.92,r[6]):T.MathUtils.lerp(.7,2.0,r[6]);sun.intensity=pos<2.2?T.MathUtils.lerp(.85,3.25,r[6]):T.MathUtils.lerp(.6,2.1,r[6]);renderer.toneMappingExposure=pos<2.2?1.02:index===4?1.3:1.16;sun.color.setHex(pos<2.25?0xfff0d8:0xffe0ae);
if(document.querySelector("#entrance")?.dataset.toran==="opened"&&toranStarted<0)toranStarted=now;const fall=(now-toranStarted)/2100;gatePetals.visible=toranStarted>=0&&fall<1&&!reduce.matches;marigold.visible=r[2]<40&&r[2]>-13;if(gatePetals.visible){falling.forEach((p,i)=>{let u=clamp((fall-i*.005)*1.25);p.position.set(-2.4+(i%20)*.25+Math.sin(i*1.8+u*5)*u*.42,4.6-u*u*4.7,.7+Math.sin(i*2.6)*u*.64);p.rotation.set(u*6+i, i*.8,u*5);});dirty=true;}let open=smooth(clamp((pos-1.98)/.26));for(let [p,s] of gate){p.rotation.y=s*open*1.47;if(p.userData.detail){const close=r[2]<39&&r[2]>-13;p.userData.detail.visible=close;p.userData.basic.visible=!close;}}
flames.forEach((f,i)=>{f.visible=lamps[i]?.getAttribute('aria-pressed')==='true';f.scale.y=.25+Math.sin(now*.009+i)*.05;if(f.userData.light)f.userData.light.intensity=f.visible?1.2:0;});
curtainCards().forEach((card,i)=>{const evt=worldEventPanels[i],revealed=card.classList.contains('revealed');if(!evt)return;const goal=revealed?1:0;evt.open=reduce.matches?goal:T.MathUtils.lerp(evt.open,goal,.17);if(Math.abs(goal-evt.open)>.005)dirty=true;for(let [grp,s,z] of curtains[i]||[]){grp.scale.z=T.MathUtils.lerp(1,.19,evt.open);grp.position.z=z+s*T.MathUtils.lerp(.79,1.49,evt.open);}evt.p.visible=evt.open>.08;const tex=card.classList.contains('flipped')?evt.back:evt.front;if(evt.p.material.map!==tex){evt.p.material.map=tex;evt.p.material.needsUpdate=true;}});
updateWaterReflection();renderer.render(scene,camera);projectWorldActions();
if(!sceneReady){sceneReady=true;document.documentElement.dataset.palace='3d';node.setAttribute('data-rendered','true');window.dispatchEvent(new Event('royal:scene-ready'));}
let chapterIndex=chapterTimes.reduce((best,v,i)=>Math.abs(v-pos)<Math.abs(chapterTimes[best]-pos)?i:best,0);node.dataset.cameraMode=isPortrait()?'portrait':'wide';node.dataset.chapter=String(chapterIndex+1);document.documentElement.dataset.palaceChapter=String(chapterIndex+1);node.dataset.position=camera.position.toArray().map(n=>n.toFixed(1)).join(',');if(++frameCount===1)node.dataset.geometry=String(scene.children.length);node.dataset.renderer=software?'canvas3d':'webgl';
}
node.addEventListener('webglcontextlost',e=>{e.preventDefault();if(software)return;const fresh=document.createElement('canvas');fresh.id=node.id;fresh.setAttribute('aria-hidden','true');node.replaceWith(fresh);node=fresh;software=true;renderer=makeSoftwareRenderer(node);renderer.setPixelRatio(Math.min(devicePixelRatio,1.25));waterUniforms.uReflectOn.value=0;sceneReady=false;projectionKey='';node.dataset.renderer='canvas3d';node.dataset.hennaVersion='v9';node.dataset.hennaMesh=hennaReady?'loaded':'loading';node.dataset.hennaTexture=hennaReady?'loaded':'loading';node.dataset.taj=actualTaj?'cc0-detailed':'legacy-fallback';node.dataset.feastMesh=dishReady?'loaded':'loading';size();dirty=true;document.documentElement.dataset.palace='3d';});requestAnimationFrame(render);
