
import * as THREE from 'https://esm.sh/three@0.160.0';
import {enhance} from './scenery.js?v=forest-overhaul-2';
import {OrbitControls} from 'https://esm.sh/three@0.160.0/examples/jsm/controls/OrbitControls.js';
import {GLTFLoader} from 'https://esm.sh/three@0.160.0/examples/jsm/loaders/GLTFLoader.js';
import {Chess} from 'https://esm.sh/chess.js@1.4.0';
import Peer from 'https://esm.sh/peerjs@1.5.4';
const $=id=>document.getElementById(id);
const dex=[['Arceus',493],['Mewtwo',150],['Mew',151],['Lugia',249],['Ho-Oh',250],['Rayquaza',384],['Giratina',487],['Dialga',483],['Palkia',484],['Lucario',448],['Metagross',376],['Garchomp',445],['Tyranitar',248],['Dragonite',149],['Gengar',94],['Alakazam',65],['Scizor',212],['Greninja',658],['Zoroark',571],['Eevee',133],['Pikachu',25],['Umbreon',197],['Absol',359],['Snorlax',143],['Salamence',373],['Blaziken',257],['Empoleon',395],['Decidueye',724],['Corviknight',823],['Aegislash',681],['Registeel',379],['Bastiodon',411],['Houndoom',229],['Pawniard',624]];
const roles=[['k','Rey'],['q','Reina'],['r','Torre'],['b','Alfil'],['n','Caballo'],['p','Peón']];
const team={w:{k:493,q:150,r:379,b:65,n:448,p:133},b:{k:483,q:487,r:411,b:376,n:229,p:624}};
const chess=new Chess();let selected=null,moves=[],hist=[],last=[],busy=false,started=false,ended=false,clock={w:600,b:600},timer=null,active='w',rosterSide='w';
let onlineMode=false,localColor='w',peer=null,conn=null,playerName=localStorage.getItem('pokechess_name')||'',opponentName='Amigo',roomHost=false,roomReady=false;
let promotionPending=null,rematchAccepted=false,opponentRematchAccepted=false,leavingMatch=false,onlineSeconds=600;
const art=id=>'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/'+id+'.png',poke=id=>dex.find(x=>x[1]===+id)?.[0]||'Pokémon';
function picks(){for(const c of ['w','b']){const host=$('picks'+c);host.innerHTML='';for(const [r,label] of roles){const row=document.createElement('div');row.className='pick';const l=document.createElement('label');l.textContent=label;const s=document.createElement('select');for(const [n,id] of dex){const o=new Option(n,id,id===team[c][r],id===team[c][r]);s.add(o)}s.onchange=()=>team[c][r]=+s.value;row.append(l,s);host.append(row)}}}
function roster(){const el=$('roster');el.innerHTML='';for(const [r,label] of roles){const id=team[rosterSide][r],d=document.createElement('div');d.className='mon';d.innerHTML='<img src="'+art(id)+'"><div><b>'+poke(id)+'</b><small>'+label+'</small></div><em>'+r.toUpperCase()+'</em>';el.append(d)}$('tabw').classList.toggle('active',rosterSide==='w');$('tabb').classList.toggle('active',rosterSide==='b')}
$('tabw').onclick=()=>{rosterSide='w';roster()};$('tabb').onclick=()=>{rosterSide='b';roster()};picks();roster();
let scene,camera,renderer,orbit,ray,mouse,board,pieces,lights,texLoader,squares=[],down=null,spritePlanes=[],entrance=[],pieceMotion=[],sceneryMotion=[];
function init(){scene=new THREE.Scene();scene.background=new THREE.Color(0x8bc9e8);camera=new THREE.PerspectiveCamera(38,1,.1,160);camera.position.set(0,10.5,12.5);renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.shadowMap.enabled=true;$('board3d').prepend(renderer.domElement);orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.075;orbit.minDistance=7;orbit.maxDistance=24;orbit.maxPolarAngle=1.48;orbit.target.set(0,0,0);
// CIELO, SOL, NUBES Y PAISAJE
const sky=new THREE.Mesh(new THREE.SphereGeometry(95,32,20),new THREE.MeshBasicMaterial({color:0x78bce5,side:THREE.BackSide}));scene.add(sky);
const sunOrb=new THREE.Mesh(new THREE.SphereGeometry(2.1,24,24),new THREE.MeshBasicMaterial({color:0xfff1b0}));sunOrb.position.set(-18,23,-28);scene.add(sunOrb);
const sunGlow=new THREE.Mesh(new THREE.SphereGeometry(3.5,24,24),new THREE.MeshBasicMaterial({color:0xffe6a0,transparent:true,opacity:.12}));sunGlow.position.copy(sunOrb.position);scene.add(sunGlow);
const cloudMat=new THREE.MeshStandardMaterial({color:0xf4fbff,roughness:1});
for(const [cx,cy,cz,sc] of [[-17,13,-12,1],[13,16,-20,1.25],[20,11,4,.85],[-20,10,18,.8],[2,18,-30,1.1]]){const g=new THREE.Group();for(const [x,y,z,r] of [[0,0,0,1.5],[1.3,.2,0,1.15],[-1.2,.1,.1,1.05],[.2,.7,0,1.1]]){const m=new THREE.Mesh(new THREE.SphereGeometry(r*sc,16,12),cloudMat);m.position.set(x*sc,y*sc,z*sc);g.add(m)}g.position.set(cx,cy,cz);scene.add(g)}

function makeGroundTexture(base,colors,count){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,256,256);for(let i=0;i<count;i++){x.globalAlpha=.16+Math.random()*.28;x.fillStyle=colors[i%colors.length];x.beginPath();x.ellipse(Math.random()*256,Math.random()*256,1+Math.random()*4,1+Math.random()*3,Math.random()*3,0,Math.PI*2);x.fill()}x.globalAlpha=1;const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
const meadowTexture=makeGroundTexture('#426f3d',['#294f30','#6c9148','#9aab5c','#315d35'],1800);
const earthTexture=makeGroundTexture('#70472e',['#3e3027','#a17b54','#c09a6b'],900);
const foliageTexture=makeGroundTexture('#477b3e',['#244f32','#6c9b4c','#3c6d39','#8cae5c'],1200);

const grassMat=new THREE.MeshStandardMaterial({color:0xffffff,map:meadowTexture,roughness:1});
const dirtMat=new THREE.MeshStandardMaterial({color:0xffffff,map:earthTexture,roughness:1});
const earth=new THREE.Mesh(new THREE.BoxGeometry(25,.9,25),[dirtMat,dirtMat,grassMat,dirtMat,dirtMat,dirtMat]);earth.position.y=-.8;earth.receiveShadow=true;scene.add(earth);
// El campo se integra con un valle amplio: el suelo continúa más allá del antiguo borde cuadrado.
const valleyGround=new THREE.Mesh(new THREE.PlaneGeometry(180,180),new THREE.MeshStandardMaterial({color:0xffffff,map:meadowTexture,roughness:1}));
valleyGround.rotation.x=-Math.PI/2;valleyGround.position.y=-.345;valleyGround.receiveShadow=true;scene.add(valleyGround);
// Cordillera envolvente en varias capas para cerrar el horizonte desde cualquier giro de cámara.
const mountainMats=[0x526d70,0x647d7a,0x74877c,0x435f65].map(color=>new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
const snowMat=new THREE.MeshStandardMaterial({color:0xdce8e1,roughness:1,flatShading:true});
function peak(x,z,h,r,idx,snowy=false){
 const g=new THREE.Group();
 const body=new THREE.Mesh(new THREE.ConeGeometry(r,h,7,3),mountainMats[idx%mountainMats.length]);
 body.position.y=h/2-.38;body.rotation.y=idx*.73;body.castShadow=true;body.receiveShadow=true;g.add(body);
 if(snowy){const cap=new THREE.Mesh(new THREE.ConeGeometry(r*.34,h*.27,7,1),snowMat);cap.position.y=h*.83-.38;cap.rotation.y=body.rotation.y;g.add(cap)}
 g.position.set(x,-.36,z);scene.add(g);
}
[[-31,-29,12,9,0,true],[-20,-34,9,8,1,false],[-7,-37,13,10,2,true],[9,-36,10,9,0,true],[25,-31,13,10,1,true],[36,-20,9,8,2,false],[37,-2,12,9,0,true],[35,17,10,9,1,false],[24,31,14,11,2,true],[6,37,10,9,3,true],[-13,35,13,10,0,true],[-31,27,11,9,1,false],[-38,8,14,10,2,true],[-39,-13,9,8,3,false]].forEach(a=>peak(...a));
// Colinas bajas al pie de la cordillera para evitar un horizonte plano.
for(let i=0;i<28;i++){const ang=i/28*Math.PI*2,rad=25+(i%3)*2.8,h=3.2+(i%5)*.8,r=4.5+(i%4)*.7;peak(Math.cos(ang)*rad,Math.sin(ang)*rad,h,r,i%4,false)}
// Matorrales y vegetación repartidos por el valle, dejando libre el tablero.
const bushMat=[0x315d38,0x3e7040,0x557b43].map(color=>new THREE.MeshStandardMaterial({color,roughness:1}));
for(let i=0;i<46;i++){const ang=i*2.399,rad=10.5+(i%7)*1.65,g=new THREE.Group();for(let j=0;j<3;j++){const b=new THREE.Mesh(new THREE.IcosahedronGeometry(.42+(j%2)*.13,1),bushMat[(i+j)%bushMat.length]);b.position.set((j-1)*.32,.25+(j%2)*.12,(j%2)*.2);b.scale.y=.72;g.add(b)}g.position.set(Math.cos(ang)*rad,-.29,Math.sin(ang)*rad);g.rotation.y=ang;g.traverse(o=>{if(o.isMesh)o.material.map=foliageTexture});scene.add(g);sceneryMotion.push({obj:g,phase:i*.7,amount:.025})}

// Estratos y rocas visibles en los laterales del terreno
for(let i=0;i<13;i++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.25+Math.random()*.42,0),new THREE.MeshStandardMaterial({color:[0x78604b,0x594b40,0x92745a][i%3],roughness:1}));rock.position.set((i%2?12.48:-12.48),-1.12-(i%3)*.12,-8+(i*1.37)%16);rock.scale.set(1,.65,1.25);scene.add(rock)}

/* Lago lateral: queda fuera de las casillas y bajo el horizonte visual del tablero. */
const lake=new THREE.Group();lake.position.set(17,-.30,-13);scene.add(lake);
const shore=new THREE.Mesh(new THREE.CircleGeometry(5.1,48),new THREE.MeshStandardMaterial({color:0x92845d,roughness:1}));shore.rotation.x=-Math.PI/2;shore.scale.set(1.45,.76,1);shore.position.y=-.02;lake.add(shore);
const water=new THREE.Mesh(new THREE.CircleGeometry(4.55,64),new THREE.MeshStandardMaterial({color:0x3c9eb5,roughness:.18,metalness:.12,transparent:true,opacity:.92}));water.rotation.x=-Math.PI/2;water.scale.set(1.45,.76,1);water.position.y=.025;lake.add(water);
for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(.5+i*.65,.54+i*.65,48),new THREE.MeshBasicMaterial({color:0xc3f5e9,transparent:true,opacity:.24,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(-1+i*.75,.05,.2-i*.2);lake.add(ring);sceneryMotion.push({obj:ring,phase:i*.8,ripple:true})}
const lakeStone=new THREE.MeshStandardMaterial({color:0x817b68,roughness:1});
for(let i=0;i<18;i++){const a=i/18*Math.PI*2,r=4.9+(i%3)*.2,stone=new THREE.Mesh(new THREE.DodecahedronGeometry(.22+(i%3)*.09,0),lakeStone);stone.position.set(Math.cos(a)*r,.10,Math.sin(a)*r*.75);stone.scale.set(1,.65,1.2);lake.add(stone)}
const reedMat=new THREE.MeshStandardMaterial({color:0x78964b,roughness:1});
for(let i=0;i<8;i++){const a=i/8*Math.PI*2,reed=new THREE.Group();for(let j=0;j<3;j++){const stem=new THREE.Mesh(new THREE.CylinderGeometry(.02,.04,.65+(j%2)*.18,5),reedMat);stem.position.set((j-1)*.11,.32,0);reed.add(stem)}reed.position.set(Math.cos(a)*5,.04,Math.sin(a)*3.8);lake.add(reed);sceneryMotion.push({obj:reed,phase:i*.6,amount:.045})}

// Árboles 3D reales con texturas PBR (modelo CC0, cargado una sola vez y reutilizado)
const forestLoader=new GLTFLoader();
const treeAsset='https://cdn.mint.gg/owned-artifacts/990416c65dd2430aee149db535a9c55a7fb4b81c2d9ef92d9348468ba43c023e';
forestLoader.load(treeAsset,gltf=>{
 const source=gltf.scene;
 const placements=[[-9,-8,2.8],[-8,7,2.5],[9,-8,2.7],[9,7,2.6],[-12,0,2.2],[12,0,2.2]];
 placements.forEach(([x,z,scale],i)=>{const tree=source.clone(true);tree.position.set(x,-.12,z);tree.scale.setScalar(scale);tree.rotation.y=i*1.17;tree.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.material){o.material=o.material.clone();o.material.roughness=Math.max(.72,o.material.roughness??.8)}}});scene.add(tree);sceneryMotion.push({obj:tree,phase:i*1.2,amount:.018})});
},undefined,err=>console.warn('No se pudo cargar el modelo 3D del árbol:',err));
scene.add(new THREE.HemisphereLight(0xcceaff,0x293448,2));let sun=new THREE.DirectionalLight(0xfff2d6,3);sun.position.set(-4,10,6);sun.castShadow=true;scene.add(sun);let glow=new THREE.PointLight(0x3bcfff,28,18);glow.position.set(5,5,-5);scene.add(glow);// Se elimina el plano gris oscuro: el terreno natural es el suelo visible.
board=new THREE.Group();pieces=new THREE.Group();lights=new THREE.Group();scene.add(board,pieces,lights);let base=new THREE.Mesh(new THREE.BoxGeometry(8.55,.48,8.55),new THREE.MeshStandardMaterial({color:0x493c2d,metalness:.18,roughness:.72}));base.position.y=-.17;base.castShadow=true;board.add(base);for(let r=0;r<8;r++)for(let c=0;c<8;c++){let sq=new THREE.Mesh(new THREE.BoxGeometry(1,.08,1),new THREE.MeshStandardMaterial({color:(r+c)%2?0x27313b:0xf1f0e8,roughness:.88}));sq.position.set(c-3.5,.05,r-3.5);sq.userData.square=String.fromCharCode(97+c)+(8-r);board.add(sq);squares.push(sq)}texLoader=new THREE.TextureLoader();texLoader.setCrossOrigin('anonymous');ray=new THREE.Raycaster();mouse=new THREE.Vector2();renderer.domElement.addEventListener('pointerdown',e=>down={x:e.clientX,y:e.clientY});renderer.domElement.addEventListener('pointerup',e=>{if(!down||Math.hypot(e.clientX-down.x,e.clientY-down.y)>7){down=null;return}down=null;clickBoard(e)});new ResizeObserver(resize).observe($('board3d'));resize();enhance(scene);animate()}
function resize(){if(!renderer)return;let el=$('board3d');camera.aspect=el.clientWidth/el.clientHeight;camera.updateProjectionMatrix();renderer.setSize(el.clientWidth,el.clientHeight,false)}
function animate(){requestAnimationFrame(animate);orbit.update();const now=performance.now();for(const s of spritePlanes)s.quaternion.copy(camera.quaternion);for(const a of entrance){const t=Math.max(0,Math.min(1,(now-a.start)/460));if(t>=0){const e=1-Math.pow(1-t,3);a.mesh.position.y=.52+(1-e)*.95;a.mesh.scale.setScalar(Math.max(.001,Math.sin(Math.min(1,t)*Math.PI/2)));if(t===1)a.done=true}}entrance=entrance.filter(a=>!a.done);for(const m of pieceMotion){const t=Math.min(1,(now-m.start)/m.duration),e=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;m.mesh.position.x=m.fromX+(m.toX-m.fromX)*e;m.mesh.position.z=m.fromZ+(m.toZ-m.fromZ)*e;m.mesh.position.y=.52+Math.sin(Math.PI*t)*.24;if(t>=1)m.done=true}pieceMotion=pieceMotion.filter(m=>!m.done);for(const f of sceneryMotion){if(f.ripple){const t=(now*.00035+f.phase)%1;f.obj.scale.setScalar(.75+t*.9);f.obj.material.opacity=.22*(1-t)}else f.obj.rotation.z=Math.sin(now*.0008+f.phase)*f.amount}renderer.render(scene,camera)}
function clear(g){while(g.children.length){let o=g.children.pop();o.geometry?.dispose();if(o.material){if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose()}}}
function pos(s){return [s.charCodeAt(0)-97-3.5,8-Number(s[1])-3.5]}
function highlight(s,color,opacity){let [x,z]=pos(s),m=new THREE.Mesh(new THREE.BoxGeometry(.99,.012,.99),new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}));m.position.set(x,.105,z);lights.add(m)}
function paintLights(){clear(lights);if(selected)highlight(selected,0xffd34f,.92);for(const m of moves){highlight(m.to,chess.get(m.to)?0xff8b32:0x42ff9b,.78)}for(const s of last)highlight(s,0x65cfff,.20)}
function draw(animateIn=false){clear(pieces);spritePlanes=[];entrance=[];pieceMotion=[];const b=chess.board();let order=0;b.forEach((row,r)=>row.forEach((p,c)=>{if(!p)return;let s=String.fromCharCode(97+c)+(8-r),[x,z]=pos(s),id=team[p.color][p.type],t=texLoader.load(art(id));t.colorSpace=THREE.SRGBColorSpace;t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.generateMipmaps=false;let mat=new THREE.MeshBasicMaterial({map:t,transparent:true,side:THREE.DoubleSide,depthWrite:false,alphaTest:.04}),mesh=new THREE.Mesh(new THREE.PlaneGeometry(.86,.86),mat);let moving=!animateIn&&last.length===2&&s===last[1],from=moving?pos(last[0]):[x,z];mesh.position.set(from[0],animateIn?1.5:.52,from[1]);mesh.userData.square=s;pieces.add(mesh);spritePlanes.push(mesh);if(animateIn){mesh.scale.setScalar(.001);entrance.push({mesh,start:performance.now()+order*34,done:false});order++}else if(moving){pieceMotion.push({mesh,fromX:from[0],fromZ:from[1],toX:x,toZ:z,start:performance.now(),duration:650,done:false})}let sh=new THREE.Mesh(new THREE.CircleGeometry(.27,20),new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:.28}));sh.rotation.x=-Math.PI/2;sh.position.set(x,.096,z);pieces.add(sh)}));paintLights();ui()}
function clickBoard(e){if(!started||ended||busy||chess.turn()!==(onlineMode?localColor:'w'))return;let r=renderer.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(mouse,camera);let hit=ray.intersectObjects(squares,false)[0];if(!hit)return;let s=hit.object.userData.square,p=chess.get(s),mine=onlineMode?localColor:'w';if(selected&&moves.some(m=>m.to===s)){move(selected,s);return}if(p?.color===mine){selected=s;moves=chess.moves({square:s,verbose:true});$('tip').textContent=moves.length?'Las casillas iluminadas son movimientos legales.':'Esta pieza no tiene movimientos legales.'}else{selected=null;moves=[]}paintLights()}
function move(from,to){const p=chess.get(from);if(p&&p.type==='p'&&(to[1]==='8'||to[1]==='1')){promotionPending={from,to};$('promotionChoice').value='q';$('promotionModal').classList.remove('hide');return}completeMove(from,to,'q')}
function completeMove(from,to,promotion){let m=chess.move({from,to,promotion});if(!m)return;promotionPending=null;$('promotionModal').classList.add('hide');hist.push(m);last=[m.from,m.to];selected=null;moves=[];draw();finish();if(onlineMode){if(roomHost){sendRoomState()}else if(conn){conn.send({type:'move',from,to,promotion})}if(!ended)startClock(chess.turn());return}if(!ended){startClock('b');setTimeout(cpu,430)}}
$('cancelPromotion').onclick=()=>{$('promotionModal').classList.add('hide');promotionPending=null};
$('confirmPromotion').onclick=()=>{if(!promotionPending)return;const p=promotionPending;completeMove(p.from,p.to,$('promotionChoice').value)};
function cpu(){if(ended||onlineMode)return;busy=true;let ms=chess.moves({verbose:true}),m;if($('difficulty').value==='easy'||Math.random()<($('difficulty').value==='normal'?.28:.06))m=ms[Math.floor(Math.random()*ms.length)];else{let v={p:100,n:320,b:330,r:500,q:900,k:20000};ms.sort((a,b)=>((b.captured?v[b.captured]*1.2:0)+(b.san.includes('#')?99999:0)+(b.san.includes('+')?40:0)+Math.random()*10)-((a.captured?v[a.captured]*1.2:0)+(a.san.includes('#')?99999:0)+(a.san.includes('+')?40:0)+Math.random()*10));m=ms[0]}let done=chess.move({from:m.from,to:m.to,promotion:'q'});hist.push(done);last=[done.from,done.to];busy=false;draw();finish();if(!ended)startClock('w');$('tip').textContent=chess.isCheck()?'¡Jaque! Protege a tu rey.':'Piensa tu siguiente movimiento.'}
function ui(){$('turn').textContent=ended?$('status').textContent:onlineMode?(chess.turn()===localColor?'Tu turno · '+playerName:'Turno de '+opponentName):chess.turn()==='w'?'Tu turno · Blancas':'Turno de la CPU';$('status').textContent=ended?$('status').textContent:chess.isCheck()?'⚠ Jaque':onlineMode?'● Turno de '+(chess.turn()==='w'?(roomHost?playerName:opponentName):(roomHost?opponentName:playerName)):chess.turn()==='w'?'● Tu turno':'● CPU pensando';let hs=chess.history();$('history').innerHTML=hs.length?hs.reduce((a,m,i)=>a+(i%2===0?'<div><span>'+(Math.floor(i/2)+1)+'.</span><b>'+m+'</b>':'<b>'+m+'</b></div>'),''):'<p class="muted">Sin movimientos todavía.</p>';clocks()}
function finish(){if(chess.isGameOver()){ended=true;stopClock();let reason=chess.isCheckmate()?'Jaque mate':chess.isStalemate()?'Tablas por ahogado':chess.isThreefoldRepetition()?'Tablas por repetición':chess.isInsufficientMaterial()?'Tablas por material insuficiente':'Partida terminada · Empate';let winner=chess.isCheckmate()?(chess.turn()==='w'?'b':'w'):null;showGameEnd(reason,winner);ui();if(onlineMode&&roomHost)sendRoomState()}}
function showGameEnd(reason,winner){$('endTitle').textContent=winner?(onlineMode?(winner===localColor?'¡Victoria!':'Derrota'):(winner==='w'?'¡Ganaron las blancas!':'¡Ganaron las negras!')):'Partida terminada';$('endReason').textContent=reason+(winner&&onlineMode?' · Ganador: '+(winner==='w'?(roomHost?playerName:opponentName):(roomHost?opponentName:playerName)):'');$('rematchInfo').textContent=onlineMode?'¿Quieren jugar otra partida? Ambos deben aceptar.':'¿Quieres iniciar otra partida?';$('rematchBtn').textContent=onlineMode?'↻ Proponer revancha':'↻ Jugar de nuevo';$('endModal').classList.remove('hide');rematchAccepted=false;opponentRematchAccepted=false}
$('rematchBtn').onclick=()=>{if(!onlineMode){$('endModal').classList.add('hide');newGame();return}if(rematchAccepted)return;rematchAccepted=true;$('rematchBtn').disabled=true;$('rematchInfo').textContent='Has aceptado. Esperando que '+opponentName+' también acepte…';if(conn)conn.send({type:'rematch_accept'});if(roomHost&&opponentRematchAccepted)startOnlineRematch()};
$('exitMatchBtn').onclick=()=>{leavingMatch=true;onlineMode=false;closePeer();$('endModal').classList.add('hide');$('promotionModal').classList.add('hide');$('difficulty').disabled=false;$('difficulty').style.display='';$('multiplayer').classList.remove('hide');$('multiplayer').style.display='';$('choose').classList.remove('hide');$('choose').style.display='';$('choose').textContent='Elegir Pokémon / Nueva partida';$('status').textContent='Has salido de la partida';$('tip').textContent='Puedes iniciar una nueva partida o invitar a un amigo.';leavingMatch=false};
function fmt(n){return Math.floor(n/60)+':'+String(n%60).padStart(2,'0')}
function clocks(){$('wt').textContent=fmt(clock.w);$('bt').textContent=fmt(clock.b);$('wc').classList.toggle('active',started&&!ended&&active==='w');$('bc').classList.toggle('active',started&&!ended&&active==='b')}
function stopClock(){if(timer)clearInterval(timer);timer=null}
function startClock(c){stopClock();active=c;timer=setInterval(()=>{clock[c]=Math.max(0,clock[c]-1);clocks();if(!clock[c]){ended=true;stopClock();const winner=c==='w'?'b':'w';showGameEnd('Tiempo agotado',winner);$('status').textContent='Tiempo agotado';ui();if(onlineMode){if(roomHost)sendRoomState();else if(conn)conn.send({type:'timeout',color:c})}}},1000);clocks()}
function newGame(){onlineMode=false;$('wc').querySelector('small').textContent='BLANCAS';$('bc').querySelector('small').textContent='CPU';$('difficulty').style.display='';$('choose').style.display='';$('multiplayer').style.display='';stopClock();chess.reset();hist=[];last=[];selected=null;moves=[];busy=false;ended=false;started=true;let t=+$('limit').value;clock={w:t,b:t};$('setup').classList.add('hide');roster();draw(true);startClock('w');$('tip').textContent='Controla el centro y protege a tu rey. ¡Buena partida!'}
$('start').onclick=()=>{if(onlineMode){if(mpSelecting)confirmOnlineSelection();else $('status').textContent='Esperando a que ambos jugadores estén listos…';}else newGame()};$('setupOnline').onclick=()=>{ $('setup').classList.add('hide');openOnline() };
$('choose').onclick=()=>{onlineMode=false;localColor='w';closePeer();$('difficulty').disabled=false;$('difficulty').style.display='';$('choose').classList.remove('hide');$('choose').style.display='';$('multiplayer').classList.remove('hide');$('multiplayer').style.display='';$('wc').querySelector('small').textContent='BLANCAS';$('bc').querySelector('small').textContent='CPU';stopClock();$('setup').classList.remove('hide');picks()};$('center').onclick=()=>{camera.position.set(0,10.5,12.5);orbit.target.set(0,0,0);orbit.update()};
$('enterArena').onclick=()=>{$('intro').classList.add('hide');if(new URLSearchParams(location.search).has('join'))openOnline()};
init();draw();ui();

// MULTIJUGADOR P2P: sala de espera -> selección individual -> inicio sincronizado.
let mpSelecting=false,mpLocalConfirmed=false,mpGuestSelection=null,mpHostSelection=null,mpStarted=false;
function openOnline(){
 $('onlineModal').classList.remove('hide');
 $('playerName').value=playerName;
 const room=new URLSearchParams(location.search).get('join');
 $('joinRoom').style.display=room?'block':'none';
 $('joinRoom').textContent=room?'↗ Unirme a la partida':'↗ Unirme a una sala';
 $('roomInfo').classList.add('hide');
 $('joinInfo').textContent=room?'Tienes una invitación. Escribe tu nombre y pulsa «Unirme a la partida».':'Crea una sala o únete mediante el enlace de tu amigo.';
}
function closePeer(){try{conn?.close()}catch(e){}try{peer?.destroy()}catch(e){}conn=null;peer=null;roomReady=false;mpSelecting=false;mpStarted=false;if(typeof roomCreated!=='undefined')roomCreated=false;if(typeof hostRoomId!=='undefined')hostRoomId=null;if(typeof reconnectingRoom!=='undefined')reconnectingRoom=false}
function getPlayerName(){const n=$('playerName').value.trim().replace(/[^a-zA-Z0-9 _.-]/g,'').slice(0,18);if(n.length<2){$('joinInfo').textContent='Escribe un nombre de al menos 2 caracteres.';return ''}playerName=n;localStorage.setItem('pokechess_name',n);return n}
function showRoomLink(id){const link=location.origin+location.pathname+'?join='+encodeURIComponent(id);$('roomInfo').classList.remove('hide');$('roomInfo').innerHTML='<b>✦ Sala creada · Esperando a tu amigo</b><div class="roomlink">'+link+'</div><button class="btn primary" id="copyRoom" style="width:100%;margin-top:10px">Copiar enlace de invitación</button>';$('copyRoom').onclick=async()=>{try{await navigator.clipboard.writeText(link);$('copyRoom').textContent='✓ Enlace copiado'}catch(e){$('joinInfo').textContent='Mantén pulsado el enlace para copiar el enlace de invitación.'}}}
function showOnlineSelection(){
 if(mpSelecting||mpStarted)return;
 mpSelecting=true;mpLocalConfirmed=false;
 $('multiplayer').classList.add('hide');
 $('onlineModal').classList.add('hide');
 $('setup').classList.remove('hide');
 $('setup').querySelector('h2').textContent='Elige tus Pokémon';
 $('setup').querySelector(':scope > p').textContent='Selecciona las seis piezas de tu bando. La partida comenzará cuando ambos confirmen.';
 $('picksw').closest('.team').classList.toggle('mp-hidden',localColor!=='w');
 $('picksb').closest('.team').classList.toggle('mp-hidden',localColor!=='b');
 $('setupOnline').classList.add('hide');
 $('setupOnline').style.display='none';
 $('start').textContent='Empezar partida →';
 $('start').disabled=false;
 $('status').textContent='Elige tus Pokémon · '+(localColor==='w'?'Blancas':'Negras');
 $('tip').textContent='Solo eliges las piezas de tu color. Esperarás aquí hasta que el otro jugador confirme.';
 picks();
}
function resetSelectionView(){
 $('picksw').closest('.team').classList.remove('mp-hidden');
 $('picksb').closest('.team').classList.remove('mp-hidden');
 $('setupOnline').classList.remove('hide');
 $('setupOnline').style.display='';
 $('multiplayer').style.display='';
 $('setup').querySelector('h2').textContent='Configura tus equipos';
 $('setup').querySelector(':scope > p').textContent='Personaliza las seis piezas de ambos bandos antes de comenzar.';
 $('start').textContent='Comenzar partida →';
 $('start').disabled=false;
}
function teamCopy(){return {w:{...team.w},b:{...team.b}}}
function confirmOnlineSelection(){
 if(!mpSelecting||mpLocalConfirmed)return;
 mpLocalConfirmed=true;
 $('start').disabled=true;
 $('start').textContent='✓ Selección confirmada';
 $('status').textContent='Selección confirmada · Esperando al rival';
 $('tip').textContent='Tu selección está lista. La partida empezará cuando ambos jugadores confirmen.';
 if(roomHost){
  mpHostSelection={...team.w};
  if(conn)conn.send({type:'host_selection',team:mpHostSelection});
  maybeStartOnlineMatch();
 }else if(conn){
  conn.send({type:'guest_selection',team:{...team.b}});
 }
}
function maybeStartOnlineMatch(){
 if(!roomHost||!mpLocalConfirmed||!mpGuestSelection||mpStarted)return;
 const teams={w:mpHostSelection,b:mpGuestSelection};
 const seconds=+$('limit').value||600;
 mpStarted=true;
 if(conn)conn.send({type:'match_start',teams,seconds,hostName:playerName,guestName:opponentName});
 launchOnlineMatch(teams,seconds,'w');
}
function launchOnlineMatch(teams,seconds,color){
 team.w={...teams.w};team.b={...teams.b};
 onlineMode=true;localColor=color;roomHost=color==='w';mpStarted=true;onlineSeconds=seconds;mpSelecting=false;
 stopClock();chess.reset();hist=[];last=[];selected=null;moves=[];busy=false;ended=false;started=true;
 clock={w:seconds,b:seconds};active='w';
 resetSelectionView();
 $('setup').classList.add('hide');$('onlineModal').classList.add('hide');
 $('difficulty').disabled=true;$('difficulty').style.display='none';$('choose').classList.add('hide');$('choose').style.display='none';$('multiplayer').classList.add('hide');$('multiplayer').style.display='none';
 $('wc').querySelector('small').textContent=color==='w'?playerName:opponentName;
 $('bc').querySelector('small').textContent=color==='b'?playerName:opponentName;
 $('turn').textContent=playerName+' vs '+opponentName;
 $('setupOnline').style.display='none';
 $('multiplayer').style.display='none';
 $('endModal').classList.add('hide');
 $('rematchBtn').disabled=false;
 ui();
 $('status').textContent='Partida online · '+(color==='w'?'Juegas con blancas':'Juegas con negras');
 $('tip').textContent='La partida está sincronizada. Espera tu turno para mover.';
 roster();draw(true);startClock(chess.turn());
}
function bindRoomConnection(c,isHost){
 conn=c;roomHost=isHost;
 c.on('open',()=>{if(isHost){roomReady=true;$('status').textContent='Amigo conectado · Preparando selección';}else{$('joinInfo').textContent='Conexión establecida. Esperando al anfitrión…';c.send({type:'hello',name:playerName})}});
 c.on('data',msg=>{
  if(!msg||typeof msg!=='object')return;
  if(!isHost&&msg.type==='room_full'){
   $('joinInfo').textContent='Sala completa. El anfitrión ya está jugando con otro rival.';
   $('status').textContent='Sala completa';
   try{c.close()}catch(e){}
   return;
  }
  if(isHost&&msg.type==='hello'){
   opponentName=String(msg.name||'Amigo').slice(0,18);
   $('status').textContent=opponentName+' conectado · Elijan sus Pokémon';
   $('joinInfo').textContent='¡'+opponentName+' se conectó! Ahora ambos elegirán sus piezas.';
   if(conn)conn.send({type:'begin_selection',hostName:playerName});
   showOnlineSelection();
  }else if(isHost&&msg.type==='guest_selection'&&msg.team&&typeof msg.team==='object'){
   mpGuestSelection={};for(const [r] of roles){const id=Number(msg.team[r]);if(dex.some(x=>x[1]===id))mpGuestSelection[r]=id}
   if(Object.keys(mpGuestSelection).length===6){$('tip').textContent=opponentName+' confirmó su equipo. '+(mpLocalConfirmed?'Iniciando partida…':'Confirma tu selección para comenzar.');maybeStartOnlineMatch()}
  }else if(!isHost&&msg.type==='begin_selection'){
   opponentName=String(msg.hostName||'Anfitrión').slice(0,18);
   $('joinInfo').textContent='¡Conectado con '+opponentName+'! Elige tus Pokémon.';
   showOnlineSelection();
  }else if(!isHost&&msg.type==='host_selection'&&msg.team&&typeof msg.team==='object'){
   mpHostSelection={};for(const [r] of roles){const id=Number(msg.team[r]);if(dex.some(x=>x[1]===id))mpHostSelection[r]=id}
  }else if(!isHost&&msg.type==='match_start'&&msg.teams){
   launchOnlineMatch(msg.teams,Number(msg.seconds)||600,'b');
  }else if(isHost&&msg.type==='move'&&typeof msg.from==='string'&&typeof msg.to==='string'&&chess.turn()==='b'&&!ended){
   const m=chess.move({from:msg.from,to:msg.to,promotion:['q','r','b','n'].includes(msg.promotion)?msg.promotion:'q'});if(m){hist.push(m);last=[m.from,m.to];draw();finish();if(!ended)startClock('w');sendRoomState()}
  }else if(isHost&&msg.type==='rematch_accept'){
   opponentRematchAccepted=true;$('rematchInfo').textContent=rematchAccepted?'Ambos aceptaron. Preparando la revancha…':opponentName+' aceptó. ¿Quieres jugar otra vez?';if(rematchAccepted)startOnlineRematch();
  }else if(isHost&&msg.type==='timeout'&&msg.color===active&&!ended){ended=true;stopClock();showGameEnd('Tiempo agotado',msg.color==='w'?'b':'w');$('status').textContent='Tiempo agotado';sendRoomState();
  }else if(!isHost&&msg.type==='rematch_accept'){
   opponentRematchAccepted=true;$('rematchInfo').textContent=rematchAccepted?'Ambos aceptaron. Esperando inicio del anfitrión…':opponentName+' aceptó la revancha. Pulsa «Proponer revancha» para aceptar tú también.';
  }else if(!isHost&&msg.type==='rematch_selection'){
   stopClock();ended=true;started=false;mpSelecting=false;mpLocalConfirmed=false;mpGuestSelection=null;mpHostSelection=null;mpStarted=false;rematchAccepted=false;opponentRematchAccepted=false;$('rematchBtn').disabled=false;$('endModal').classList.add('hide');showOnlineSelection();
  }else if(!isHost&&msg.type==='state'&&typeof msg.fen==='string'){
   try{chess.load(msg.fen);hist=Array.isArray(msg.history)?msg.history:[];last=Array.isArray(msg.last)?msg.last:[];clock=msg.clock||clock;ended=!!msg.ended;opponentName=String(localColor==='b'?(msg.hostName||opponentName):(msg.guestName||opponentName)).slice(0,18);$('wc').querySelector('small').textContent=localColor==='w'?playerName:opponentName;$('bc').querySelector('small').textContent=localColor==='b'?playerName:opponentName;$('status').textContent=ended?'Partida terminada':'Contra '+opponentName;draw();if(ended){stopClock();showGameEnd(chess.isCheckmate()?'Jaque mate':chess.isStalemate()?'Tablas por ahogado':'Partida terminada',chess.isCheckmate()?(chess.turn()==='w'?'b':'w'):null)}else startClock(chess.turn())}catch(e){$('tip').textContent='No se pudo sincronizar el tablero.'}
  }
 });
 c.on('close',()=>{if(conn===c)conn=null;if(isHost){$('status').textContent='Rival desconectado';$('tip').textContent='El rival se desconectó. La sala puede recibir a otro jugador.';}else{$('status').textContent='Desconectado';}stopClock()});
 c.on('error',e=>{$('joinInfo').textContent='Error de conexión: '+(e.type||'intenta de nuevo')});
}
function sendRoomState(){if(conn&&roomHost)conn.send({type:'state',fen:chess.fen(),history:chess.history(),last,clock,active,ended,hostName:playerName,guestName:opponentName})}
function startOnlineRematch(){if(!onlineMode||!roomHost||!conn)return;stopClock();ended=true;started=false;mpSelecting=false;mpLocalConfirmed=false;mpGuestSelection=null;mpHostSelection=null;mpStarted=false;rematchAccepted=false;opponentRematchAccepted=false;$('rematchBtn').disabled=false;$('endModal').classList.add('hide');conn.send({type:'rematch_selection'});showOnlineSelection()}
$('multiplayer').onclick=openOnline;
$('closeOnline').onclick=()=>{$('onlineModal').classList.add('hide')};
let roomCreated=false,reconnectingRoom=false,hostRoomId=null;
function reconnectHostRoom(){
 if(!peer||peer.destroyed||!peer.disconnected||reconnectingRoom)return;
 reconnectingRoom=true;
 $('joinInfo').textContent='Recuperando la conexión de la sala… No cierres esta pestaña.';
 try{peer.reconnect()}catch(e){reconnectingRoom=false}
 setTimeout(()=>{reconnectingRoom=false;if(peer&&!peer.destroyed&&peer.disconnected&&document.visibilityState==='visible')reconnectHostRoom()},3500);
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&roomCreated&&peer?.disconnected)reconnectHostRoom()});
window.addEventListener('pageshow',()=>{if(roomCreated&&peer?.disconnected)reconnectHostRoom()});
$('createRoom').onclick=()=>{
 const n=getPlayerName();if(!n)return;closePeer();roomCreated=false;hostRoomId=null;roomHost=true;onlineMode=true;localColor='w';mpHostSelection=null;mpGuestSelection=null;mpStarted=false;
 $('joinInfo').textContent='Creando sala…';
 peer=new Peer();
 peer.on('open',id=>{
  roomCreated=true;hostRoomId=id;reconnectingRoom=false;
  $('onlineModal').classList.remove('hide');$('status').textContent='Sala creada · Esperando rival';showRoomLink(id);
  $('joinInfo').textContent='Sala activa. Puedes cambiar a WhatsApp para compartir el enlace; al volver, la conexión se recuperará si el navegador la suspendió.';
 });
 peer.on('disconnected',()=>{if(roomCreated){$('joinInfo').textContent='Conexión temporalmente pausada. Volviendo a conectar con la sala…';if(document.visibilityState==='visible')setTimeout(reconnectHostRoom,900)}});
 peer.on('connection',c=>{
  if(conn){c.on('open',()=>{c.send({type:'room_full'});setTimeout(()=>{try{c.close()}catch(e){}},350)});return;}
  bindRoomConnection(c,true);
 });
 peer.on('error',e=>{
  if(roomCreated){
   $('joinInfo').textContent='La sala ya se había creado. Recuperando conexión…';
   if(peer?.disconnected)reconnectHostRoom();
  }else $('joinInfo').textContent='No se pudo crear la sala ('+(e.type||'error')+'). Inténtalo otra vez.';
 });
};
$('joinRoom').onclick=()=>{
 const n=getPlayerName();if(!n)return;const room=new URLSearchParams(location.search).get('join');if(!room){$('joinInfo').textContent='Abre el enlace de invitación que te compartió tu amigo.';return}
 closePeer();roomHost=false;onlineMode=true;localColor='b';$('joinInfo').textContent='Conectando con la sala…';peer=new Peer();
 peer.on('open',()=>{const c=peer.connect(room,{reliable:true});bindRoomConnection(c,false)});
 peer.on('error',e=>{$('joinInfo').textContent='No se pudo conectar ('+(e.type||'error')+'). Comprueba que el anfitrión siga en la sala.'});
};
