/* Сцена: шахматы. openChess(). Полные правила: шах, мат, пат, рокировка, взятие на проходе, превращение пешки в ферзя. */
(function(){
const PV={p:100,n:320,b:330,r:500,q:900,k:0};
const GL={k:'♚',q:'♛',r:'♜',b:'♝',n:'♞',p:'♟'};
const KN=[[1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]];
const KG=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
let root,cv,g,statusEl,modeBtn,vsAI=true,S,sel=-1,legalSel=[],lastMv=null,over=false,busy=false,rewarded=false,note='';
const isW=p=>p===p.toUpperCase();

function init(){
  const rows=['rnbqkbnr','pppppppp','........','........','........','........','PPPPPPPP','RNBQKBNR'];
  return{b:rows.join('').split(''),t:'w',c:{K:1,Q:1,k:1,q:1},ep:-1};
}
function attacked(b,sq,by){
  const r=sq>>3,c=sq&7,W=by==='w';
  const pr=W?r+1:r-1,pc=W?'P':'p';
  for(const dc of[-1,1]){const cc=c+dc;if(pr>=0&&pr<8&&cc>=0&&cc<8&&b[pr*8+cc]===pc)return true;}
  const kn=W?'N':'n',kg=W?'K':'k',Rk=W?'R':'r',Bs=W?'B':'b',Qn=W?'Q':'q';
  for(const[dr,dc]of KN){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===kn)return true;}
  for(const[dr,dc]of KG){const rr=r+dr,cc=c+dc;if(rr>=0&&rr<8&&cc>=0&&cc<8&&b[rr*8+cc]===kg)return true;}
  for(const[dr,dc]of KG){
    let rr=r+dr,cc=c+dc;const diag=dr&&dc;
    while(rr>=0&&rr<8&&cc>=0&&cc<8){const p=b[rr*8+cc];if(p!=='.'){if(p===Qn||p===(diag?Bs:Rk))return true;break;}rr+=dr;cc+=dc;}
  }
  return false;
}
function pseudo(s,col){
  const b=s.b,mv=[],W=col==='w';
  for(let i=0;i<64;i++){
    const p=b[i];if(p==='.'||isW(p)!==W)continue;
    const r=i>>3,c=i&7,t=p.toLowerCase();
    if(t==='p'){
      const d=W?-1:1,sr=W?6:1,pr=W?0:7,r1=r+d;
      if(r1<0||r1>7)continue;
      const add=(to,x)=>mv.push(Object.assign({f:i,t:to,promo:(to>>3)===pr},x));
      if(b[r1*8+c]==='.'){add(r1*8+c);if(r===sr&&b[(r+2*d)*8+c]==='.')mv.push({f:i,t:(r+2*d)*8+c,dbl:true});}
      for(const dc of[-1,1]){
        const cc=c+dc;if(cc<0||cc>7)continue;
        const to=r1*8+cc,q=b[to];
        if(q!=='.'&&isW(q)!==W)add(to);else if(to===s.ep)add(to,{ep:true});
      }
    }else if(t==='n'||t==='k'){
      for(const[dr,dc]of(t==='n'?KN:KG)){
        const rr=r+dr,cc=c+dc;if(rr<0||rr>7||cc<0||cc>7)continue;
        const to=rr*8+cc,q=b[to];if(q==='.'||isW(q)!==W)mv.push({f:i,t:to});
      }
      if(t==='k'){
        if(W&&i===60&&!attacked(b,60,'b')){
          if(s.c.K&&b[63]==='R'&&b[61]==='.'&&b[62]==='.'&&!attacked(b,61,'b')&&!attacked(b,62,'b'))mv.push({f:60,t:62,castle:'K'});
          if(s.c.Q&&b[56]==='R'&&b[57]==='.'&&b[58]==='.'&&b[59]==='.'&&!attacked(b,59,'b')&&!attacked(b,58,'b'))mv.push({f:60,t:58,castle:'Q'});
        }
        if(!W&&i===4&&!attacked(b,4,'w')){
          if(s.c.k&&b[7]==='r'&&b[5]==='.'&&b[6]==='.'&&!attacked(b,5,'w')&&!attacked(b,6,'w'))mv.push({f:4,t:6,castle:'k'});
          if(s.c.q&&b[0]==='r'&&b[1]==='.'&&b[2]==='.'&&b[3]==='.'&&!attacked(b,3,'w')&&!attacked(b,2,'w'))mv.push({f:4,t:2,castle:'q'});
        }
      }
    }else{
      const dirs=t==='r'?KG.slice(0,4):t==='b'?KG.slice(4):KG;
      for(const[dr,dc]of dirs){
        let rr=r+dr,cc=c+dc;
        while(rr>=0&&rr<8&&cc>=0&&cc<8){
          const to=rr*8+cc,q=b[to];
          if(q==='.')mv.push({f:i,t:to});
          else{if(isW(q)!==W)mv.push({f:i,t:to});break;}
          rr+=dr;cc+=dc;
        }
      }
    }
  }
  return mv;
}
function make(s,m){
  const b=s.b.slice(),p=b[m.f],W=isW(p),c=Object.assign({},s.c);let ep=-1;
  b[m.t]=p;b[m.f]='.';
  if(m.ep)b[m.t+(W?8:-8)]='.';
  if(m.castle==='K'){b[61]='R';b[63]='.';}
  if(m.castle==='Q'){b[59]='R';b[56]='.';}
  if(m.castle==='k'){b[5]='r';b[7]='.';}
  if(m.castle==='q'){b[3]='r';b[0]='.';}
  if(m.promo)b[m.t]=W?'Q':'q';
  if(m.dbl)ep=(m.f+m.t)/2;
  if(p==='K'){c.K=0;c.Q=0;}if(p==='k'){c.k=0;c.q=0;}
  for(const sq of[m.f,m.t]){if(sq===63)c.K=0;if(sq===56)c.Q=0;if(sq===7)c.k=0;if(sq===0)c.q=0;}
  return{b,t:W?'b':'w',c,ep};
}
function legal(s){
  const me=s.t,opp=me==='w'?'b':'w',K=me==='w'?'K':'k';
  return pseudo(s,me).filter(m=>{const n=make(s,m);return !attacked(n.b,n.b.indexOf(K),opp);});
}
const inCheck=s=>attacked(s.b,s.b.indexOf(s.t==='w'?'K':'k'),s.t==='w'?'b':'w');

/* --- компьютер: 2 полухода, лёгкий уровень --- */
function evalB(b){
  let sc=0;
  for(let i=0;i<64;i++){
    const p=b[i];if(p==='.')continue;
    const t=p.toLowerCase(),W=isW(p),r=i>>3,c=i&7;let v=PV[t];
    if(t==='p')v+=(W?6-r:r-1)*6+(3.5-Math.abs(c-3.5))*2;
    else if(t==='n'||t==='b')v+=(3.5-Math.abs(c-3.5))*6+(3.5-Math.abs(r-3.5))*6;
    sc+=W?v:-v;
  }
  return sc;
}
function search(s,d,al,be){
  const ms=legal(s);
  if(!ms.length)return inCheck(s)?(s.t==='w'?-99999:99999):0;
  if(d===0)return evalB(s.b);
  if(s.t==='w'){let best=-Infinity;for(const m of ms){best=Math.max(best,search(make(s,m),d-1,al,be));al=Math.max(al,best);if(be<=al)break;}return best;}
  let best=Infinity;for(const m of ms){best=Math.min(best,search(make(s,m),d-1,al,be));be=Math.min(be,best);if(be<=al)break;}return best;
}
function aiMove(){
  const ms=legal(S);if(!ms.length)return;
  const sc=ms.map(m=>({m,s:search(make(S,m),1,-Infinity,Infinity)+(Math.random()-.5)*70})).sort((a,b)=>a.s-b.s);
  play(Math.random()<.12?ms[(Math.random()*ms.length)|0]:sc[0].m);
}

/* --- партия --- */
function setStatus(){
  const ms=legal(S),chk=inCheck(S);
  if(!ms.length){
    over=true;
    if(chk){
      const whiteWon=S.t==='b';
      note='Мат! Победили '+(whiteWon?'белые':'чёрные');
      if(whiteWon&&vsAI&&!rewarded){rewarded=true;G.money+=1000;money();save();note+=' · +$1000 🎉';beep(880,.1);beep(1180,.14,'square',.05,.1);}
    }else note='Пат — ничья';
  }else note=(S.t==='w'?'Ход белых':'Ход чёрных')+(chk?' · ШАХ!':'');
  statusEl.textContent=note;
}
function play(m){
  S=make(S,m);lastMv=m;sel=-1;legalSel=[];
  setStatus();draw();
  if(!over&&vsAI&&S.t==='b'){busy=true;setTimeout(()=>{if(root.classList.contains('on')&&!over&&S.t==='b')aiMove();busy=false;},450);}
}
function newGame(){S=init();sel=-1;legalSel=[];lastMv=null;over=false;busy=false;rewarded=false;setStatus();draw();}

/* --- рисование --- */
let sq=60,bx=0,by=0;
function draw(){
  const w=innerWidth,h=innerHeight,dpr=Math.min(2,devicePixelRatio||1);
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  g.setTransform(dpr,0,0,dpr,0,0);
  g.fillStyle='#1b0f33';g.fillRect(0,0,w,h);
  sq=Math.floor(Math.min(w-16,h-130)/8);bx=Math.floor((w-sq*8)/2);by=56+Math.floor((h-130-sq*8)/2);
  const ksq=inCheck(S)?S.b.indexOf(S.t==='w'?'K':'k'):-1;
  for(let i=0;i<64;i++){
    const r=i>>3,c=i&7,x=bx+c*sq,y=by+r*sq;
    g.fillStyle=(r+c)%2?'#a45fcb':'#f7d6ec';g.fillRect(x,y,sq,sq);
    if(lastMv&&(i===lastMv.f||i===lastMv.t)){g.fillStyle='rgba(255,230,80,.5)';g.fillRect(x,y,sq,sq);}
    if(i===sel){g.fillStyle='rgba(60,220,120,.55)';g.fillRect(x,y,sq,sq);}
    if(i===ksq){g.fillStyle='rgba(255,50,50,.6)';g.fillRect(x,y,sq,sq);}
  }
  g.font='bold '+Math.max(10,sq*.2)+'px Arial';g.textAlign='left';g.textBaseline='top';
  for(let c=0;c<8;c++){g.fillStyle=c%2?'#f7d6ec':'#a45fcb';g.fillText('abcdefgh'[c],bx+c*sq+sq*.05,by+7*sq+sq*.72);}
  for(let r=0;r<8;r++){g.fillStyle=r%2?'#a45fcb':'#f7d6ec';g.fillText(String(8-r),bx+sq*.05,by+r*sq+sq*.04);}
  g.textAlign='center';g.textBaseline='middle';
  g.font=Math.floor(sq*.8)+'px "Segoe UI Symbol","Noto Sans Symbols 2","DejaVu Sans","Arial Unicode MS",serif';
  for(let i=0;i<64;i++){
    const p=S.b[i];if(p==='.')continue;
    const x=bx+(i&7)*sq+sq/2,y=by+(i>>3)*sq+sq/2+sq*.04,ch=GL[p.toLowerCase()]+'︎';
    g.lineWidth=Math.max(2,sq*.05);g.lineJoin='round';
    if(isW(p)){g.strokeStyle='#1b1230';g.fillStyle='#fff';}else{g.strokeStyle='#e8d6ff';g.fillStyle='#2a1840';}
    g.strokeText(ch,x,y);g.fillText(ch,x,y);
  }
  for(const m of legalSel){
    const x=bx+(m.t&7)*sq+sq/2,y=by+(m.t>>3)*sq+sq/2;
    g.beginPath();
    if(S.b[m.t]!=='.'||m.ep){g.strokeStyle='rgba(220,30,60,.85)';g.lineWidth=sq*.08;g.arc(x,y,sq*.42,0,7);g.stroke();}
    else{g.fillStyle='rgba(40,200,110,.75)';g.arc(x,y,sq*.14,0,7);g.fill();}
  }
}
function click(e){
  if(over||busy)return;
  const rc=cv.getBoundingClientRect(),c=Math.floor((e.clientX-rc.left-bx)/sq),r=Math.floor((e.clientY-rc.top-by)/sq);
  if(c<0||c>7||r<0||r>7)return;
  const idx=r*8+c,p=S.b[idx];
  if(sel>=0){const mv=legalSel.find(m=>m.t===idx);if(mv){play(mv);return;}}
  if(p!=='.'&&isW(p)===(S.t==='w')&&!(vsAI&&S.t==='b')){sel=idx;legalSel=legal(S).filter(m=>m.f===idx);}
  else{sel=-1;legalSel=[];}
  draw();
}

function css(t){const s=document.createElement('style');s.textContent=t;document.head.appendChild(s);}
css(`.cbar{position:absolute;left:0;right:0;bottom:12px;display:flex;gap:10px;justify-content:center;z-index:3;flex-wrap:wrap}
.cb{font:inherit;font-size:14px;padding:10px 18px;border:0;border-radius:30px;background:linear-gradient(90deg,#ff2e88,#ff9a3c);color:#fff;cursor:pointer}
.cb.alt{background:#6a49b8}`);
function build(){
  root=document.createElement('div');root.className='scene';
  root.innerHTML='<canvas></canvas><div class="shud"><span>♟ Шахматы</span><span class="cs" style="color:#ffd23f"></span></div><button class="sx">✕ Выйти</button><div class="cbar"><button class="cb new">Новая партия</button><button class="cb alt mode"></button></div>';
  document.body.appendChild(root);
  cv=root.querySelector('canvas');g=cv.getContext('2d');statusEl=root.querySelector('.cs');modeBtn=root.querySelector('.mode');
  root.querySelector('.sx').onclick=close;
  root.querySelector('.new').onclick=newGame;
  const lab=()=>modeBtn.textContent=vsAI?'Соперник: компьютер (белые — ты)':'Соперник: второй игрок';
  modeBtn.onclick=()=>{vsAI=!vsAI;lab();newGame();};lab();
  cv.addEventListener('pointerdown',click);
  addEventListener('keydown',e=>{if(root.classList.contains('on')&&e.code==='Escape')close();});
  addEventListener('resize',()=>{if(root.classList.contains('on'))draw();});
}
function close(){root.classList.remove('on');leaveScene();}
window.openChess=function(){
  if(!root)build();
  enterScene();root.classList.add('on');newGame();
};
function perft(s,d){if(d===0)return 1;let n=0;for(const m of legal(s))n+=perft(make(s,m),d-1);return n;}
window.__chess={init,legal,make,perft,inCheck};
})();
