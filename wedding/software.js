import * as T from './vendor/three.module.js';
// Canvas 2D rasterization of the same geometry/camera when WebGL is unavailable.
// Visible faces are clipped and depth-sorted; no chapter images used.
export function makeSoftwareRenderer(node){
 const ctx=node.getContext('2d',{alpha:false}); if(!ctx)throw Error('No canvas context');
 let w=1,h=1,ratio=1;const cache=new WeakMap(), instances=new WeakMap(), m=new T.Matrix4(), world=new T.Matrix4(), vm=new T.Matrix4(), cameraPos=new T.Vector3(), pv=new T.Vector3();
 const transformed=[],faces=[];let frame=0;
 function points(g){
  if(cache.has(g))return cache.get(g);
  const p=g.attributes.position, index=g.index;
  const vertices=Array.from({length:p.count},(_,i)=>[p.getX(i),p.getY(i),p.getZ(i)]);
  let polys=[];
  if(g.type==='BoxGeometry'&&p.count===24){for(let a=0;a<24;a+=4)polys.push([a,a+2,a+3,a+1])}
  else if(g.type==='PlaneGeometry'&&p.count===4)polys.push([0,2,3,1]);
  else {for(let a=0,n=index?index.count:p.count;a<n;a+=3)polys.push(index?[index.getX(a),index.getX(a+1),index.getX(a+2)]:[a,a+1,a+2]);}
  if(!g.boundingSphere)g.computeBoundingSphere(); const uv=g.attributes.uv?Array.from({length:p.count},(_,i)=>[g.attributes.uv.getX(i),g.attributes.uv.getY(i)]):null;const data={vertices,polys,uv,r:g.boundingSphere.radius,center:g.boundingSphere.center.clone()};cache.set(g,data);return data;
 }
 const clip=(poly,near=.14)=>{const out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ok=a[2]<=-near,bok=b[2]<=-near;if(ok)out.push(a);if(ok!==bok){let t=(-near-a[2])/(b[2]-a[2]);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,-near]);}}return out};
 function shade(c,light){return 'rgb('+[c>>16&255,c>>8&255,c&255].map(v=>Math.max(0,Math.min(255,Math.round(v*light)))).join(',')+')'}
 function render(scene,camera){
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);cameraPos.copy(camera.position);
  const f=h/(2*Math.tan(camera.fov*Math.PI/360)),halfX=w*.5,halfY=h*.5;
  const light=scene.children.find(o=>o.isHemisphereLight)?.intensity??1.5,t=Math.max(0,Math.min(1,(light-.7)/1.3));
  const outside=camera.position.z>0||camera.position.z<-135;
  const sky=ctx.createLinearGradient(0,0,0,h*.59);sky.addColorStop(0,shade(0x547cab,.30+t*.70));sky.addColorStop(.65,shade(0xc58c71,.52+t*.48));sky.addColorStop(1,shade(0xffce9b,.56+t*.44));ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  let horizon=h*.51;
  if(outside){
    const sx=w*.22,sy=horizon-h*.075,rad=Math.max(20,h*.18),glow=ctx.createRadialGradient(sx,sy,0,sx,sy,rad);glow.addColorStop(0,'rgba(255,223,163,.68)');glow.addColorStop(.32,'rgba(252,185,126,.24)');glow.addColorStop(1,'rgba(252,185,126,0)');ctx.fillStyle=glow;ctx.fillRect(0,0,w,horizon);
    ctx.fillStyle='rgba(255,225,167,.65)';ctx.beginPath();ctx.arc(sx,sy,h*.026,0,2*Math.PI);ctx.fill();
  }
  const water=ctx.createLinearGradient(0,horizon,0,h);water.addColorStop(0,shade(0x8a999c,.55+t*.45));water.addColorStop(.35,shade(0x69838e,.55+t*.45));water.addColorStop(1,shade(0x183f55,.6+t*.4));ctx.fillStyle=water;ctx.fillRect(0,horizon,w,h-horizon);
  for(let j=0;j<74;j++){const dep=(j/74)**1.8,y=horizon+dep*(h-horizon),scale=2+dep*23;for(let k=0;k<17;k++){const n=Math.sin(k*357.1+j*109.9),x=(k/17*w)+(n*.5+.5)*w/17;const length=scale*(1.6+Math.sin(k*7+j*7)*.75);const golden=Math.max(0,1-Math.abs(x-w*.22)/(w*.08+dep*w*.23));ctx.strokeStyle=golden>.05?'rgba(255,208,140,'+(.025+golden*.18)+')':'rgba(220,229,225,'+(.025+dep*.075)+')';ctx.lineWidth=.4+dep*.65;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+length,y+Math.sin(j*2+frame*.13)*.8);ctx.stroke();}}
  faces.length=0;const inside=camera.position.z<.4;
  function submit(mesh,mat){
    const material=mesh.material;if(!material?.color||mesh.geometry.type==='PlaneGeometry'&&material.isShaderMaterial)return;
    const g=points(mesh.geometry), e=mat.elements;pv.copy(g.center).applyMatrix4(mat);
    const radius=g.r*Math.max(Math.hypot(e[0],e[1],e[2]),Math.hypot(e[4],e[5],e[6]),Math.hypot(e[8],e[9],e[10]));
    let dz=Math.abs(pv.z-cameraPos.z);if(inside&&dz>(cameraPos.z<-137?65:30)+radius)return;if(!inside&&dz>108+radius)return;if(cameraPos.z>15&&pv.z+radius<-4)return;
    vm.multiplyMatrices(camera.matrixWorldInverse,mat);const q=vm.elements;
    const center=g.center.clone().applyMatrix4(vm);if(center.z-radius>-.10||center.z+radius<-145)return;
    const depth=Math.max(.15,-center.z);
    if(Math.abs(center.x)>depth*(halfX/f)+radius*1.6||Math.abs(center.y)>depth*(halfY/f)+radius*1.6)return;
    let ct=0;for(const v of g.vertices){transformed[ct++]=[q[0]*v[0]+q[4]*v[1]+q[8]*v[2]+q[12],q[1]*v[0]+q[5]*v[1]+q[9]*v[2]+q[13],q[2]*v[0]+q[6]*v[1]+q[10]*v[2]+q[14]]}
    const base=material.color.getHex();const texture=material.map?.image&&(mesh.geometry.type==='PlaneGeometry'||material.userData?.floor||mesh.geometry.type==='BoxGeometry'&&depth<15&&material.map.image.width>=128)?material.map:null;const floorFace=material.userData?.floor||mesh.userData?.renderBehind||false;const image=material.map?.image,photoTexture=mesh.userData?.textureRelief&&image?.width&&g.uv?image:null;
    const minFace=Math.max(0,Math.floor((mesh.geometry.drawRange?.start||0)/3));const maxFace=Number.isFinite(mesh.geometry.drawRange?.count)?Math.ceil(((mesh.geometry.drawRange.start||0)+mesh.geometry.drawRange.count)/3):g.polys.length;for(let faceNo=minFace;faceNo<Math.min(g.polys.length,maxFace);faceNo++){const ids=g.polys[faceNo];
     let poly=ids.map(i=>transformed[i]);const unclipped=!poly.some(v=>v[2]>-.14);let a=poly[0],b=poly[1],c=poly[2];
     const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
     let n=Math.hypot(nx,ny,nz);if(n<1e-8)continue;let dot=nx*a[0]+ny*a[1]+nz*a[2];if(dot>0&&material.side!==T.DoubleSide)continue;
     if(poly.some(v=>v[2]>-.14))poly=clip(poly);if(poly.length<3)continue;
     let d=0;const screen=poly.map(v=>{d+=-v[2];return [halfX+v[0]*f/-v[2],halfY-v[1]*f/-v[2]]});
     if(screen.every(v=>v[0]<0)||screen.every(v=>v[0]>w)||screen.every(v=>v[1]<0)||screen.every(v=>v[1]>h))continue;
     // Soft warm Lambert light, emissive flames and basic artwork unshaded.
     if(mesh.userData?.softShading&&mesh.geometry.attributes.normal){const normals=mesh.geometry.attributes.normal;let ax=0,ay=0,az=0;for(const id of ids){ax+=normals.getX(id);ay+=normals.getY(id);az+=normals.getZ(id);}nx=q[0]*ax+q[4]*ay+q[8]*az;ny=q[1]*ax+q[5]*ay+q[9]*az;nz=q[2]*ax+q[6]*ay+q[10]*az;n=Math.max(.000001,Math.hypot(nx,ny,nz));}
     const lit=material.isMeshBasicMaterial?1:Math.max(.5,Math.min(1.12,.78+(.35*ny-.24*nx+.15*nz)/n))*(.72+t*.28)+(material.emissiveIntensity??0)*.12;
     let faceBase=base;if(mesh.userData?.faceColors&&faceNo<mesh.userData.faceColors.length)faceBase=mesh.userData.faceColors[faceNo];const exteriorWarm=mesh.userData?.exteriorReflection&&!material.isMeshBasicMaterial;let faceColor=shade(faceBase,lit);if(exteriorWarm){const rr=faceBase>>16&255,gg=faceBase>>8&255,bb=faceBase&255;const warm=Math.max(0,Math.min(.65,(1-t)*.28+.19));faceBase=(Math.min(255,Math.round(rr*(1+warm*.28)))<<16)|(Math.min(255,Math.round(gg*(1+warm*.12)))<<8)|Math.min(255,Math.round(bb*(1-warm*.28)));faceColor=shade(faceBase,lit);}
     faces.push({screen,d:d/poly.length,color:faceColor,texture:poly.length===4&&ids.length===4?texture:null,photo:photoTexture&&unclipped&&poly.length===3?photoTexture:null,uv:photoTexture&&unclipped&&poly.length===3?ids.map(i=>g.uv[i]):null,lit,reflection:!!mesh.userData?.exteriorReflection,floor:floorFace,layer:mesh.userData?.ritualLayer??0});
    }
  }
  scene.traverse(o=>{
   if(!o.visible||!o.isMesh||o.material?.isShaderMaterial)return;for(let par=o.parent;par;par=par.parent)if(!par.visible)return;
   if(o.isInstancedMesh){let arr=instances.get(o);if(!arr){arr=Array.from({length:o.count},(_,i)=>{let mm=new T.Matrix4();o.getMatrixAt(i,mm);return mm});instances.set(o,arr)}for(const a of arr){world.multiplyMatrices(o.matrixWorld,a);submit(o,world)}}
   else submit(o,o.matrixWorld)
  });
  faces.sort((a,b)=>a.layer!==b.layer?a.layer-b.layer:(a.floor===b.floor?b.d-a.d:a.floor?-1:1));
  // Lightweight reflecting silhouette from the actual visible architectural
  // faces: approximate water-line mirror for CPU preview only.
  if(camera.position.z>9){const pp=new T.Vector3(0,-.65,0).project(camera),line=Math.min(h-2,Math.max(h*.36,(1-pp.y)*h/2));
   ctx.save();ctx.beginPath();ctx.rect(0,line,w,h-line);ctx.clip();
   for(const a of faces){if(!a.reflection||!a.screen.every(p=>p[1]<line+3))continue;const p=a.screen.map(([x,y])=>[x+Math.sin(y*.10+frame*.09)*2.2,2*line-y]);const average=p.reduce((v,q)=>v+q[1],0)/p.length;
    ctx.globalAlpha=.25*Math.max(0,1-(average-line)/(h-line)*.65);ctx.fillStyle=a.color;ctx.beginPath();ctx.moveTo(...p[0]);p.slice(1).forEach(q=>ctx.lineTo(...q));ctx.closePath();ctx.fill();}
   ctx.restore();
  }

  for(const a of faces){let p=a.screen;ctx.beginPath();ctx.moveTo(...p[0]);for(let j=1;j<p.length;j++)ctx.lineTo(...p[j]);ctx.closePath();ctx.fillStyle=a.color;ctx.fill();ctx.strokeStyle=a.color;ctx.lineWidth=.45;ctx.stroke();if(a.photo&&a.uv){const im=a.photo,uv=a.uv.map(([u,v])=>[u*im.width,(1-v)*im.height]),[u0,u1,u2]=uv,[p0,p1,p2]=p;const sx1=u1[0]-u0[0],sy1=u1[1]-u0[1],sx2=u2[0]-u0[0],sy2=u2[1]-u0[1],det=sx1*sy2-sx2*sy1;if(Math.abs(det)>.0001){const x1=p1[0]-p0[0],y1=p1[1]-p0[1],x2=p2[0]-p0[0],y2=p2[1]-p0[1];const aa=(x1*sy2-x2*sy1)/det,bb=(y1*sy2-y2*sy1)/det,cc=(x2*sx1-x1*sx2)/det,dd=(y2*sx1-y1*sx2)/det,ee=p0[0]-aa*u0[0]-cc*u0[1],ff=p0[1]-bb*u0[0]-dd*u0[1];ctx.save();ctx.clip();ctx.transform(aa,bb,cc,dd,ee,ff);ctx.drawImage(im,0,0);ctx.restore();}}if(a.texture){let im=a.texture.image;if(im?.width&&im?.height&&p.length===4){const ox=a.texture.offset.x*im.width,oy=(1-a.texture.offset.y-a.texture.repeat.y)*im.height,sw=a.texture.repeat.x*im.width,sh=a.texture.repeat.y*im.height;ctx.save();ctx.clip();const u=p[3],v=p[1],origin=p[0];ctx.transform((u[0]-origin[0])/sw,(u[1]-origin[1])/sw,(v[0]-origin[0])/sh,(v[1]-origin[1])/sh,origin[0],origin[1]);ctx.drawImage(im,ox,oy,sw,sh,0,0,sw,sh);ctx.restore()}}}
  node.dataset.faces=String(faces.length);frame++;
 }
 return {setPixelRatio(v){ratio=Math.min(1,v)},setSize(x,y){w=Math.max(1,x*ratio);h=Math.max(1,y*ratio);node.width=w;node.height=h},render};
}
