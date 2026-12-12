// scenery.js · Entorno 3D (cielo, niebla, cordillera, pinos, hierba alta, flores, pétalos, Poké Balls)
// y HUD de Pokédex. No requiere cambios en app.js: engancha el primer render() de three.js.
import * as THREE from 'https://esm.sh/three@0.160.0';

const R=(()=>{let s=11;return()=>(s=s*16807%2147483647)/2147483647})();
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:1,...o});
const clouds=[],grass=[],balls=[];let petals=null;
const nearLake=(x,z,r)=>Math.hypot(x-17,z+13)<r;

export function enhance(scene){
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
  // Silueta irregular por anillos: evita el aspecto de cono perfecto y crea riscos naturales.
  const seg=11,rings=6,verts=[],colors=[],indices=[];
  const seed=Math.abs(Math.sin(x*12.7+z*4.1))*1000;
  for(let j=0;j<=rings;j++){
   const t=j/rings,y=-h/2+h*t;
   for(let i=0;i<seg;i++){
    const a=i/seg*Math.PI*2,noise=Math.sin(a*3+seed)*.10+Math.cos(a*5-seed*.4)*.055;
    const taper=Math.pow(1-t,.72),rr=r*taper*(1+noise*(.35+t));
    const ridge=Math.sin(a*2+seed)*h*.018*t;
    const X=Math.cos(a)*rr+Math.sin(a*4+seed)*r*.035*t;
    const Z=Math.sin(a)*rr+Math.cos(a*3-seed)*r*.035*t;
    verts.push(X,y+ridge,Z);
    const shade=Math.max(0,Math.min(1,t*2.15+noise*.3));
    tmp.copy(green).lerp(rock,shade);
    if(snowy&&t>.68+noise*.18)tmp.lerp(snow,Math.max(0,Math.min(1,(t-.64)*5.2)));
    colors.push(tmp.r,tmp.g,tmp.b);
   }
  }
  for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){
   const a=j*seg+i,b=j*seg+(i+1)%seg,c=(j+1)*seg+i,d=(j+1)*seg+(i+1)%seg;
   indices.push(a,c,b,b,c,d); // normales orientadas hacia el exterior
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  m.position.set(x,-.38+h/2,z);m.rotation.y=x*.37;scene.add(m);
 };
 // Cordillera interior desplazada hacia el fondo para despejar el tablero.
 for(let i=0;i<20;i++){const a=i/20*6.283+R()*.16,d=70+R()*9;mountain(Math.cos(a)*d,Math.sin(a)*d,24+R()*13,17+R()*6,true)}
 for(let i=0;i<26;i++){const a=i/26*6.283+R()*.12,d=59+R()*7;mountain(Math.cos(a)*d,Math.sin(a)*d,15+R()*10,14+R()*5,R()>.45)}
 // Picos de cierre: anillo solapado que tapa el borde cuadrado del terreno.
 for(let i=0;i<38;i++){const a=i/38*6.283+R()*.08,d=83+R()*5;mountain(Math.cos(a)*d,Math.sin(a)*d,25+R()*16,18+R()*5,true)}

 // Muralla montañosa continua: cierra los huecos del horizonte desde cualquier orientación.
 // Doble pared con crestas irregulares; el jugador siempre mira hacia el interior del valle.
 {
  const seg=144,verts=[],colors=[],indices=[];
  const inner=101,outer=108;
  const ridge=[];
  for(let i=0;i<seg;i++){
   const a=i/seg*Math.PI*2;
   const wave=Math.sin(a*7+1.1)*4.2+Math.sin(a*13-.7)*2.4+Math.cos(a*3)*2.8;
   ridge.push(36+wave);
  }
  const base=-.42;
  for(let i=0;i<seg;i++){
   const a=i/seg*Math.PI*2, h=ridge[i];
   const colBase=new THREE.Color(0x355b43),colMid=new THREE.Color(0x536b70),colTop=new THREE.Color(0x819096);
   for(const rad of [inner,outer]){
    for(const [y,col] of [[base,colBase],[h*.58,colMid],[h,colTop]]){
     verts.push(Math.cos(a)*rad,y,Math.sin(a)*rad);
     colors.push(col.r,col.g,col.b);
    }
   }
  }
  for(let i=0;i<seg;i++){
   const n=(i+1)%seg,ib=i*6,nb=n*6;
   // Cara interior, cara exterior y lomo superior: sin ventanas entre segmentos.
   indices.push(ib,nb,ib+1,nb,nb+1,ib+1);
   indices.push(ib+3,ib+4,nb+3,nb+3,ib+4,nb+4);
   indices.push(ib+2,nb+2,ib+5,nb+2,nb+5,ib+5);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const wall=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,flatShading:true}));
  wall.frustumCulled=false;wall.renderOrder=1;scene.add(wall);
 }

 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3();
 const hsl=(h,s,l)=>tmp.setHSL(h,s,l,THREE.SRGBColorSpace);

 // Bosque natural: troncos, ramas y copas orgánicas por capas.
 // Instancing mantiene el coste de dibujo bajo para móviles.
 const treeN=76;
 const bark=mat(0x765039),branchMat=mat(0x765039);
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.22,2.5,7),bark,treeN);
 const branches=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.09,1.15,6),branchMat,treeN*3);
 const leafGeo=new THREE.IcosahedronGeometry(1,2);
 const leafMat=mat(0xffffff,{flatShading:true});
 const leaves=new THREE.InstancedMesh(leafGeo,leafMat,treeN*7);
 let treeCount=0,branchCount=0,leafCount=0;
 for(let i=0;i<treeN*5&&treeCount<treeN;i++){
  const a=R()*Math.PI*2,d=14+R()*12,x=Math.cos(a)*d,z=Math.sin(a)*d;
  if(nearLake(x,z,9)||Math.hypot(x,z)<13.5)continue;
  const sc=.82+R()*.65,rot=R()*6.283;
  q.setFromEuler(e.set(0,rot,0));
  m4.compose(P.set(x,-.34+1.22*sc,z),q,S.set(sc,sc,sc));trunks.setMatrixAt(treeCount,m4);
  // Ramas que salen del tronco hacia la copa, con inclinaciones variadas.
  for(let b=0;b<3;b++){
   const ang=rot+b*2.094+(R()-.5)*.5,rad=.38+R()*.2,yy=.72+R()*.48;
   const bx=x+Math.cos(ang)*rad*sc,bz=z+Math.sin(ang)*rad*sc;
   const dir=new THREE.Vector3(Math.cos(ang)*.62,.78,Math.sin(ang)*.62).normalize();
   P.set(bx,-.34+yy*sc,z+(bz-z));q.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
   m4.compose(P,q,S.set(1,1,1));branches.setMatrixAt(branchCount++,m4);
  }
  // Siete masas de follaje por copa, evitando la silueta de esfera perfecta.
  for(let j=0;j<7;j++){
   const ring=j<4?j: j-4,ang=ring*Math.PI*.5+rot+(R()-.5)*.4;
   const rr=j<4?.52:.22,yy=j<4?2.15+R()*.22:2.75+R()*.28;
   const ox=j<4?Math.cos(ang)*rr:(R()-.5)*.35,oz=j<4?Math.sin(ang)*rr:(R()-.5)*.35;
   const size=j<4?.72+R()*.18:.58+R()*.2;
   q.setFromEuler(e.set((R()-.5)*.25,R()*6,(R()-.5)*.25));
   m4.compose(P.set(x+ox*sc,-.34+yy*sc,z+oz*sc),q,S.set(size*sc,size*sc,size*sc*.92));
   leaves.setMatrixAt(leafCount,m4);
   leaves.setColorAt(leafCount,hsl(.27+R()*.075,.42+R()*.18,.25+R()*.13));
   leafCount++;
  }
  treeCount++;
 }
 trunks.count=treeCount;branches.count=branchCount;leaves.count=leafCount;
 [trunks,branches,leaves].forEach(im=>{im.frustumCulled=false;scene.add(im)});

 // Matorrales bajos, rocas y matas dispersas: nunca invaden el área central del tablero.
 const shrubGeo=new THREE.IcosahedronGeometry(1,1),shrubs=new THREE.InstancedMesh(shrubGeo,mat(0xffffff,{flatShading:true}),95);
 const stoneGeo=new THREE.DodecahedronGeometry(1,1),stones=new THREE.InstancedMesh(stoneGeo,mat(0x77796d),68);
 const tuftGeo=new THREE.ConeGeometry(.065,.36,5),tufts=new THREE.InstancedMesh(tuftGeo,mat(0xffffff,{flatShading:true}),240);
 for(let i=0;i<95;i++){
  const a=R()*Math.PI*2,d=10.5+R()*15,x=Math.cos(a)*d,z=Math.sin(a)*d,sc=.35+R()*.42;
  m4.compose(P.set(x,-.22+sc*.25,z),q.setFromEuler(e.set(R()*.15,R()*6,R()*.15)),S.set(sc*1.35,sc*.75,sc));
  shrubs.setMatrixAt(i,m4);shrubs.setColorAt(i,hsl(.25+R()*.1,.48,.2+R()*.13));
 }
 for(let i=0;i<68;i++){
  const a=R()*Math.PI*2,d=11+R()*16,x=Math.cos(a)*d,z=Math.sin(a)*d,sc=.14+R()*.38;
  m4.compose(P.set(x,-.22+sc*.18,z),q.setFromEuler(e.set(R()*.2,R()*6,R()*.2)),S.set(sc*1.35,sc*.72,sc));
  stones.setMatrixAt(i,m4);
 }
 for(let i=0;i<240;i++){
  const a=R()*Math.PI*2,d=9.5+R()*16,x=Math.cos(a)*d,z=Math.sin(a)*d,sc=.45+R()*.85;
  m4.compose(P.set(x,-.12+sc*.16,z),q.setFromEuler(e.set((R()-.5)*.24,R()*6,(R()-.5)*.24)),S.set(sc*.8,sc,sc*.8));
  tufts.setMatrixAt(i,m4);tufts.setColorAt(i,hsl(.23+R()*.13,.48,.24+R()*.17));
 }
 [shrubs,stones,tufts].forEach(im=>{im.frustumCulled=false;scene.add(im)});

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

// La función enhance(scene) se invoca explícitamente desde app.js al terminar init().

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
