// scenery.js · Entorno 3D (cielo, niebla, cordillera, pinos, hierba alta, flores, pétalos, Poké Balls)
// y HUD de Pokédex. No requiere cambios en app.js: engancha el primer render() de three.js.
import * as THREE from 'https://esm.sh/three@0.160.0';

const R=(()=>{let s=11;return()=>(s=s*16807%2147483647)/2147483647})();
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:1,...o});
const clouds=[],grass=[],balls=[];let petals=null,done=false;
const nearLake=(x,z,r)=>Math.hypot(x-17,z+13)<r;

function enhance(scene){
 // Cielo con degradado + niebla atmosférica que funde el horizonte
 const sky=scene.children.find(o=>o.geometry?.parameters?.radius===95),cv=document.createElement('canvas');
 cv.width=4;cv.height=256;const g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
 [[0,'#3d86d6'],[.42,'#86c8f0'],[.5,'#e8f5e4'],[.56,'#cfe8ec'],[1,'#cfe8ec']].forEach(([t,c])=>gr.addColorStop(t,c));
 g.fillStyle=gr;g.fillRect(0,0,4,256);
 if(sky){const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;Object.assign(sky.material,{map:t,fog:false});sky.material.color.set(0xffffff)}
 scene.fog=new THREE.Fog(0xcfe8ec,34,118);
 scene.traverse(o=>{if(o.isMesh&&o.material?.isMeshBasicMaterial&&o.getWorldPosition(new THREE.Vector3()).length()>20)o.material.fog=false});

 // Cordillera nueva: picos irregulares con color por altura (pradera → roca → nieve)
 scene.children.filter(o=>o.isGroup&&o.position.y===-.36&&o.children[0]?.geometry?.type==='ConeGeometry').forEach(o=>scene.remove(o));
 const C=(h)=>new THREE.Color(h),green=C(0x3f7a47),rock=C(0x6f7f8f),snow=C(0xf4f8f6),tmp=new THREE.Color();
 const mountain=(x,z,h,r,snowy)=>{
  const geo=new THREE.ConeGeometry(r,h,10,6,true),p=geo.attributes.position,col=[];
  for(let i=0;i<p.count;i++){
   const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),t=(Y+h/2)/h,n=Math.sin(X*.9+Z*.5+Y*.7)*Math.cos(Z*.8-X*.6+Y*1.3),w=t<.97?1:0;
   p.setXYZ(i,X+n*r*.16*w,Y+n*h*.05*w,Z+Math.cos(X*1.1+Y)*r*.12*w);
   tmp.copy(green).lerp(rock,Math.min(1,t*2.2));
   if(snowy&&t>.62+n*.06)tmp.lerp(snow,Math.min(1,(t-.55)*5));
   col.push(tmp.r,tmp.g,tmp.b);
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  m.position.set(x,-.38+h/2,z);m.rotation.y=x*.37;scene.add(m);
 };
 for(let i=0;i<16;i++){const a=i/16*6.283+R()*.2,d=52+R()*10;mountain(Math.cos(a)*d,Math.sin(a)*d,20+R()*14,13+R()*6,true)}
 for(let i=0;i<20;i++){const a=i/20*6.283+R()*.2,d=38+R()*6;mountain(Math.cos(a)*d,Math.sin(a)*d,9+R()*8,9+R()*4,R()>.6)}
 for(let i=0;i<26;i++){const a=i/26*6.283,x=Math.cos(a)*(31+R()*4),z=Math.sin(a)*(31+R()*4);if(!nearLake(x,z,11))mountain(x,z,3+R()*3,5+R()*2.5,false)}

 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3();
 const hsl=(h,s,l)=>tmp.setHSL(h,s,l,THREE.SRGBColorSpace);

 // Bosque de pinos (instanciado: 3 mallas para ~150 árboles)
 const N=150,trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.11,.55,6),mat(0x5b3d28),N),
  low=new THREE.InstancedMesh(new THREE.ConeGeometry(.62,1.15,8),mat(0xffffff,{flatShading:true}),N),
  up=new THREE.InstancedMesh(new THREE.ConeGeometry(.46,.95,8),mat(0xffffff,{flatShading:true}),N);
 let k=0;
 for(let i=0;i<N*3&&k<N;i++){
  const a=R()*6.283,d=14+R()*10,x=Math.cos(a)*d,z=Math.sin(a)*d;if(nearLake(x,z,9))continue;
  const s=.9+R()*1.1,hue=.33+R()*.04,lum=.22+R()*.1;q.setFromEuler(e.set(0,R()*6,0));
  const put=(im,y)=>{m4.compose(P.set(x,-.35+y*s,z),q,S.setScalar(s));im.setMatrixAt(k,m4)};
  put(trunk,.27);put(low,1.03);put(up,1.43);low.setColorAt(k,hsl(hue,.5,lum));up.setColorAt(k,hsl(hue,.5,lum+.07));k++;
 }
 [trunk,low,up].forEach(im=>{im.count=k;im.frustumCulled=false;im.castShadow=false;scene.add(im)});

 // Hierba alta (la de los encuentros salvajes) alrededor de la arena
 const blade=new THREE.ConeGeometry(.05,.6,4),gm=mat(0xffffff,{flatShading:true});
 [[-8.2,-10],[9,-10.5],[-10,5],[10.5,6],[-4,-12],[5,12.2],[-11.5,-3],[11.8,-2]].forEach(([x,z],j)=>{
  const im=new THREE.InstancedMesh(blade,gm,40);
  for(let i=0;i<40;i++){
   const a=R()*6.283,d=Math.sqrt(R())*1.6,s=.7+R()*.8;
   m4.compose(P.set(Math.cos(a)*d,.3*s,Math.sin(a)*d),q.setFromEuler(e.set((R()-.5)*.3,0,(R()-.5)*.3)),S.set(1,s,1));
   im.setMatrixAt(i,m4);im.setColorAt(i,hsl(.28+R()*.07,.55,.32+R()*.15));
  }
  im.position.set(x,-.35,z);im.frustumCulled=false;scene.add(im);grass.push({im,ph:j});
 });

 // Flores repartidas por la pradera
 const pal=[0xff5a5a,0xffd84a,0xffffff,0x7aa8ff,0xff8fd0],fl=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,6,5),mat(0xffffff),160);
 let f=0;
 for(let i=0;i<600&&f<160;i++){
  const a=R()*6.283,d=9.5+R()*12,x=Math.cos(a)*d,z=Math.sin(a)*d;if(nearLake(x,z,8))continue;
  m4.compose(P.set(x,-.28,z),q.identity(),S.setScalar(.8+R()*.6));fl.setMatrixAt(f,m4);fl.setColorAt(f,tmp.set(pal[f%5]));f++;
 }
 fl.count=f;fl.frustumCulled=false;scene.add(fl);

 // Emblema de arena en el suelo: mitad roja, mitad blanca, con el cinturón de una Poké Ball
 const ec=document.createElement('canvas');ec.width=ec.height=512;const x=ec.getContext('2d');
 x.fillStyle='rgba(227,53,13,.55)';x.beginPath();x.arc(256,256,250,Math.PI,2*Math.PI);x.fill();
 x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(256,256,250,0,Math.PI);x.fill();
 x.fillStyle='#1d2330';x.fillRect(0,244,512,24);x.lineWidth=10;x.strokeStyle='#fffbea';x.beginPath();x.arc(256,256,248,0,7);x.stroke();
 const et=new THREE.CanvasTexture(ec);et.colorSpace=THREE.SRGBColorSpace;
 const emblem=new THREE.Mesh(new THREE.PlaneGeometry(16.8,16.8),new THREE.MeshBasicMaterial({map:et,transparent:true,depthWrite:false}));
 emblem.rotation.x=-Math.PI/2;emblem.position.y=-.32;scene.add(emblem);

 // Pilares de gimnasio con Poké Balls flotantes en las cuatro esquinas
 const stone=mat(0x8d8f93),red=mat(0xe3350d,{roughness:.35,emissive:0x4a0a00}),wh=mat(0xf6f6f0,{roughness:.35}),blk=mat(0x1d2330);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz],i)=>{
  const grp=new THREE.Group(),pl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.38,1.1,8),stone),ball=new THREE.Group();
  pl.position.y=.55;pl.castShadow=true;
  const top=new THREE.Mesh(new THREE.SphereGeometry(.3,16,10,0,6.283,0,1.5708),red),
   bot=new THREE.Mesh(new THREE.SphereGeometry(.3,16,10,0,6.283,1.5708,1.5708),wh),
   belt=new THREE.Mesh(new THREE.TorusGeometry(.3,.035,6,20),blk),btn=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),wh);
  belt.rotation.x=Math.PI/2;btn.position.z=.3;ball.add(top,bot,belt,btn);ball.position.y=1.45;
  grp.add(pl,ball);grp.position.set(sx*6.1,-.35,sz*6.1);scene.add(grp);balls.push({ball,ph:i});
 });

 // Pétalos a la deriva y nubes que se desplazan
 const n=140,pa=new Float32Array(n*3);
 for(let i=0;i<n;i++){pa[i*3]=(R()-.5)*44;pa[i*3+1]=.5+R()*9;pa[i*3+2]=(R()-.5)*44}
 petals=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(pa,3)),
  new THREE.PointsMaterial({color:0xffc4d6,size:.16,transparent:true,opacity:.85,depthWrite:false}));
 petals.frustumCulled=false;scene.add(petals);
 scene.children.forEach(o=>{if(o.isGroup&&o.children[0]?.material?.color?.getHex()===0xf4fbff)clouds.push(o)});
 requestAnimationFrame(tick);
}

let last=performance.now();
function tick(now){
 requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000),t=now/1000;last=now;
 clouds.forEach((c,i)=>{c.position.x+=dt*(.5+i*.12);if(c.position.x>48)c.position.x=-48});
 grass.forEach(({im,ph})=>{im.rotation.z=Math.sin(t*1.6+ph)*.035;im.rotation.x=Math.cos(t*1.3+ph)*.025});
 balls.forEach(({ball,ph})=>{ball.position.y=1.45+Math.sin(t*1.6+ph)*.07;ball.rotation.y=t*.7});
 const a=petals.geometry.attributes.position;
 for(let i=0;i<a.count;i++){let x=a.getX(i)+dt*.6,y=a.getY(i)-dt*.4;const z=a.getZ(i)+Math.sin(t*.8+i)*dt*.5;if(y<-.2)y=9;if(x>22)x=-22;a.setXYZ(i,x,y,z)}
 a.needsUpdate=true;
}

// Se engancha al primer render para decorar la escena sin editar app.js
const render=THREE.WebGLRenderer.prototype.render;
THREE.WebGLRenderer.prototype.render=function(s,c){
 if(!done&&s?.isScene){done=true;try{enhance(s)}catch(err){console.warn('scenery.js:',err)}}
 return render.call(this,s,c);
};

// HUD: relojes como barras de vida y número de Pokédex en cada ficha
function hud(){
 for(const id of ['wt','bt']){
  const el=document.getElementById(id),box=el?.closest('.clock');if(!box)continue;let max=1,prev=0;
  const upd=()=>{const[m,s]=el.textContent.split(':').map(Number),v=m*60+s;if(v>prev)max=v;prev=v;const p=Math.max(0,Math.min(1,v/max));
   box.style.setProperty('--hp',p);box.dataset.hp=p>.5?'ok':p>.2?'mid':'low'};
  new MutationObserver(upd).observe(el,{childList:true,characterData:true,subtree:true});upd();
 }
 const ro=document.getElementById('roster'),tag=()=>ro.querySelectorAll('.mon:not([data-dex])').forEach(m=>{
  m.dataset.dex=1;const n=m.querySelector('img')?.src.match(/(\d+)\.png/)?.[1];
  if(n)m.querySelector('div').insertAdjacentHTML('beforeend','<small class="dexno">Nº '+n.padStart(4,'0')+'</small>')});
 if(ro){new MutationObserver(tag).observe(ro,{childList:true});tag()}
}
hud();
