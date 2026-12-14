// scenery.js · Entorno 3D + HUD Pokédex. app.js llama a enhance(scene) al terminar init().
// Versión liviana: menos polígonos (copas de árboles ~4x más ligeras) y menos instancias, mismo aspecto.
import * as THREE from 'https://esm.sh/three@0.160.0';

const R=(()=>{let s=11;return()=>(s=s*16807%2147483647)/2147483647})();
const mat=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:1,...o});
const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v)};
const clouds=[],grass=[],balls=[],wild=[],RX=new THREE.Vector3();let petals=null,cam=null;
const nearLake=(x,z,r)=>Math.hypot(x-17,z+13)<r;

export function enhance(scene){
 // Cielo degradado + niebla: el horizonte se funde con el suelo y las montañas lejanas se aclaran (profundidad)
 const sky=scene.children.find(o=>o.geometry?.parameters?.radius===95),cv=document.createElement('canvas');
 cv.width=4;cv.height=256;const g=cv.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);
 [[0,'#3f86d4'],[.36,'#7fc3ee'],[.5,'#d3eaee'],[1,'#d3eaee']].forEach(([t,c])=>gr.addColorStop(t,c));
 g.fillStyle=gr;g.fillRect(0,0,4,256);
 if(sky){const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;Object.assign(sky.material,{map:t,fog:false});sky.material.color.set(0xffffff)}
 scene.fog=new THREE.Fog(0xd3eaee,30,105);
 scene.traverse(o=>{if(o.isMesh&&o.material?.isMeshBasicMaterial&&o.getWorldPosition(new THREE.Vector3()).length()>20)o.material.fog=false});

 // Suelo: la textura se repite (antes se estiraba una sola vez sobre 600 unidades)
 const vg=scene.children.find(o=>o.geometry?.parameters?.width===600);
 if(vg){const t=vg.material.map.clone();t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(160,160);t.anisotropy=4;t.needsUpdate=true;vg.material.map=t}

 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),P=new THREE.Vector3(),S=new THREE.Vector3();
 const tmp=new THREE.Color(),hsl=(h,s,l)=>tmp.setHSL(h,s,l,THREE.SRGBColorSpace);

 // Manchas de pradera (claras/oscuras) que rompen la uniformidad del suelo
 const patches=new THREE.InstancedMesh(new THREE.CircleGeometry(1,12),mat(0xffffff,{transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),60);
 q.setFromEuler(e.set(-Math.PI/2,0,0));
 for(let i=0;i<60;i++){const a=R()*6.283,d=7+R()*50,s=2+R()*6;m4.compose(P.set(Math.cos(a)*d,-.335,Math.sin(a)*d),q,S.set(s*1.4,s,1));patches.setMatrixAt(i,m4);patches.setColorAt(i,hsl(.2+R()*.14,.5,.18+R()*.22))}
 patches.frustumCulled=false;scene.add(patches);

 // Montañas: se retiran las antiguas y se crean picos irregulares con textura de color por altura
 scene.children.filter(o=>o.isGroup&&o.position.y===-.36&&o.children[0]?.geometry?.type==='ConeGeometry').forEach(o=>scene.remove(o));
 const green=new THREE.Color(0x3f7a47),rock=new THREE.Color(0x6f7f8f),snow=new THREE.Color(0xf4f8f6);
 const mountain=(x,z,h,r,snowy)=>{
  const seg=10,rings=6,verts=[],colors=[],indices=[],seed=Math.abs(Math.sin(x*12.7+z*4.1))*1000;
  for(let j=0;j<=rings;j++){
   const t=j/rings,y=-h/2+h*t;
   for(let i=0;i<seg;i++){
    const a=i/seg*Math.PI*2,noise=Math.sin(a*3+seed)*.1+Math.cos(a*5-seed*.4)*.055+(hash(i,j+seed)-.5)*.1*(1-t*.5);
    const rr=r*Math.pow(1-t,.72)*(1+noise*(.35+t));
    verts.push(Math.cos(a)*rr+Math.sin(a*4+seed)*r*.035*t,y+Math.sin(a*2+seed)*h*.018*t+(hash(j,i)-.5)*h*.03,Math.sin(a)*rr+Math.cos(a*3-seed)*r*.035*t);
    tmp.copy(green).lerp(rock,Math.max(0,Math.min(1,t*2.15+noise*.3)));
    if(snowy&&t>.68+noise*.18)tmp.lerp(snow,Math.max(0,Math.min(1,(t-.64)*5.2)));
    tmp.multiplyScalar(.82+hash(i*3+j,seed)*.36);colors.push(tmp.r,tmp.g,tmp.b);
   }
  }
  for(let j=0;j<rings;j++)for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg,c=(j+1)*seg+i,d=(j+1)*seg+(i+1)%seg;indices.push(a,c,b,b,c,d)}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));
  m.position.set(x,-.38+h/2,z);m.rotation.y=x*.37;scene.add(m);
 };
 // Dos anillos de picos delante de la muralla (capas = profundidad)
 for(let i=0;i<18;i++){const a=i/18*6.283+R()*.2,d=46+R()*10;mountain(Math.cos(a)*d,Math.sin(a)*d,13+R()*9,11+R()*5,R()>.7)}
 for(let i=0;i<24;i++){const a=i/24*6.283+R()*.15,d=58+R()*8;mountain(Math.cos(a)*d,Math.sin(a)*d,24+R()*12,13+R()*5,true)}

 // Muralla montañosa continua DENTRO del cielo (radio < 95) y alta (22–44): tapa todo el horizonte vacío.
 // Perfil en pendiente: falda verde → roca → cresta con nieve.
 {
  const seg=160,verts=[],colors=[],indices=[],c1=new THREE.Color(0x2f5d3a),c2=new THREE.Color(0x5d6f72),c3=new THREE.Color(0x8a979b),c4=new THREE.Color(0xeef3f2);
  const prof=[[56,0],[62,.42],[68,1],[84,0]];
  for(let i=0;i<seg;i++){
   const a=i/seg*Math.PI*2,h=34+Math.sin(a*7+1.1)*6+Math.sin(a*13-.7)*3.5+Math.cos(a*3)*4+Math.sin(a*31)*2+Math.sin(a*57+2)*1.2;
   prof.forEach(([rad,f],k)=>{
    const rr=rad+(hash(i,k)-.5)*1.8;
    verts.push(Math.cos(a)*rr,-.42+h*f,Math.sin(a)*rr);
    tmp.copy(k===1?c2:k===2?(h>35?c4:c3):c1).multiplyScalar(.82+hash(k+5,i)*.36);colors.push(tmp.r,tmp.g,tmp.b);
   });
  }
  for(let i=0;i<seg;i++){const n=(i+1)%seg;for(let k=0;k<3;k++){const a=i*4+k,b=n*4+k;indices.push(a,b,a+1,b,b+1,a+1)}}
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  const wall=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,side:THREE.DoubleSide,flatShading:true}));
  wall.frustumCulled=false;scene.add(wall);
 }

 // Árboles de copa redondeada (tronco + ramas + 7 masas de follaje), instanciados
 const broad=(n,d0,d1,s0,s1)=>{
  const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.22,2.5,7),mat(0x765039),n),
   branches=new THREE.InstancedMesh(new THREE.CylinderGeometry(.055,.09,1.15,6),mat(0x765039),n*3),
   leaves=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mat(0xffffff,{flatShading:true}),n*7);
  let tc=0,bc=0,lc=0;
  for(let i=0;i<n*5&&tc<n;i++){
   const a=R()*Math.PI*2,d=d0+R()*(d1-d0),x=Math.cos(a)*d,z=Math.sin(a)*d;
   if(nearLake(x,z,9)||Math.hypot(x,z)<13.5)continue;
   const sc=s0+R()*(s1-s0),rot=R()*6.283;
   q.setFromEuler(e.set(0,rot,0));m4.compose(P.set(x,-.34+1.22*sc,z),q,S.set(sc,sc,sc));trunks.setMatrixAt(tc,m4);
   for(let b=0;b<3;b++){
    const ang=rot+b*2.094+(R()-.5)*.5,rad=.38+R()*.2,yy=.72+R()*.48,dir=new THREE.Vector3(Math.cos(ang)*.62,.78,Math.sin(ang)*.62).normalize();
    P.set(x+Math.cos(ang)*rad*sc,-.34+yy*sc,z+Math.sin(ang)*rad*sc);q.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
    m4.compose(P,q,S.set(sc,sc,sc));branches.setMatrixAt(bc++,m4);
   }
   for(let j=0;j<7;j++){
    const ring=j<4?j:j-4,ang=ring*Math.PI*.5+rot+(R()-.5)*.4,rr=j<4?.52:.22,yy=j<4?2.15+R()*.22:2.75+R()*.28;
    const ox=j<4?Math.cos(ang)*rr:(R()-.5)*.35,oz=j<4?Math.sin(ang)*rr:(R()-.5)*.35,size=j<4?.72+R()*.18:.58+R()*.2;
    q.setFromEuler(e.set((R()-.5)*.25,R()*6,(R()-.5)*.25));
    m4.compose(P.set(x+ox*sc,-.34+yy*sc,z+oz*sc),q,S.set(size*sc,size*sc,size*sc*.92));
    leaves.setMatrixAt(lc,m4);leaves.setColorAt(lc,hsl(.27+R()*.075,.42+R()*.18,.25+R()*.13));lc++;
   }
   tc++;
  }
  trunks.count=tc;branches.count=bc;leaves.count=lc;
  [trunks,branches,leaves].forEach(im=>{im.frustumCulled=false;scene.add(im)});
 };
 broad(56,14,26,.82,1.47);  // bosque cercano
 broad(30,28,48,1.5,2.7);   // bosque lejano, más grande, para dar profundidad

 // Pinos: cinturón entre el valle y las montañas
 const pines=(n,d0,d1,s0,s1)=>{
  const tr=new THREE.InstancedMesh(new THREE.CylinderGeometry(.07,.11,.55,6),mat(0x5b3d28),n),
   lo=new THREE.InstancedMesh(new THREE.ConeGeometry(.62,1.15,8),mat(0xffffff,{flatShading:true}),n),
   up=new THREE.InstancedMesh(new THREE.ConeGeometry(.46,.95,8),mat(0xffffff,{flatShading:true}),n);
  let k=0;
  for(let i=0;i<n*3&&k<n;i++){
   const a=R()*6.283,d=d0+R()*(d1-d0),x=Math.cos(a)*d,z=Math.sin(a)*d;if(nearLake(x,z,9))continue;
   const s=s0+R()*(s1-s0),hu=.33+R()*.04,lu=.2+R()*.1;q.setFromEuler(e.set(0,R()*6,0));
   const put=(im,y)=>{m4.compose(P.set(x,-.35+y*s,z),q,S.setScalar(s));im.setMatrixAt(k,m4)};
   put(tr,.27);put(lo,1.03);put(up,1.43);lo.setColorAt(k,hsl(hu,.5,lu));up.setColorAt(k,hsl(hu,.5,lu+.07));k++;
  }
  [tr,lo,up].forEach(im=>{im.count=k;im.frustumCulled=false;scene.add(im)});
 };
 pines(150,26,44,1.3,3);

 // Matorrales, rocas y matas de hierba
 const shrubs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),mat(0xffffff,{flatShading:true}),70),
  stones=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1,0),mat(0x77796d),40),
  tufts=new THREE.InstancedMesh(new THREE.ConeGeometry(.065,.36,5),mat(0xffffff,{flatShading:true}),300);
 for(let i=0;i<70;i++){const a=R()*6.283,d=10.5+R()*15,sc=.35+R()*.42;
  m4.compose(P.set(Math.cos(a)*d,-.22+sc*.25,Math.sin(a)*d),q.setFromEuler(e.set(R()*.15,R()*6,R()*.15)),S.set(sc*1.35,sc*.75,sc));
  shrubs.setMatrixAt(i,m4);shrubs.setColorAt(i,hsl(.25+R()*.1,.48,.2+R()*.13))}
 for(let i=0;i<40;i++){const a=R()*6.283,d=11+R()*16,sc=.14+R()*.38;
  m4.compose(P.set(Math.cos(a)*d,-.22+sc*.18,Math.sin(a)*d),q.setFromEuler(e.set(R()*.2,R()*6,R()*.2)),S.set(sc*1.35,sc*.72,sc));stones.setMatrixAt(i,m4)}
 for(let i=0;i<300;i++){const a=R()*6.283,d=7.5+R()*31,sc=.45+R()*.85;
  m4.compose(P.set(Math.cos(a)*d,-.12+sc*.16,Math.sin(a)*d),q.setFromEuler(e.set((R()-.5)*.24,R()*6,(R()-.5)*.24)),S.set(sc*.8,sc,sc*.8));
  tufts.setMatrixAt(i,m4);tufts.setColorAt(i,hsl(.23+R()*.13,.48,.24+R()*.17))}
 [shrubs,stones,tufts].forEach(im=>{im.frustumCulled=false;scene.add(im)});

 // Hierba alta (la de los encuentros salvajes) con balanceo
 const blade=new THREE.ConeGeometry(.05,.6,4),gm=mat(0xffffff,{flatShading:true});
 [[-8.2,-10],[9,-10.5],[-10,5],[10.5,6],[-4,-12],[5,12.2],[-11.5,-3],[11.8,-2]].forEach(([x,z],j)=>{
  const im=new THREE.InstancedMesh(blade,gm,40);
  for(let i=0;i<40;i++){const a=R()*6.283,d=Math.sqrt(R())*1.6,s=.7+R()*.8;
   m4.compose(P.set(Math.cos(a)*d,.3*s,Math.sin(a)*d),q.setFromEuler(e.set((R()-.5)*.3,0,(R()-.5)*.3)),S.set(1,s,1));
   im.setMatrixAt(i,m4);im.setColorAt(i,hsl(.28+R()*.07,.55,.32+R()*.15))}
  im.position.set(x,-.35,z);im.frustumCulled=false;scene.add(im);grass.push({im,ph:j});
 });

 // Flores
 const pal=[0xff5a5a,0xffd84a,0xffffff,0x7aa8ff,0xff8fd0],fl=new THREE.InstancedMesh(new THREE.SphereGeometry(.075,6,5),mat(0xffffff),120);
 let f=0;
 for(let i=0;i<600&&f<120;i++){const a=R()*6.283,d=9.5+R()*12,x=Math.cos(a)*d,z=Math.sin(a)*d;if(nearLake(x,z,8))continue;
  m4.compose(P.set(x,-.28,z),q.identity(),S.setScalar(.8+R()*.6));fl.setMatrixAt(f,m4);fl.setColorAt(f,tmp.set(pal[f%5]));f++}
 fl.count=f;fl.frustumCulled=false;scene.add(fl);

 // Emblema de arena (Poké Ball) bajo el tablero
 const ec=document.createElement('canvas');ec.width=ec.height=512;const x=ec.getContext('2d');
 x.fillStyle='rgba(227,53,13,.55)';x.beginPath();x.arc(256,256,250,Math.PI,2*Math.PI);x.fill();
 x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(256,256,250,0,Math.PI);x.fill();
 x.fillStyle='#1d2330';x.fillRect(0,244,512,24);x.lineWidth=10;x.strokeStyle='#fffbea';x.beginPath();x.arc(256,256,248,0,7);x.stroke();
 const et=new THREE.CanvasTexture(ec);et.colorSpace=THREE.SRGBColorSpace;
 const emblem=new THREE.Mesh(new THREE.PlaneGeometry(16.8,16.8),new THREE.MeshBasicMaterial({map:et,transparent:true,depthWrite:false}));
 emblem.rotation.x=-Math.PI/2;emblem.position.y=-.32;scene.add(emblem);

 // Pilares con Poké Balls flotantes
 const stone=mat(0x8d8f93),red=mat(0xe3350d,{roughness:.35,emissive:0x4a0a00}),wh=mat(0xf6f6f0,{roughness:.35}),blk=mat(0x1d2330);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sz],i)=>{
  const grp=new THREE.Group(),pl=new THREE.Mesh(new THREE.CylinderGeometry(.3,.38,1.1,8),stone),ball=new THREE.Group();
  pl.position.y=.55;pl.castShadow=true;
  const top=new THREE.Mesh(new THREE.SphereGeometry(.3,16,10,0,6.283,0,1.5708),red),bot=new THREE.Mesh(new THREE.SphereGeometry(.3,16,10,0,6.283,1.5708,1.5708),wh),
   belt=new THREE.Mesh(new THREE.TorusGeometry(.3,.035,6,20),blk),btn=new THREE.Mesh(new THREE.SphereGeometry(.07,8,6),wh);
  belt.rotation.x=Math.PI/2;btn.position.z=.3;ball.add(top,bot,belt,btn);ball.position.y=1.45;
  grp.add(pl,ball);grp.position.set(sx*6.1,-.35,sz*6.1);scene.add(grp);balls.push({ball,ph:i});
 });

 // Pétalos y nubes
 const n=80,pa=new Float32Array(n*3);
 for(let i=0;i<n;i++){pa[i*3]=(R()-.5)*44;pa[i*3+1]=.5+R()*9;pa[i*3+2]=(R()-.5)*44}
 petals=new THREE.Points(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(pa,3)),new THREE.PointsMaterial({color:0xffc4d6,size:.16,transparent:true,opacity:.85,depthWrite:false}));
 petals.frustumCulled=false;scene.add(petals);
 scene.children.forEach(o=>{if(o.isGroup&&o.children[0]?.material?.color?.getHex()===0xf4fbff)clouds.push(o)});

 // Pokémon salvajes: caminan por la pradera, se paran, se sientan y duermen (Snorlax)
 const tl=new THREE.TextureLoader().setCrossOrigin('anonymous'),zc=document.createElement('canvas');zc.width=zc.height=64;
 const zg=zc.getContext('2d');zg.font='bold 44px Arial';zg.fillStyle='#fff';zg.strokeStyle='#3b4cca';zg.lineWidth=5;zg.strokeText('z',20,46);zg.fillText('z',20,46);
 const zTex=new THREE.CanvasTexture(zc),plane=new THREE.PlaneGeometry(1,1).translate(0,.5,0);
 const free=(x,z)=>(Math.abs(x)>7.2||Math.abs(z)>7.2)&&Math.hypot(x,z)<19&&!nearLake(x,z,8.5);
 const pick=(w,rad)=>{for(let k=0;k<30;k++){const a=R()*6.283,d=2+R()*rad,x=w.x+Math.cos(a)*d,z=w.z+Math.sin(a)*d;
  let ok=free(x,z);for(let u=1;u<4;u++)ok=ok&&free(w.x+(x-w.x)*u/4,w.z+(z-w.z)*u/4);if(ok){w.tx=x;w.tz=z;return true}}return false};
 const next=w=>{const r=R();
  if(w.sleepy&&r<.5){w.s='sleep';w.t=8+R()*10}
  else if(r<.5&&pick(w,7))w.s='walk';
  else if(r<.75){w.s='sit';w.t=5+R()*7}
  else{w.s='idle';w.t=2+R()*3}};
 [25,133,143,1,4,7,39,54,52,179,447].forEach((id,i)=>{
  const t=tl.load('https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'+id+'.png');
  t.colorSpace=THREE.SRGBColorSpace;t.magFilter=t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;
  const sz=id===143?1.7:(id===39?.9:1.15),grp=new THREE.Group(),
   body=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map:t,transparent:true,alphaTest:.04,side:THREE.DoubleSide})),
   sh=new THREE.Mesh(new THREE.CircleGeometry(.3*sz,16),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.3,depthWrite:false})),
   zz=new THREE.Sprite(new THREE.SpriteMaterial({map:zTex,transparent:true,depthWrite:false}));
  sh.rotation.x=-Math.PI/2;sh.position.y=.012;zz.scale.set(.5,.5,1);zz.visible=false;body.scale.set(sz,sz,1);
  body.onBeforeRender=(r,s,c)=>{cam=c};grp.add(sh,body,zz);
  let x,z;do{const a=R()*6.283,d=8+R()*11;x=Math.cos(a)*d;z=Math.sin(a)*d}while(!free(x,z));
  const w={grp,body,zz,x,z,tx:x,tz:z,s:'idle',t:1+R()*4,sz,ph:i*1.7,face:1,sleepy:id===143};
  grp.position.set(x,-.33,z);scene.add(grp);wild.push(w);
 });
 requestAnimationFrame(tick);
}

let last=performance.now();
function tick(now){
 requestAnimationFrame(tick);const dt=Math.min(.1,(now-last)/1000),t=now/1000;last=now;
 clouds.forEach((c,i)=>{c.position.x+=dt*(.5+i*.12);if(c.position.x>48)c.position.x=-48});
 grass.forEach(({im,ph})=>{im.rotation.z=Math.sin(t*1.6+ph)*.035;im.rotation.x=Math.cos(t*1.3+ph)*.025});
 balls.forEach(({ball,ph})=>{ball.position.y=1.45+Math.sin(t*1.6+ph)*.07;ball.rotation.y=t*.7});
 for(const w of wild){
  let sx=1,sy=1,hop=0;
  if(w.s==='walk'){
   const dx=w.tx-w.x,dz=w.tz-w.z,d=Math.hypot(dx,dz);
   if(d<.15){w.s='idle';w.t=.5}else{w.x+=dx/d*.9*dt;w.z+=dz/d*.9*dt;
    if(cam){RX.set(1,0,0).applyQuaternion(cam.quaternion);w.face=(dx*RX.x+dz*RX.z)>0?-1:1}}
   hop=Math.abs(Math.sin(t*8+w.ph))*.1;sy=1+Math.sin(t*16+w.ph)*.04;
  }else{
   w.t-=dt;
   if(w.s==='idle')sy=1+Math.sin(t*2.5+w.ph)*.03;
   else if(w.s==='sit'){sy=.8;sx=1.07}
   else if(w.s==='sleep'){sy=.66+Math.sin(t*1.4+w.ph)*.02;sx=1.15}
  }
  if(w.t<=0&&w.s!=='walk'){w.t=1;
   const r=Math.random();
   if(w.sleepy&&r<.5){w.s='sleep';w.t=8+Math.random()*10}
   else if(r<.5){const a=Math.random()*6.283,d=2+Math.random()*7,x=w.x+Math.cos(a)*d,z=w.z+Math.sin(a)*d;
    if((Math.abs(x)>7.2||Math.abs(z)>7.2)&&Math.hypot(x,z)<19&&Math.hypot(x-17,z+13)>8.5&&Math.hypot((x+w.x)/2,(z+w.z)/2)>7.5){w.tx=x;w.tz=z;w.s='walk'}}
   else if(r<.75){w.s='sit';w.t=5+Math.random()*7}
   else{w.s='idle';w.t=2+Math.random()*3}
  }
  w.zz.visible=w.s==='sleep';
  if(w.zz.visible){const k=(t*.5+w.ph)%1;w.zz.position.set(.3*w.sz,w.sz*(.7+k*.6),0);w.zz.material.opacity=1-k}
  w.grp.position.set(w.x,-.33,w.z);w.body.position.y=hop;w.body.scale.set(w.sz*w.face*sx,w.sz*sy,1);
  if(cam)w.body.quaternion.copy(cam.quaternion);
 }
 if(petals){const a=petals.geometry.attributes.position;
  for(let i=0;i<a.count;i++){let x=a.getX(i)+dt*.6,y=a.getY(i)-dt*.4;const z=a.getZ(i)+Math.sin(t*.8+i)*dt*.5;if(y<-.2)y=9;if(x>22)x=-22;a.setXYZ(i,x,y,z)}
  a.needsUpdate=true}
}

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
