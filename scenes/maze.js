/* Сцена: лабиринт в стиле Minecraft. openMaze(onWin) — вызывается из миссии. */
(function(){
let CW=17,CH=11;
let root,cv,g,hudH,msgEl,raf=0,active=false,cb=null,last=0,T=0;
let grid,zs,pl,goal,hearts=3,inv=0,won=false,wonT=0,msgT=0;
let TW,TF;
const K={};let jx=0,jy=0,jid=null,jo=null;
let seedv=1;const rnd=()=>{seedv=(seedv*16807)%2147483647;return seedv/2147483647;};

function mkTex(vars,wall){
  const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');
  let s=7;const r=()=>(s=s*16807%2147483647)/2147483647;
  for(let i=0;i<16;i++)for(let j=0;j<16;j++){x.fillStyle=vars[(r()*vars.length)|0];x.fillRect(i,j,1,1);}
  if(wall){
    x.fillStyle='rgba(0,0,0,.3)';
    for(const y of[5,10,15])x.fillRect(0,y,16,1);
    x.fillRect(7,0,1,5);x.fillRect(3,5,1,5);x.fillRect(11,5,1,5);x.fillRect(7,10,1,5);
    x.fillStyle='rgba(255,255,255,.12)';x.fillRect(0,0,16,1);
  }
  return c;
}

function gen(){
  const portrait=innerHeight>innerWidth*1.1;
  CW=portrait?11:17;CH=portrait?17:11;
  grid=[];for(let y=0;y<CH;y++)grid.push(new Array(CW).fill(1));
  grid[1][1]=0;const st=[[1,1]];
  while(st.length){
    const[x,y]=st[st.length-1];
    const dirs=[[2,0],[-2,0],[0,2],[0,-2]].sort(()=>rnd()-.5).filter(([dx,dy])=>{const nx=x+dx,ny=y+dy;return nx>0&&ny>0&&nx<CW-1&&ny<CH-1&&grid[ny][nx]===1;});
    if(!dirs.length){st.pop();continue;}
    const[dx,dy]=dirs[0];grid[y+dy/2][x+dx/2]=0;grid[y+dy][x+dx]=0;st.push([x+dx,y+dy]);
  }
  // несколько проходов в стенах: появляются петли, лабиринт становится «средним»
  for(let n=0;n<26;n++){
    const x=1+((rnd()*(CW-2))|0),y=1+((rnd()*(CH-2))|0);
    if(grid[y][x]!==1)continue;
    if((x%2===0&&y%2===1&&grid[y][x-1]===0&&grid[y][x+1]===0)||(x%2===1&&y%2===0&&grid[y-1][x]===0&&grid[y+1][x]===0))grid[y][x]=0;
  }
  goal={x:CW-2,y:CH-2};
  pl={x:1.5,y:1.5};
  const open=[];
  for(let y=1;y<CH-1;y++)for(let x=1;x<CW-1;x++)if(grid[y][x]===0&&Math.abs(x-1)+Math.abs(y-1)>8&&!(x===goal.x&&y===goal.y))open.push([x,y]);
  zs=[];
  for(let n=0;n<6&&open.length;n++){
    const k=(rnd()*open.length)|0,[x,y]=open.splice(k,1)[0];
    zs.push({x:x+.5,y:y+.5,tx:x,ty:y,px:x,py:y});
  }
}

function zstep(z,dt){
  const sp=1.5*dt,dx=z.tx+.5-z.x,dy=z.ty+.5-z.y,d=Math.hypot(dx,dy);
  if(d<=sp){
    z.x=z.tx+.5;z.y=z.ty+.5;
    const opts=[[1,0],[-1,0],[0,1],[0,-1]].filter(([a,b])=>grid[z.ty+b][z.tx+a]===0);
    let nx=opts.filter(([a,b])=>!(z.tx+a===z.px&&z.ty+b===z.py));
    if(!nx.length)nx=opts;
    let pick=nx[(rnd()*nx.length)|0];
    const st=nx.find(([a,b])=>a===z.tx-z.px&&b===z.ty-z.py);
    if(st&&rnd()<.6)pick=st;
    z.px=z.tx;z.py=z.ty;z.tx+=pick[0];z.ty+=pick[1];
  }else{z.x+=dx/d*sp;z.y+=dy/d*sp;}
}

const solid=(x,y)=>!(grid[Math.floor(y)]&&grid[Math.floor(y)][Math.floor(x)]===0);
const R=.27;
const canGo=(x,y)=>!(solid(x-R,y-R)||solid(x+R,y-R)||solid(x-R,y+R)||solid(x+R,y+R));
function move(dx,dy){
  if(canGo(pl.x+dx,pl.y))pl.x+=dx;
  if(canGo(pl.x,pl.y+dy))pl.y+=dy;
}

function msg(t,ms){msgEl.textContent=t;msgEl.classList.add('on');msgT=ms/1000;}
function hud(){hudH.textContent='❤'.repeat(Math.max(0,hearts))+'♡'.repeat(Math.max(0,3-hearts));}
function newMaze(){gen();}
function hit(){
  hearts--;inv=1.6;pl.x=1.5;pl.y=1.5;hud();beep(150,.15,'sawtooth',.07);
  if(hearts<=0){msg('Зомби победили 🧟 Новый лабиринт!',2500);newMaze();hearts=3;hud();}
  else msg('Зомби тебя достал! Назад на старт 💔',2200);
}

function upd(dt){
  if(!active)return;
  T+=dt;
  if(msgT>0){msgT-=dt;if(msgT<=0)msgEl.classList.remove('on');}
  if(inv>0)inv-=dt;
  if(won){wonT-=dt;if(wonT<=0)close(true);return;}
  let ix=(K.KeyD||K.ArrowRight?1:0)-(K.KeyA||K.ArrowLeft?1:0)+jx,iy=(K.KeyS||K.ArrowDown?1:0)-(K.KeyW||K.ArrowUp?1:0)+jy;
  const m=Math.hypot(ix,iy);
  if(m>.05){const k=Math.min(1,m)/m*3.4*dt;move(ix*k,iy*k);}
  for(const z of zs)zstep(z,dt);
  if(Math.floor(pl.x)===goal.x&&Math.floor(pl.y)===goal.y){won=true;wonT=1.5;msg('Алмазный блок найден! 💎 Лабиринт пройден!',2200);jingle();return;}
  if(inv<=0)for(const z of zs)if(Math.hypot(z.x-pl.x,z.y-pl.y)<.55){hit();break;}
}

function draw(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);g.imageSmoothingEnabled=false;
  g.fillStyle='#0d0a18';g.fillRect(0,0,w,h);
  const top=50,cs=Math.floor(Math.min(w/CW,(h-top-8)/CH)),ox=Math.floor((w-cs*CW)/2),oy=top+Math.floor((h-top-8-cs*CH)/2);
  for(let y=0;y<CH;y++)for(let x=0;x<CW;x++)g.drawImage(grid[y][x]?TW:TF,ox+x*cs,oy+y*cs,cs,cs);
  // алмазный блок
  const gx=ox+goal.x*cs,gy=oy+goal.y*cs,pu=Math.sin(T*4)*.04;
  g.save();g.shadowColor='#4ee2d6';g.shadowBlur=cs*.5;
  g.fillStyle='#1fa59c';g.fillRect(gx+cs*(.12-pu),gy+cs*(.12-pu),cs*(.76+2*pu),cs*(.76+2*pu));g.restore();
  g.fillStyle='#4ee2d6';g.fillRect(gx+cs*.2,gy+cs*.2,cs*.6,cs*.6);
  g.fillStyle='#bff7f1';g.fillRect(gx+cs*.26,gy+cs*.26,cs*.16,cs*.16);g.fillRect(gx+cs*.56,gy+cs*.5,cs*.14,cs*.14);
  // зомби: пиксельная голова 8x8
  for(const z of zs){
    const s=cs*.8,u=s/8,x0=ox+z.x*cs-s/2,y0=oy+z.y*cs-s/2;
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(x0+u*.5,y0+u*.8,s,s);
    g.fillStyle='#5b9b3f';g.fillRect(x0,y0,s,s);
    g.fillStyle='#3f6f2d';g.fillRect(x0,y0,s,u*2.5);g.fillRect(x0,y0+u*2.5,u,u*2);g.fillRect(x0+u*7,y0+u*2.5,u,u*2);
    g.fillStyle='#fff';g.fillRect(x0+u*1.5,y0+u*3,u*1.5,u*1.3);g.fillRect(x0+u*5,y0+u*3,u*1.5,u*1.3);
    g.fillStyle='#111';g.fillRect(x0+u*2.2,y0+u*3,u*.8,u*1.3);g.fillRect(x0+u*5.7,y0+u*3,u*.8,u*1.3);
    g.fillStyle='#3f6f2d';g.fillRect(x0+u*3,y0+u*4.5,u*2,u*1.2);
    g.fillStyle='#6b1f1f';g.fillRect(x0+u*2,y0+u*5.8,u*4,u*1.2);
  }
  // игрок: лицо героя
  if(inv<=0||Math.floor(T*10)%2){
    const s=cs*.74,px=ox+pl.x*cs,py=oy+pl.y*cs;
    g.fillStyle='rgba(0,0,0,.35)';g.fillRect(px-s/2+2,py-s/2+3,s,s);
    g.fillStyle='#fff';g.fillRect(px-s/2-2,py-s/2-2,s+4,s+4);
    g.drawImage(faceC,px-s/2,py-s/2,s,s);
  }
  if(jo){g.strokeStyle='rgba(255,255,255,.5)';g.lineWidth=3;g.beginPath();g.arc(jo.x,jo.y,45,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.6)';g.beginPath();g.arc(jo.x+jx*45,jo.y+jy*45,18,0,7);g.fill();}
}

function loop(t){
  if(!active)return;
  const dt=Math.min(.05,(t-last)/1000);last=t;upd(dt);if(active)draw();raf=requestAnimationFrame(loop);
}
function close(ok){
  if(!active)return;
  active=false;cancelAnimationFrame(raf);root.classList.remove('on');jx=jy=0;jo=null;leaveScene();
  const f=cb;cb=null;if(ok&&f)f();
}

function build(){
  root=document.createElement('div');root.className='scene';
  root.innerHTML='<canvas></canvas><div class="shud"><span class="mh" style="color:#ff5a6e;font-size:1.3em"></span><span>⛏ Minecraft: дойди до 💎 и не задень зомби 🧟</span></div><button class="sx">✕ Выйти</button><div class="smsg"></div>';
  document.body.appendChild(root);
  cv=root.querySelector('canvas');g=cv.getContext('2d');hudH=root.querySelector('.mh');msgEl=root.querySelector('.smsg');
  root.querySelector('.sx').onclick=()=>close(false);
  TW=mkTex(['#6e6e6e','#7a7a7a','#868686','#747474'],true);
  TF=mkTex(['#8a5a2e','#7d5128','#94653a','#86582c'],false);
  addEventListener('keydown',e=>{if(!active)return;K[e.code]=1;if(e.code==='Escape')close(false);if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();});
  addEventListener('keyup',e=>{K[e.code]=0;});
  cv.addEventListener('pointerdown',e=>{jid=e.pointerId;cv.setPointerCapture(e.pointerId);jo={x:e.clientX,y:e.clientY};});
  cv.addEventListener('pointermove',e=>{if(e.pointerId!==jid||!jo)return;let dx=e.clientX-jo.x,dy=e.clientY-jo.y;const m=Math.hypot(dx,dy);if(m>45){dx*=45/m;dy*=45/m;}jx=dx/45;jy=dy/45;});
  const end=e=>{if(e.pointerId!==jid)return;jid=null;jo=null;jx=jy=0;};
  cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
}

window.openMaze=function(onWin){
  if(!root)build();
  cb=onWin;enterScene();root.classList.add('on');active=true;won=false;hearts=3;inv=0;T=0;
  seedv=(Date.now()%100000)+1;newMaze();hud();
  msg('Найди 💎 алмазный блок и обходи зомби! Двигайся стрелками/WASD или пальцем',4200);
  last=performance.now();raf=requestAnimationFrame(loop);
};
window.__maze={get grid(){return grid;},get zs(){return zs;},get pl(){return pl;},get goal(){return goal;},hit,upd};
})();
