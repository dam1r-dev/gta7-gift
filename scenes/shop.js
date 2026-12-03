/* Сцена: магазин обуви. openShop(). Инвентарь хранится в G.owned / G.equip. */
const SHOES=[
  {id:'flip',emoji:'🩴',name:'Шлёпанцы «Пляж»',price:200,spd:1,desc:'Для пляжа и хорошего настроения. Скорость обычная.'},
  {id:'heel',emoji:'👠',img:true,name:'Каблуки «Бестселлер»',price:500,spd:.9,desc:'Очень стильно. Бегать неудобно: скорость −10%.'},
  {id:'sneak',emoji:'👟',name:'Кроссовки «Спринтер»',price:1500,spd:1.2,desc:'Скорость пешком +20%.'},
  {id:'gold',emoji:'🥇',name:'Золотые кеды',price:4000,spd:1.35,desc:'Скорость пешком +35%. Блестят на солнце.'}
];
(function(){
let root,listEl,balEl,toastEl,tT=0;
function css(t){const s=document.createElement('style');s.textContent=t;document.head.appendChild(s);}
css(`.shop{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:62px 14px 18px;overflow:auto;background:linear-gradient(180deg,#2a0f4a 0%,#8f2a74 55%,#ff5fa2 130%)}
.shh{display:flex;align-items:center;gap:12px;font-size:clamp(20px,4.4vmin,34px);text-shadow:0 3px 0 #5a0f5a;flex-wrap:wrap;justify-content:center}
.shh img{height:clamp(34px,6vmin,52px)}.shh .bal{color:#8dff7a;text-shadow:0 3px 0 #0a3d0a}
.shl{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;margin-top:18px;width:100%;max-width:980px}
.shn{min-height:1.5em;margin-top:8px;color:#ffd23f;text-align:center;font-size:clamp(13px,2.6vmin,18px);text-shadow:0 2px 6px #000}
.shc{width:min(220px,44vw);min-width:130px;background:rgba(0,0,0,.45);border:2px solid rgba(255,255,255,.35);border-radius:16px;padding:14px 12px;text-align:center;display:flex;flex-direction:column;gap:8px}
.shc .ic{height:64px;display:grid;place-items:center;font-size:52px}.shc .ic img{height:58px}
.shc b{font-size:15px}.shc p{font-size:12px;opacity:.85;min-height:3.2em}
.shc button{font:inherit;font-size:14px;padding:10px;border:0;border-radius:30px;background:linear-gradient(90deg,#ff2e88,#ff9a3c);color:#fff;cursor:pointer}
.shc button.on{background:linear-gradient(90deg,#2ec27e,#8dff7a);color:#073}
.shc button.own{background:#6a49b8}`);

function build(){
  root=document.createElement('div');root.className='scene';
  root.innerHTML='<div class="shop"><div class="shh"><img src="assets/heel.png" alt=""><b>Магазин обуви</b><span class="bal"></span></div><div class="shn"></div><div class="shl"></div></div><button class="sx">✕ Выйти</button>';
  document.body.appendChild(root);
  listEl=root.querySelector('.shl');balEl=root.querySelector('.bal');toastEl=root.querySelector('.shn');
  root.querySelector('.sx').onclick=close;
  addEventListener('keydown',e=>{if(root.classList.contains('on')&&e.code==='Escape')close();});
}
function toast(t){toastEl.textContent=t;clearTimeout(tT);tT=setTimeout(()=>{toastEl.textContent='';},3500);}
function render(){
  balEl.textContent='Баланс: $'+G.money.toLocaleString('en-US');
  listEl.innerHTML='';
  for(const sh of SHOES){
    const owned=G.owned.includes(sh.id),eq=G.equip===sh.id;
    const c=document.createElement('div');c.className='shc';
    c.innerHTML='<div class="ic">'+(sh.img?'<img src="assets/heel.png" alt="">':sh.emoji)+'</div><b>'+sh.name+'</b><p>'+sh.desc+'</p>';
    const b=document.createElement('button');
    b.textContent=eq?'Надето ✓ (снять)':owned?'Надеть':'Купить · $'+sh.price.toLocaleString('en-US');
    if(eq)b.className='on';else if(owned)b.className='own';
    b.onclick=()=>{
      if(eq)G.equip=null;
      else if(owned){G.equip=sh.id;toast('Надето: '+sh.name);}
      else{
        if(G.money<sh.price){toast('Не хватает $'+(sh.price-G.money).toLocaleString('en-US')+' 😅 Выполняй миссии!');beep(160,.15,'sawtooth',.06);return;}
        G.money-=sh.price;G.owned.push(sh.id);G.equip=sh.id;money();beep(880,.08);beep(1180,.1,'square',.05,.09);toast('Куплено и надето: '+sh.name+' 🎉');
      }
      save();render();
    };
    c.appendChild(b);listEl.appendChild(c);
  }
}
function close(){root.classList.remove('on');leaveScene();}
window.openShop=function(){
  if(!root)build();
  enterScene();root.classList.add('on');render();
  toast('Добро пожаловать! Обувь влияет на скорость пешком 👟');
};
})();
