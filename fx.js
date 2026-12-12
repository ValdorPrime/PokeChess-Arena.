// fx.js · partículas, música y sonidos procedurales (WebAudio, sin archivos), pantalla completa y modo juego
const $=id=>document.getElementById(id);

/* Partículas doradas/neón flotando por toda la página */
if(!matchMedia('(prefers-reduced-motion:reduce)').matches){
 const cv=document.createElement('canvas');cv.id='fxcv';document.body.prepend(cv);
 const c=cv.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2),N=innerWidth<700?55:100,ps=[],cols=['255,214,120','255,138,61','255,62,165','139,92,246'];
 let W,H,px=0,py=0;const size=()=>{W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr};size();addEventListener('resize',size);
 for(let i=0;i<N;i++)ps.push({x:Math.random(),y:Math.random(),z:Math.random(),p:Math.random()*6.28});
 addEventListener('pointermove',e=>{px=e.clientX/innerWidth-.5;py=e.clientY/innerHeight-.5});
 const frame=t=>{requestAnimationFrame(frame);c.clearRect(0,0,W,H);c.globalCompositeOperation='lighter';
  for(const p of ps){p.y-=.00012*(.4+p.z);if(p.y<-.02){p.y=1.02;p.x=Math.random()}
   const x=((((p.x+Math.sin(t*.0004+p.p)*.012-px*.03*p.z)%1)+1)%1)*W,y=p.y*H-py*.03*p.z*H,r=(.6+p.z*2.2)*dpr*4,a=.25+.45*Math.abs(Math.sin(t*.001+p.p)),col=cols[(p.p*10|0)%4];
   const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.283);c.fill()}};
 requestAnimationFrame(frame);
}

/* Brillo que sigue al cursor dentro de los paneles */
document.addEventListener('pointermove',e=>{const p=e.target.closest?.('.panel,.hero');if(p){const r=p.getBoundingClientRect();p.style.setProperty('--mx',e.clientX-r.left+'px');p.style.setProperty('--my',e.clientY-r.top+'px')}});

/* Música original (chiptune de aventura, 132 bpm) + efectos, todo sintetizado en el navegador */
const AC=window.AudioContext||window.webkitAudioContext,D=.227,B=[48,43,45,41],mtof=m=>440*2**((m-69)/12);
const L=[72,0,76,0,79,76,72,0,71,0,74,0,79,74,71,0,69,0,72,0,76,72,69,0,69,72,77,0,76,72,69,0];
let ctx,master,nb,timer,step=0,nextT=0,on=localStorage.getItem('pc-sound')!=='0';
const tone=(t,f,d,type,v,f2)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(master);o.start(t);o.stop(t+d+.03)};
const noise=(t,d,v,hp)=>{const s=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();s.buffer=nb;f.type='highpass';f.frequency.value=hp;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f).connect(g).connect(master);s.start(t);s.stop(t+d+.02)};
const sched=()=>{if(!on)return;if(nextT<ctx.currentTime-.5)nextT=ctx.currentTime+.05;
 while(nextT<ctx.currentTime+.2){const s=step%32,i=s&7;
  if(L[s])tone(nextT,mtof(L[s]+((step>>5)&1?12:0)),D*1.5,'square',.06);
  if(i%2===0)tone(nextT,mtof(B[s>>3]+(i&2?12:0)),D*1.8,'triangle',.2);
  if(i===0||i===4)tone(nextT,140,.16,'sine',.45,40);
  if(i&1)noise(nextT,.04,.05,7000);
  nextT+=D;step++}};
const start=()=>{if(!AC)return;
 if(!ctx){ctx=new AC();master=ctx.createGain();master.connect(ctx.destination);
  nb=ctx.createBuffer(1,ctx.sampleRate*.2,ctx.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 master.gain.value=on?.22:0;ctx.resume();if(!timer){nextT=ctx.currentTime+.1;timer=setInterval(sched,50)}};
const sfx={move:()=>tone(ctx.currentTime,520,.09,'square',.12,780),cap:()=>{noise(ctx.currentTime,.18,.25,600);tone(ctx.currentTime,300,.2,'sawtooth',.12,90)},tick:()=>tone(ctx.currentTime,880,.04,'square',.05)};
const play=n=>{if(on&&ctx&&ctx.state==='running')sfx[n]()};
addEventListener('pointerdown',e=>{start();if(e.target.closest?.('.btn,.introenter,.tabs button'))play('tick')},true);
document.addEventListener('visibilitychange',()=>{if(!ctx)return;document.hidden?ctx.suspend():on&&ctx.resume()});
const hist=$('history');
if(hist)new MutationObserver(m=>{const n=m.flatMap(r=>[...r.addedNodes]).filter(x=>x.nodeType===1).at(-1);if(n)play(/x|captur/i.test(n.textContent)?'cap':'move')}).observe(hist,{childList:true});

/* Dock flotante: música y pantalla completa de la página */
const dock=document.createElement('div');dock.className='fxdock';
dock.innerHTML='<button id="fxSound" title="Música y sonidos" aria-label="Música y sonidos"></button><button id="fxFull" title="Pantalla completa" aria-label="Pantalla completa">⛶</button>';
document.body.append(dock);
const sb=$('fxSound'),fb=$('fxFull'),paint=()=>{sb.setAttribute('aria-pressed',on);sb.textContent=on?'🔊':'🔇'};paint();
sb.onclick=()=>{on=!on;localStorage.setItem('pc-sound',on?1:0);paint();on?start():master&&(master.gain.value=0)};
if(!document.fullscreenEnabled)fb.style.display='none';
fb.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});

/* Modo juego: el tablero ocupa toda la pantalla, con turno y relojes arriba (los avisos siguen funcionando) */
const bd=$('board3d');
if(bd){
 const b=document.createElement('button'),bar=document.createElement('div');let iv;
 b.className='fsbtn';b.title='Modo juego';b.textContent='⤢';
 bar.className='fsbar';bar.innerHTML='<b id="fsT"></b><span id="fsC"></span><button id="fsX">✕ Salir</button>';
 bd.append(b,bar);
 const set=v=>{bd.classList.toggle('isfs',v);document.body.classList.toggle('gamemode',v);
  if(v){if(document.fullscreenEnabled&&!document.fullscreenElement)document.documentElement.requestFullscreen().catch(()=>{});
   iv=setInterval(()=>{$('fsT').textContent=$('turn').textContent;$('fsC').textContent=$('wt').textContent+' · '+$('bt').textContent},400)}
  else{clearInterval(iv);if(document.fullscreenElement)document.exitFullscreen()}
  [60,350].forEach(ms=>setTimeout(()=>dispatchEvent(new Event('resize')),ms))};
 b.onclick=()=>set(true);$('fsX').onclick=()=>set(false);
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&bd.classList.contains('isfs'))set(false)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&bd.classList.contains('isfs'))set(false)});
}
