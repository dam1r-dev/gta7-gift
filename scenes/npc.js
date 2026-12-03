/* Персонажи (NPC) и побочные задания.
   Фото персонажей: assets/samira.jpg, assets/mama.jpg, assets/kali.jpg (png/webp тоже подойдут).
   Пока фото нет — вместо лица эмодзи. Имена и реплики меняются прямо ниже. */
(function(){
const NPCS=[
  {id:'samira',name:'Самира',role:'сестра',emoji:'👧',col:'#ff7eb6',at:[1,3],dy:0},
  {id:'mama',name:'Мама',role:'мама',emoji:'👩',col:'#ffd23f',at:[5,0],dy:80},
  {id:'kali',name:'Нет Кали',role:'друг',emoji:'😎',col:'#4ee2d6',at:[3,2],dy:0}
];
const QDEF={
  judo:{title:'Дзюдо',reward:1000,steps:[{at:[0,2],emoji:'🥋',label:'Дзюдо',secs:6,doing:'Тренируешься',done:'Тренировка окончена! Сенсей доволен 🥋'}]},
  cucumber:{title:'Огурец',reward:500,steps:[{at:[4,0],emoji:'🥒',label:'Овощи',secs:3,doing:'Ешь огурец',done:'Хрум-хрум! Огурец съеден 🥒'}]},
  food:{title:'Еда для Нет Кали',reward:1000,steps:[
    {at:[3,4],emoji:'🍲',label:'Кафе',got:'Еда разогрета 🍲 Неси Нет Кали!'},
    {npc:'kali',emoji:'🍲',label:'Нет Кали',done:'Нет Кали: Вкуснятина! 🍲'}]},
  fifa:{title:'Включить ФИФУ',reward:1500,steps:[
    {at:[5,3],emoji:'🎮',label:'PlayStation',got:'PlayStation с ФИФОЙ у тебя 🎮 Неси Нет Кали!'},
    {npc:'kali',emoji:'🎮',label:'Нет Кали',done:'Нет Кали: ФИФА! Го играть! ⚽'}]}
};

/* ---------- лица ---------- */
function makeFace(img,emoji){
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  x.beginPath();x.arc(32,32,32,0,7);x.clip();
  if(img){const s=Math.min(img.width,img.height);x.drawImage(img,(img.width-s)/2,(img.height-s)*.2,s,s,0,0,64,64);}
  else{x.fillStyle='#ffd9a8';x.fillRect(0,0,64,64);x.font='44px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(emoji,32,36);}
  return c;
}
for(const n of NPCS){
  const p=loc(...n.at);n.hx=p.x;n.hy=p.y+n.dy;n.x=n.hx;n.y=n.hy;
  n.state='idle';n.cnt=0;n.near=false;n.bub=null;n.face=makeFace(null,n.emoji);
  tryImg(n.id,im=>{n.face=makeFace(im,n.emoji);});
}
const npc=id=>NPCS.find(n=>n.id===id);

/* ---------- реплики над головой ---------- */
function npcSay(n,lines,dur){
  dur=dur||2.6;n.bub={q:Array.isArray(lines)?lines.slice():[lines],t:dur,dur};
}

/* ---------- диалог с выбором ---------- */
let dlg;
function css(t){const s=document.createElement('style');s.textContent=t;document.head.appendChild(s);}
css(`#dlg{position:fixed;left:50%;bottom:4%;transform:translateX(-50%);width:min(560px,94vw);background:rgba(10,5,25,.94);border:2px solid #fff;border-radius:14px;padding:14px 16px;z-index:60;display:none}
#dlg .dn{display:block;font-size:13px;letter-spacing:.06em;margin-bottom:6px}
#dlg .dt{font-size:clamp(16px,3vmin,22px);line-height:1.3}
#dlg .dc button{display:block;width:100%;margin-top:8px;font:inherit;font-size:15px;padding:10px;border:0;border-radius:10px;background:linear-gradient(90deg,#ff2e88,#ff9a3c);color:#fff;cursor:pointer;text-align:left}
#side{position:fixed;top:150px;right:12px;max-width:46vw;text-align:right;font-size:12px;line-height:1.5;text-shadow:0 2px 6px #000;pointer-events:none;z-index:10}
#side b{color:#4ee2d6;display:block;font-size:11px;letter-spacing:.06em}`);
function show(n,text,labels,cb){
  if(!dlg){dlg=document.createElement('div');dlg.id='dlg';dlg.innerHTML='<b class="dn"></b><p class="dt"></p><div class="dc"></div>';document.body.appendChild(dlg);}
  const nm=dlg.querySelector('.dn');nm.textContent=n.name+' · '+n.role;nm.style.color=n.col;
  dlg.querySelector('.dt').textContent=text;
  const box=dlg.querySelector('.dc');box.innerHTML='';
  labels.forEach((l,i)=>{const b=document.createElement('button');b.textContent=l;b.onclick=()=>cb(i);box.appendChild(b);});
  dlg.style.display='block';
}
function endDlg(){dlg.style.display='none';leaveScene();}
function kaliTalk(n){
  enterScene();
  show(n,'Чё, как дела, мелкий?',['Прикольно!','Нормально, сам как?','Да так, бегаю по городу'],()=>
    show(n,'Прикольно, прикольно. Иди мне кушать согрей и ФИФУ включай!',['Понял, бегу!'],()=>{
      endDlg();G.q.given.kali=1;addQuest('food');addQuest('fifa');
      say('Новые задания от Нет Кали: 🍲 еда и 🎮 ФИФА',4500);save();
    }));
}

/* ---------- задания ---------- */
function addQuest(id){
  if(G.q.done[id]||G.q.act.some(q=>q.id===id))return;
  G.q.act.push({id,s:0});
}
function stepPos(st){if(st.npc){const n=npc(st.npc);return{x:n.x,y:n.y};}return loc(...st.at);}
function adv(q,def,st){
  q.h=0;q.s++;
  if(q.s>=def.steps.length){
    G.q.act=G.q.act.filter(x=>x!==q);G.q.done[q.id]=1;G.money+=def.reward;money();
    say((st.done||def.title+' выполнено!')+' +$'+def.reward.toLocaleString('en-US'),4800);jingle();
  }else{say(st.got||'Дальше!',3800);beep(880,.1);}
  save();
}
function quests(dt){
  for(const q of G.q.act.slice()){
    const def=QDEF[q.id];if(!def){G.q.act=G.q.act.filter(x=>x!==q);continue;}
    const st=def.steps[q.s],t=stepPos(st),d=Math.hypot(P.x-t.x,P.y-t.y);
    if(d<44){
      if(st.secs){q.h=(q.h||0)+dt;G.qPrompt=st.doing+'… '+Math.round(Math.min(1,q.h/st.secs)*100)+'%';if(q.h>=st.secs)adv(q,def,st);}
      else adv(q,def,st);
    }else q.h=0;
  }
}

/* ---------- встречи ---------- */
function approach(n){
  if(n.id==='samira'){
    n.cnt++;
    if(n.cnt>=3){
      n.state='chase';n.chaseT=0;n.stuck=0;
      npcSay(n,['Всё, ты меня достал!','Стой, сопля!']);
      say('Самира разозлилась и гонится за тобой! Беги! 😱',3800);beep(300,.12,'sawtooth',.06);
    }else npcSay(n,[n.cnt===1?'Отвали, сопля!':'Опять ты? Отвали, сопля!']);
  }else if(n.id==='mama'){
    if(!G.q.given.mama){
      G.q.given.mama=1;npcSay(n,['Сынок, сходи на тренировку дзюдо!','И съешь огурец!'],2.8);
      addQuest('judo');addQuest('cucumber');say('Новые задания от мамы: 🥋 дзюдо и 🥒 огурец',4800);save();
    }else if(G.q.done.judo&&G.q.done.cucumber)npcSay(n,['Молодец, сынок! Горжусь тобой 💛']);
    else npcSay(n,['Ну что, дзюдо и огурец уже сделал?']);
  }else if(n.id==='kali'){
    if(!G.q.given.kali)kaliTalk(n);
    else if(G.q.done.food&&G.q.done.fifa)npcSay(n,['Красава, мелкий! Го на ФИФУ! ⚽']);
    else npcSay(n,['Ну чё, где еда и ФИФА?']);
  }
}
function samiraAI(n,dt){
  if(n.state==='chase'){
    n.chaseT+=dt;
    const dx=P.x-n.x,dy=P.y-n.y,d=Math.hypot(dx,dy)||1,sp=170*dt,ox=n.x,oy=n.y;
    n.x+=dx/d*sp;n.y+=dy/d*sp;pushOut(n,12);
    n.stuck=Math.hypot(n.x-ox,n.y-oy)<sp*.35?n.stuck+dt:Math.max(0,n.stuck-dt);
    if(d<28&&(!P.car||Math.abs(P.car.v)<80)){
      const fine=Math.min(100,G.money);G.money-=fine;money();
      npcSay(n,['Попался! Гони сто баксов!'],3);say('Самира поймала тебя и отобрала $'+fine+' 😅',3800);beep(180,.2,'sawtooth',.06);
      n.state='return';n.rT=0;n.cnt=0;
    }else if(n.chaseT>25||n.stuck>3||d>900){
      npcSay(n,['Фух… Ещё раз подойдёшь — получишь!'],3);say('Ты убежал от Самиры! 😎',3000);
      n.state='return';n.rT=0;n.cnt=0;
    }
  }else if(n.state==='return'){
    const dx=n.hx-n.x,dy=n.hy-n.y,dd=Math.hypot(dx,dy);n.rT+=dt;
    if(dd<6||n.rT>7){n.x=n.hx;n.y=n.hy;n.state='idle';}
    else{const s=110*dt;n.x+=dx/dd*s;n.y+=dy/dd*s;pushOut(n,12);}
  }
}
window.npcUpdate=function(dt){
  G.qPrompt='';
  for(const n of NPCS){
    if(n.bub){n.bub.t-=dt;if(n.bub.t<=0){n.bub.q.shift();if(n.bub.q.length)n.bub.t=n.bub.dur;else n.bub=null;}}
    const d=Math.hypot(P.x-n.x,P.y-n.y);
    if(n.near){if(d>110)n.near=false;}
    else if(d<58&&!(n.id==='samira'&&n.state!=='idle')){n.near=true;approach(n);if(G.scene)return;}
    if(n.id==='samira')samiraAI(n,dt);
  }
  quests(dt);
  sideHud();
};

/* ---------- список заданий на экране ---------- */
let sideEl,sideCache='';
function sideHud(){
  if(!sideEl){sideEl=document.createElement('div');sideEl.id='side';document.body.appendChild(sideEl);}
  let h='';
  if(G.q.act.length){
    h='<b>ДОП. ЗАДАНИЯ</b>';
    for(const q of G.q.act){const def=QDEF[q.id],st=def.steps[q.s],t=stepPos(st);h+=st.emoji+' '+def.title+': '+st.label+' · '+Math.round(Math.hypot(P.x-t.x,P.y-t.y)/10)+' м<br>';}
  }
  if(h!==sideCache){sideCache=h;sideEl.innerHTML=h;}
}

/* ---------- рисование ---------- */
function bubble(x,y,text){
  ctx.font='bold 12px "Russo One",Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const words=text.split(' '),lines=[];let cur='';
  for(const w of words){const t=cur?cur+' '+w:w;if(ctx.measureText(t).width>150&&cur){lines.push(cur);cur=w;}else cur=t;}
  lines.push(cur);
  const lw=Math.max(...lines.map(l=>ctx.measureText(l).width))+18,lh=15,h=lines.length*lh+10,x0=x-lw/2,y0=y-h;
  ctx.fillStyle='#fff';rr(ctx,x0,y0,lw,h,8);ctx.fill();ctx.strokeStyle='#000';ctx.lineWidth=2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x-6,y0+h-1);ctx.lineTo(x,y0+h+8);ctx.lineTo(x+6,y0+h-1);ctx.fillStyle='#fff';ctx.fill();
  ctx.fillStyle='#000';lines.forEach((l,i)=>ctx.fillText(l,x,y0+5+lh*i+lh/2+1));
}
window.npcRender=function(){
  for(const q of G.q.act){const st=QDEF[q.id].steps[q.s];if(!st.npc)marker(loc(...st.at),st.emoji,st.label,'#4ee2d6',true);}
  for(const n of NPCS){
    if(n.x<camx-40||n.x>camx+vw+40||n.y<camy-60||n.y>camy+vh+40)continue;
    ctx.fillStyle='rgba(0,0,0,.3)';ctx.beginPath();ctx.ellipse(n.x,n.y+14,13,5,0,0,7);ctx.fill();
    ctx.fillStyle=n.col;rr(ctx,n.x-13,n.y-2,26,16,6);ctx.fill();
    ctx.beginPath();ctx.arc(n.x,n.y-5,16,0,7);ctx.fillStyle='#fff';ctx.fill();
    ctx.drawImage(n.face,n.x-14,n.y-19,28,28);
    ctx.font='bold 11px "Russo One",Arial,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.lineWidth=3;ctx.strokeStyle='#000';ctx.strokeText(n.name,n.x,n.y-28);ctx.fillStyle=n.col;ctx.fillText(n.name,n.x,n.y-28);
    let mark='';
    if(n.id==='mama'&&!G.q.given.mama)mark='❗';
    if(n.id==='kali'){if(!G.q.given.kali)mark='❗';else{const q=G.q.act.find(x=>QDEF[x.id].steps[x.s].npc==='kali');if(q)mark=QDEF[q.id].steps[q.s].emoji;}}
    if(n.id==='samira'&&n.state==='chase')mark='😡';
    if(mark){ctx.font='18px serif';ctx.fillText(mark,n.x,n.y-44+Math.sin(G.t*5)*3);}
  }
};
window.npcBubbles=function(){
  for(const n of NPCS)if(n.bub&&n.bub.q.length)bubble(n.x,n.y-52,n.bub.q[0]);
};
window.npcMini=function(mx,k){
  for(const q of G.q.act){const st=QDEF[q.id].steps[q.s];if(st.npc)continue;const t=loc(...st.at);mx.fillStyle='#4ee2d6';mx.beginPath();mx.arc(t.x*k,t.y*k,4,0,7);mx.fill();}
  for(const n of NPCS){mx.fillStyle=n.col;mx.beginPath();mx.arc(n.x*k,n.y*k,3,0,7);mx.fill();mx.strokeStyle='#000';mx.lineWidth=1;mx.stroke();}
};
window.__npc={NPCS,QDEF,approach,addQuest,get q(){return G.q;}};
})();
