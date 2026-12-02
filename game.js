'use strict';
const SUPABASE_URL='https://mzqgdpygxxddsfyjiaxk.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_7B-N_d0iNJJzT_0VfZxN_w_lBuo5zLD';
const ACC_TABLE='ttrizz_accounts',ADMIN_LOGIN='ADM1N';
let db=null;
try{if(window.supabase&&window.supabase.createClient)db=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);}catch(e){db=null;}

const $=id=>document.getElementById(id);
const on=(id,ev,fn)=>{const n=$(id);if(n)n.addEventListener(ev,fn);};
const show=(id,v)=>{const n=$(id);if(n)n.classList.toggle('hidden',!v);};
const isOpen=id=>{const n=$(id);return !!n&&!n.classList.contains('hidden');};
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const SEL_OK='input.sel, textarea.sel, .sel';
function selAllowed(node){
  if(!node)return false;
  const el=node.nodeType===1?node:node.parentElement;
  return !!(el&&el.closest&&el.closest(SEL_OK));
}
function selectionAllowed(){
  const s=window.getSelection&&window.getSelection();
  if(!s||s.rangeCount===0)return false;
  return selAllowed(s.anchorNode)&&selAllowed(s.focusNode);
}
document.addEventListener('selectstart',e=>{if(!selAllowed(e.target))e.preventDefault();});
document.addEventListener('dragstart',e=>{if(!selAllowed(e.target))e.preventDefault();});
document.addEventListener('contextmenu',e=>{if(!selAllowed(e.target))e.preventDefault();});
document.addEventListener('copy',e=>{if(!selAllowed(e.target)&&!selectionAllowed())e.preventDefault();});
document.addEventListener('cut',e=>{if(!selAllowed(e.target)&&!selectionAllowed())e.preventDefault();});
document.addEventListener('keydown',e=>{
  if(!(e.ctrlKey||e.metaKey))return;
  if(e.code==='KeyA'||e.code==='KeyC'||e.code==='KeyX'||e.code==='Insert'){
    if(!selAllowed(document.activeElement)&&!selectionAllowed())e.preventDefault();
  }
},true);

function flash(id,kind){
  const el=$(id);if(!el)return;
  const cls=kind==='bad'?'flash-bad':'flash-good';
  el.classList.remove('flash-good','flash-bad');
  void el.offsetWidth;
  el.classList.add(cls);
  setTimeout(()=>el.classList.remove(cls),620);
}
function bumpStat(id){
  const el=$(id);if(!el)return;
  el.classList.remove('bump');void el.offsetWidth;el.classList.add('bump');
  setTimeout(()=>el.classList.remove('bump'),640);
}

async function sha(str){
  try{
    if(window.crypto&&crypto.subtle&&crypto.subtle.digest){
      const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(str));
      return Array.from(new Uint8Array(b)).map(x=>x.toString(16).padStart(2,'0')).join('');
    }
  }catch(e){}
  let h1=0x811c9dc5>>>0,h2=0x9e3779b9>>>0;
  for(let i=0;i<str.length;i++){const c=str.charCodeAt(i);h1=Math.imul(h1^c,16777619)>>>0;h2=(Math.imul(h2+c+i,2654435761)^h1)>>>0;}
  let o='';
  for(let r=0;r<4;r++){h1=Math.imul(h1^h2,16777619)>>>0;h2=Math.imul(h2^h1,2246822519)>>>0;o+=('00000000'+h1.toString(16)).slice(-8)+('00000000'+h2.toString(16)).slice(-8);}
  return o;
}
function randSalt(){
  const a=new Uint8Array(16);
  if(window.crypto&&crypto.getRandomValues)crypto.getRandomValues(a);
  else for(let i=0;i<16;i++)a[i]=Math.floor(Math.random()*256);
  return Array.from(a).map(b=>b.toString(16).padStart(2,'0')).join('');
}
const hashPass=(p,s)=>sha('ttrizz|'+s+'|'+p);
const sessToken=(l,s,h)=>sha('sess|'+l+'|'+s+'|'+h);

let account=null,accountsCloud=false,localAccounts=[];
try{localAccounts=JSON.parse(localStorage.getItem('t8-accounts')||'[]');if(!Array.isArray(localAccounts))localAccounts=[];}catch(e){localAccounts=[];}
const saveLocalAccounts=()=>{try{localStorage.setItem('t8-accounts',JSON.stringify(localAccounts));}catch(e){}};
const authStatus=(m,k)=>{const n=$('auth-status');if(n){n.textContent=m||'';n.className='status'+(k?' '+k:'');}};
const profStatus=(m,k)=>{const n=$('prof-status');if(n){n.textContent=m||'';n.className='status'+(k?' '+k:'');}};
const adminStatus=(m,k)=>{const n=$('admin-status');if(n){n.textContent=m||'';n.className='status'+(k?' '+k:'');}};
const clean=v=>String(v||'').replace(/\s+/g,' ').trim();
const validNick=v=>v.length>=3&&v.length<=16&&/^[\wА-Яа-яЁё\-. ]+$/.test(v);

const SQL=`create table if not exists public.ttrizz_accounts (
  id bigint generated always as identity primary key,
  login text not null unique, nick text,
  salt text not null, pass_hash text,
  is_admin boolean not null default false,
  need_pass boolean not null default false,
  best_score integer not null default 0,
  wins integer not null default 0,
  games integer not null default 0,
  created_at timestamptz not null default now(),
  last_login timestamptz);
create unique index if not exists ttrizz_acc_lower on public.ttrizz_accounts (lower(login));
alter table public.ttrizz_accounts enable row level security;
create policy acc_read on public.ttrizz_accounts for select using (true);
create policy acc_ins on public.ttrizz_accounts for insert with check (true);
create policy acc_upd on public.ttrizz_accounts for update using (true) with check (true);
insert into public.ttrizz_accounts (login,nick,salt,pass_hash,is_admin,need_pass)
values ('ADM1N','ADM1N','seed',null,true,true) on conflict (login) do nothing;`;

async function probeAccounts(){
  if(!db){accountsCloud=false;return;}
  try{const{error}=await db.from(ACC_TABLE).select('id').limit(1);accountsCloud=!error;}catch(e){accountsCloud=false;}
}
async function accFind(login){
  if(accountsCloud){
    try{
      let{data}=await db.from(ACC_TABLE).select('*').eq('login',login).maybeSingle();
      if(!data&&login.toUpperCase()!==ADMIN_LOGIN){
        const r=await db.from(ACC_TABLE).select('*').ilike('login',login).limit(1);
        data=(r.data&&r.data[0])||null;
      }
      if(data)return Object.assign({},data,{src:'cloud'});
    }catch(e){}
    return null;
  }
  const a=localAccounts.find(x=>x.login===login||(login.toUpperCase()!==ADMIN_LOGIN&&x.login.toLowerCase()===login.toLowerCase()));
  return a?Object.assign({},a,{src:'local'}):null;
}
async function accInsert(row){
  const rec=Object.assign({},row,{nick:row.login});
  if(accountsCloud){
    const{data,error}=await db.from(ACC_TABLE).insert(rec).select().maybeSingle();
    if(error)throw new Error(error.message||'ОШИБКА ЗАПИСИ');
    return Object.assign({},data||rec,{src:'cloud'});
  }
  const l=Object.assign({id:Date.now(),best_score:0,wins:0,games:0},rec);
  localAccounts.push(l);saveLocalAccounts();
  return Object.assign({},l,{src:'local'});
}
async function accUpdate(login,patch){
  if(accountsCloud){
    const{data,error}=await db.from(ACC_TABLE).update(patch).eq('login',login).select().maybeSingle();
    if(error)throw new Error(error.message||'ОШИБКА ОБНОВЛЕНИЯ');
    return Object.assign({},data||patch,{src:'cloud'});
  }
  const i=localAccounts.findIndex(x=>x.login===login);
  if(i<0)throw new Error('АККАУНТ НЕ НАЙДЕН');
  localAccounts[i]=Object.assign({},localAccounts[i],patch);saveLocalAccounts();
  return Object.assign({},localAccounts[i],{src:'local'});
}
async function storeSession(a){
  const t=await sessToken(a.login,a.salt,a.pass_hash||'');
  try{localStorage.setItem('t8-session',JSON.stringify({login:a.login,token:t}));}catch(e){}
}
async function restoreSession(){
  let s=null;try{s=JSON.parse(localStorage.getItem('t8-session')||'null');}catch(e){}
  if(!s||!s.login)return false;
  const a=await accFind(s.login);
  if(!a||!a.pass_hash)return false;
  if(await sessToken(a.login,a.salt,a.pass_hash)!==s.token)return false;
  account=a;return true;
}
const isAdmin=()=>!!(account&&account.is_admin&&account.login===ADMIN_LOGIN);
function nick(){
  if(account)return account.login;
  const a=$('player-nick'),b=$('menu-nick');
  return clean((a&&a.value)||(b&&b.value))||'ИГРОК';
}
function applyAccountUI(){
  const adm=isAdmin(),n=nick();
  const set=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
  set('acc-avatar',(n[0]||'?').toUpperCase());set('acc-nick',n);
  set('acc-login',account?(account.src==='local'?'ЛОКАЛЬНЫЙ АККАУНТ':'АККАУНТ В БАЗЕ'):'РЕЗУЛЬТАТЫ НЕ В БАЗУ');
  const b=$('acc-badge');if(b){b.textContent=adm?'ADMIN':(account?'ИГРОК':'ГОСТЬ');b.className='badge'+(adm?'':' guest');}
  set('acc-stats',account?('РЕКОРД: '+(account.best_score||0)+' · ПОБЕД: '+(account.wins||0)+' · ИГР: '+(account.games||0)):'ГОСТЬ · РЕКОРД ТОЛЬКО В БРАУЗЕРЕ');
  const ba=$('btn-account');if(ba)ba.textContent=account?'ПРОФИЛЬ':'ВОЙТИ';
  show('guest-nick-box',!account);
  const pn=$('player-nick');if(pn){pn.value=n;pn.disabled=!!account;}
  const mn=$('menu-nick');if(mn&&!account&&mn.value!==n)mn.value=n;
  const sl=$('side-nick-label');if(sl)sl.textContent=account?'НИК АККАУНТА':'НИК ГОСТЯ';
  set('prof-avatar',(n[0]||'?').toUpperCase());set('prof-nick',n);
  set('prof-login',account?(account.src==='local'?'ЛОКАЛЬНЫЙ АККАУНТ':'АККАУНТ В БАЗЕ'):'ГОСТЬ');
  const pb=$('prof-badge');if(pb){pb.textContent=adm?'ADMIN':(account?'ИГРОК':'ГОСТЬ');pb.className='badge'+(adm?'':' guest');}
  set('prof-stats',account?('РЕКОРД: '+(account.best_score||0)+' · ПОБЕД: '+(account.wins||0)+' · ИГР: '+(account.games||0)):'ВОЙДИ, ЧТОБЫ ПИСАТЬ В БАЗУ');
  show('prof-pass-section',!!account);
  const lo=$('prof-logout');if(lo)lo.textContent=account?'ВЫЙТИ ИЗ АККАУНТА':'ВОЙТИ В АККАУНТ';
  show('admin-panel',isAdmin()&&!isGuest()&&!isBattle()&&gameStarted);
}
async function bumpAccount(patch){
  if(!account)return;
  try{const u=await accUpdate(account.login,patch);account=Object.assign({},account,u,{src:account.src});applyAccountUI();}catch(e){}
}
function setAuthMode(m){
  show('auth-form-login',m==='login');show('auth-form-reg',m==='reg');show('auth-form-admin',m==='admin');
  show('auth-tabs',m!=='admin');
  const a=$('auth-tab-login'),b=$('auth-tab-reg');
  if(a)a.classList.toggle('active',m==='login');
  if(b)b.classList.toggle('active',m==='reg');
  const t=$('auth-title');if(t)t.textContent=m==='admin'?'ПАРОЛЬ АДМИНА':(m==='reg'?'РЕГИСТРАЦИЯ':'ВХОД');
  authStatus('');fitStage('auth-stage');
}
function openAuth(){show('auth-screen',true);show('main-menu',false);setAuthMode('login');fitStage('auth-stage');}
function closeAuth(){show('auth-screen',false);show('main-menu',true);fitStage('menu-stage');}
async function doLogin(){
  const l=clean($('au-login').value),p=$('au-pass').value||'';
  if(!l)return authStatus('ВВЕДИ НИК','bad');
  if(l.toUpperCase()===ADMIN_LOGIN&&l!==ADMIN_LOGIN)return authStatus('АДМИН ПИШЕТСЯ РОВНО: ADM1N','bad');
  if(!p)return authStatus('ВВЕДИ ПАРОЛЬ','bad');
  authStatus('ПРОВЕРЯЕМ...','warn');
  const a=await accFind(l);
  if(!a)return authStatus('ТАКОГО НИКА НЕТ — ЗАРЕГИСТРИРУЙСЯ','bad');
  if(a.need_pass||!a.pass_hash){
    if(a.login===ADMIN_LOGIN){setAuthMode('admin');authStatus('ЗАДАЙ ПАРОЛЬ АДМИНА','warn');return;}
    authStatus('У АККАУНТА НЕТ ПАРОЛЯ','bad');return;
  }
  if(await hashPass(p,a.salt)!==a.pass_hash)return authStatus('НЕВЕРНЫЙ ПАРОЛЬ','bad');
  const u=await accUpdate(a.login,{nick:a.login,last_login:new Date().toISOString()}).catch(()=>a);
  account=Object.assign({},a,u,{src:a.src});
  await storeSession(account);applyAccountUI();closeAuth();fetchLB();
}
async function doRegister(){
  const l=clean($('au-reg-login').value);
  const p1=$('au-reg-pass').value||'',p2=$('au-reg-pass2').value||'';
  if(!validNick(l))return authStatus('НИК: 3-16 СИМВОЛОВ','bad');
  if(l.toUpperCase()===ADMIN_LOGIN)return authStatus('НИК ADM1N ЗАРЕЗЕРВИРОВАН','bad');
  if(p1.length<4)return authStatus('ПАРОЛЬ: МИН. 4 СИМВОЛА','bad');
  if(p1!==p2)return authStatus('ПАРОЛИ НЕ СОВПАДАЮТ','bad');
  authStatus('СОЗДАЁМ...','warn');
  if(await accFind(l))return authStatus('ТАКОЙ НИК УЖЕ ЗАНЯТ','bad');
  const s=randSalt(),h=await hashPass(p1,s);
  try{
    account=await accInsert({login:l,salt:s,pass_hash:h,is_admin:false,need_pass:false,best_score:0,wins:0,games:0,last_login:new Date().toISOString()});
    await storeSession(account);applyAccountUI();closeAuth();fetchLB();
  }catch(e){authStatus('ОШИБКА: '+(e.message||'НЕ УДАЛОСЬ'),'bad');}
}
async function doAdminSetup(){
  const p1=$('au-adm-pass').value||'',p2=$('au-adm-pass2').value||'';
  if(p1.length<4)return authStatus('ПАРОЛЬ: МИН. 4 СИМВОЛА','bad');
  if(p1!==p2)return authStatus('ПАРОЛИ НЕ СОВПАДАЮТ','bad');
  authStatus('СОХРАНЯЕМ...','warn');
  const s=randSalt(),h=await hashPass(p1,s);
  try{
    let a=await accFind(ADMIN_LOGIN);
    if(!a)a=await accInsert({login:ADMIN_LOGIN,salt:s,pass_hash:h,is_admin:true,need_pass:false,best_score:0,wins:0,games:0,last_login:new Date().toISOString()});
    else a=await accUpdate(ADMIN_LOGIN,{nick:ADMIN_LOGIN,salt:s,pass_hash:h,is_admin:true,need_pass:false,last_login:new Date().toISOString()});
    account=a;await storeSession(a);applyAccountUI();closeAuth();fetchLB();
  }catch(e){authStatus('ОШИБКА: '+(e.message||'НЕ УДАЛОСЬ'),'bad');}
}
function doLogout(){
  account=null;try{localStorage.removeItem('t8-session');}catch(e){}
  show('profile-modal',false);applyAccountUI();openAuth();
}
on('auth-tab-login','click',()=>setAuthMode('login'));
on('auth-tab-reg','click',()=>setAuthMode('reg'));
on('auth-do-login','click',doLogin);
on('auth-do-reg','click',doRegister);
on('auth-do-admin','click',doAdminSetup);
on('auth-admin-back','click',()=>setAuthMode('login'));
on('auth-guest','click',()=>{account=null;try{localStorage.removeItem('t8-session');}catch(e){}applyAccountUI();closeAuth();});
on('sql-copy','click',()=>copyText(SQL,'SQL СКОПИРОВАН',authStatus));
['au-login','au-pass'].forEach(id=>on(id,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();doLogin();}}));
['au-reg-login','au-reg-pass','au-reg-pass2'].forEach(id=>on(id,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();doRegister();}}));
['au-adm-pass','au-adm-pass2'].forEach(id=>on(id,'keydown',e=>{if(e.key==='Enter'){e.preventDefault();doAdminSetup();}}));
on('btn-account','click',()=>{if(!account){openAuth();return;}profStatus('');show('profile-modal',true);armDrop(0);});
on('profile-close','click',()=>{show('profile-modal',false);armDrop();});
on('prof-logout','click',doLogout);
on('prof-save-pass','click',async()=>{
  if(!account)return profStatus('НУЖЕН АККАУНТ','bad');
  const o=$('prof-old').value||'',n1=$('prof-new').value||'',n2=$('prof-new2').value||'';
  if(n1.length<4)return profStatus('МИН. 4 СИМВОЛА','bad');
  if(n1!==n2)return profStatus('ПАРОЛИ НЕ СОВПАДАЮТ','bad');
  if(account.pass_hash&&await hashPass(o,account.salt)!==account.pass_hash)return profStatus('СТАРЫЙ ПАРОЛЬ НЕВЕРНЫЙ','bad');
  const s=randSalt(),h=await hashPass(n1,s);
  try{
    account=Object.assign({},account,await accUpdate(account.login,{salt:s,pass_hash:h,need_pass:false}),{src:account.src});
    await storeSession(account);
    $('prof-old').value='';$('prof-new').value='';$('prof-new2').value='';
    profStatus('ПАРОЛЬ ИЗМЕНЁН','good');
  }catch(e){profStatus('ОШИБКА СОХРАНЕНИЯ','bad');}
});

const ROWS=20,BLOCK=30,SINGLE_COLS=10,COOP_COLS=20,BATTLE_COLS=10,BATTLE_GAP=20;
const MAX_LOBBY=10,SIDE_COLS=3,LINES_PER_LEVEL=8,DROP_SPEED=0.05,BATTLE_TIME=120000;
const FIRST_BOSS=10000,BOSS_AFTER=25000,BOSS_HP_MAX=400;
const CELL_CHARS={I:'I',O:'O',T:'T',S:'S',Z:'Z',J:'J',L:'L',BOSS:'B',RGB:'R'};
const CHAR_CELLS={I:'I',O:'O',T:'T',S:'S',Z:'Z',J:'J',L:'L',B:'BOSS',R:'RGB'};
const P1_MAP={KeyA:'left',KeyD:'right',KeyW:'rotate',KeyS:'down',Space:'drop'};
const P2_MAP={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'rotate',ArrowDown:'down',Enter:'drop',NumpadEnter:'drop'};
const EXTRA_DROP={Numpad0:'drop',Insert:'drop'};
const SHAPES={I:[[1,1,1,1]],O:[[1,1],[1,1]],T:[[0,1,0],[1,1,1]],S:[[0,1,1],[1,1,0]],Z:[[1,1,0],[0,1,1]],J:[[1,0,0],[1,1,1]],L:[[0,0,1],[1,1,1]]};
const CHEAT_2x5=[[1,1],[1,1],[1,1],[1,1],[1,1]];
const SECRET=[[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[1,1,0,0,1,1],[1,1,0,0,1,1]];
const BOSS_SHAPES={PLUS:[[0,1,0],[1,1,1],[0,1,0]],DOT:[[1]],PIMPLE:[[1,1],[1,1],[1,0]],MIRROR:[[1,1],[1,1],[0,1]],P:[[1,1,1],[1,0,0],[1,0,0]],L3:[[1,1,1]],L4:[[1,1,1,1]],T:[[1,1,1],[0,1,0],[0,1,0]],G:[[1,0],[1,1]]};
const DEF_PIECE={I:'#00e5ff',O:'#ffb000',T:'#ff1493',S:'#a8ff00',Z:'#ff4040',J:'#4d7cff',L:'#ff7a00',BOSS:'#ff1493',RGB:'#ff00ff'};
const DEF_UI={accent:'#ff1493',accent2:'#a8ff00',bg:'#0d0212',panel:'#0d0212',frame:'#3a3a3a',text:'#ffffff'};
const UI_LABELS={accent:'АКЦЕНТ 1',accent2:'АКЦЕНТ 2',bg:'ФОН',panel:'ПАНЕЛИ',frame:'РАМКИ',text:'ТЕКСТ'};
const PRESETS=[['PINK','#ff1493','#a8ff00'],['LIME','#a8ff00','#ff1493'],['CYAN','#00e5ff','#ffb000'],['AMBER','#ffb000','#00e5ff'],['TRIP','#ff2d78','#00e5ff']];
const OWNER_EXTRA=['#a8ff00','#ffb000','#00e5ff','#b04dff','#ff4040','#ff7a00','#4d7cff','#ff00ff','#7bed9f','#ffe66d'];
const TRIP_OFF={I:0,O:45,T:90,S:135,Z:180,J:225,L:270,BOSS:315,RGB:0};
const DEF_FLAGS={grid:true,ghost:true,shake:true,scan:true,roll:true,particles:true,smooth:true,trail:true,flash:true};
const FLAG_IDS={grid:'tgl-grid',ghost:'tgl-ghost',shake:'tgl-shake',scan:'tgl-scan',roll:'tgl-roll',particles:'tgl-particles',smooth:'tgl-smooth',trail:'tgl-trail',flash:'tgl-flash'};
const DEF_SPEED={start:800,step:55,min:90};
const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH_MQ='(max-width:1024px),(hover:none) and (pointer:coarse)';
const WEAK_HW=((navigator.hardwareConcurrency||8)<=4)||((navigator.deviceMemory||8)<=4);

let speed={...DEF_SPEED},flags={...DEF_FLAGS},shakeIntensity=100;
let padScale=100,boardScale=100;
let zen=false,soloZen=false;
let PIECE={...DEF_PIECE},UI={...DEF_UI},trip=false,tripHue=0,tripQ=-1;
let mode='single',seatCount=1,mySeat=0,lobbyPlayers=2;
let boards=[],pieces=[null],drops=[null],next=[null],alive=[true],playerScores=[0];
let score=0,scores=[0,0],lines=0,level=1,dropInterval=800,battleTime=BATTLE_TIME;
let nextDropAt=0;
let gameOver=false,battleEnded=false,battleWinner=-1,gameStarted=false,isPaused=false;
let bossActive=false,bossPaused=false,bossHP=BOSS_HP_MAX,bossTarget=FIRST_BOSS;
let particles=[],trails=[],flashes=[],pops=[],hue=0,pieceBag=[],bossBag=[];
let shakeTime=0,shakeDur=1,shakePower=0;
let bgImage=null,uiOpacity=75,useBg=true;
let cheat2x5=false,secretReady=false,secretBuf='';
let eggClicks=0,heartClicks=0,eggOpen=false,lbMode='single';
let matchNicks=['Игрок 1','Игрок 2'];
let localMode='coop',onlineMode='coop';
let myId=Math.random().toString(36).slice(2,10).toUpperCase();
let myRole=null,roomCode='',channel=null,partnerConnected=false,partnerNick='',cfgKnown=false;
let guestIds=[],guestNicks=[],guestConn=[];
let lastNetSend=0,lastStateAt=0,netLost=false,submitted=false;
let guestSeq=0,stateSeq=0,lastStateSeq=0,boardDirty=true,seqBySeat={};
let settingsFromGame=false,settingsPrevPaused=false,pendingRestart=null;
let quality='auto',autoLow=WEAK_HW,lowFX=false;
let lastTime=performance.now(),rafId=null,drawAcc=0;

const canvas=$('board'),ctx=canvas.getContext('2d');
const nextC=$('next'),nctx=nextC.getContext('2d');
const nextC2=$('next2'),nctx2=nextC2.getContext('2d');
const gc=$('game-container');

const isBattle=()=>mode.startsWith('battle');
const isCoop=()=>mode.startsWith('coop');
const isOnline=()=>mode.endsWith('host')||mode.endsWith('guest');
const isGuest=()=>myRole==='guest'?true:(myRole==='host'?false:mode.endsWith('guest'));
const isMulti=()=>mode!=='single';
const seats=()=>seatCount;
const arr=v=>Array.from({length:seatCount},()=>v);
const coopCols=n=>SINGLE_COLS+2*SIDE_COLS*(n-1);
const tripCss=o=>'hsl('+Math.round((tripQ+(o||0))%360)+',100%,55%)';
function ownerColor(i){if(trip)return tripCss((i*47)%360);if(i===0)return UI.accent;if(i===1)return UI.accent2;return OWNER_EXTRA[(i-2)%OWNER_EXTRA.length];}
function cellColor(t){if(trip)return tripCss(TRIP_OFF[t]||0);return t==='RGB'?'hsl('+Math.round(hue/6)*6+',100%,50%)':(PIECE[t]||PIECE.BOSS);}
const accent=()=>trip?tripCss(0):UI.accent;
const curText=()=>trip?'#ffffff':UI.text;
const boardIdx=i=>isBattle()?i:0;
const boardFor=i=>boards[boardIdx(i)];
const offX=i=>isBattle()?(i===0?0:BATTLE_COLS*BLOCK+BATTLE_GAP):0;
const mkBoard=w=>Array.from({length:ROWS},()=>Array(w).fill(null));
const rgba=(h,a)=>{let r=0,g=0,b=0;if(h.length===4){r=parseInt(h[1]+h[1],16);g=parseInt(h[2]+h[2],16);b=parseInt(h[3]+h[3],16);}else if(h.length===7){r=parseInt(h.slice(1,3),16);g=parseInt(h.slice(3,5),16);b=parseInt(h.slice(5,7),16);}return'rgba('+r+','+g+','+b+','+a+')';};
const lum=h=>h.length!==7?0:(0.299*parseInt(h.slice(1,3),16)+0.587*parseInt(h.slice(3,5),16)+0.114*parseInt(h.slice(5,7),16))/255;
const fmt=ms=>{const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
const fdate=s=>{try{return new Date(s).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit'});}catch(e){return'';}};
function wins(n){const v=Number(n)||0,a=v%10,b=v%100;let w='ПОБЕД';if(a===1&&b!==11)w='ПОБЕДА';else if(a>=2&&a<=4&&(b<12||b>14))w='ПОБЕДЫ';return v+' '+w;}
function presenceGuests(){if(!channel)return[];try{return Object.values(channel.presenceState()).flat().filter(m=>m.role==='guest').sort((a,b)=>a.ts-b.ts);}catch(e){return[];}}
const anyModal=()=>isOpen('solo-modal')||isOpen('settings-modal')||isOpen('leaders-modal')||isOpen('mp-modal')||isOpen('restart-modal')||isOpen('profile-modal');

function gravityInterval(){
  const v=Number(dropInterval);
  if(isFinite(v)&&v>=40)return v;
  const s=Number(speed.start);
  return isFinite(s)&&s>=40?s:800;
}
function armDrop(delay){
  const iv=gravityInterval();
  nextDropAt=performance.now()+(typeof delay==='number'?delay:iv);
}
function dropAllowed(){
  return gameStarted&&!gameOver&&!isPaused&&!bossPaused&&!isGuest()&&!anyModal()&&!isOpen('main-menu')&&!isOpen('auth-screen');
}
function gravityTick(){
  if(!dropAllowed()){nextDropAt=0;return;}
  const now=performance.now();
  if(!nextDropAt){nextDropAt=now+gravityInterval();return;}
  let guard=0;
  while(now>=nextDropAt&&guard++<6){
    stepGravity();
    nextDropAt+=gravityInterval();
    if(!dropAllowed()){nextDropAt=0;return;}
  }
  if(nextDropAt&&now-nextDropAt>3000)nextDropAt=now+gravityInterval();
}
setInterval(gravityTick,40);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)armDrop();});

const pMax=()=>lowFX?240:900;
const tMax=()=>lowFX?140:500;
function resolveQuality(){
  lowFX=(quality==='low')||(quality==='auto'&&autoLow);
  document.body.classList.toggle('lowfx',lowFX);
  tripQ=-1;
}
function updateQualityUI(){['auto','high','low'].forEach(k=>{const b=$('q-'+k);if(b)b.classList.toggle('active',quality===k);});}
function setQuality(q){quality=q;save();resolveQuality();updateQualityUI();}
on('q-auto','click',()=>setQuality('auto'));
on('q-high','click',()=>setQuality('high'));
on('q-low','click',()=>setQuality('low'));

function applyTrip(){
  document.body.classList.toggle('trip',trip);
  if(!trip)document.body.style.removeProperty('--trip-h');
  else document.body.style.setProperty('--trip-h',String(tripQ<0?0:tripQ));
  tripQ=-1;tiles.clear();drawNext();bossSprite();
}
function advanceTrip(d){
  tripHue=(tripHue+d*0.06)%360;
  const step=lowFX?4:1.5;
  const q=Math.floor(tripHue/step)*step;
  if(q!==tripQ){tripQ=q;document.body.style.setProperty('--trip-h',String(Math.round(q)));tiles.clear();drawNext();}
}
function svgMatrix(m,color){
  if(!m)return'';
  const cell=8,pad=2,w=m[0].length*cell+pad*2,h=m.length*cell+pad*2;let r='';
  for(let y=0;y<m.length;y++)for(let x=0;x<m[y].length;x++){
    if(!m[y][x])continue;
    const px=pad+x*cell,py=pad+y*cell;
    r+='<rect x="'+px+'" y="'+py+'" width="'+cell+'" height="'+cell+'" fill="'+color+'" stroke="#000"/>';
    r+='<rect x="'+px+'" y="'+py+'" width="'+cell+'" height="1.5" fill="rgba(255,255,255,.5)"/>';
  }
  return '<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">'+r+'</svg>';
}
const svgPiece=(t,c)=>svgMatrix(SHAPES[t]||BOSS_SHAPES.PLUS,c);

function applyUI(){
  const r=document.documentElement.style;
  r.setProperty('--accent',UI.accent);r.setProperty('--p2',UI.accent2);r.setProperty('--bg',UI.bg);
  r.setProperty('--frame',UI.frame);r.setProperty('--text',UI.text);
  r.setProperty('--on-accent',lum(UI.accent)>0.45?'#000':'#fff');
  tiles.clear();applyOpacity(uiOpacity);drawNext();
}
function applyOpacity(v){uiOpacity=v;document.documentElement.style.setProperty('--panel',bgImage?rgba(UI.panel,v/100):UI.panel);}
function applyBg(src){if(src){document.body.style.backgroundImage='url('+src+')';document.body.classList.add('has-bg');}else{document.body.style.backgroundImage='none';document.body.classList.remove('has-bg');}applyOpacity(uiOpacity);}
function bgStatus(){const s=$('bg-status');if(s)s.textContent=bgImage?'ФОТО ЗАГРУЖЕНО':'ФОН НЕ ЗАДАН';}
function applyFlags(){
  show('scanlines',flags.scan);
  const r=$('crt-roll');if(r)r.classList.toggle('hidden',!flags.roll);
  Object.keys(FLAG_IDS).forEach(k=>{const n=$(FLAG_IDS[k]);if(n)n.checked=!!flags[k];});
  if(!flags.particles)particles=[];
  if(!flags.trail)trails=[];
  if(!flags.flash)flashes=[];
}
function applyPadScale(){
  const v=Math.min(180,Math.max(70,Number(padScale)||100));
  padScale=v;
  document.documentElement.style.setProperty('--pad-scale',(v/100).toFixed(2));
  const s=$('set-pad-size');if(s)s.value=v;
  const n=$('num-pad');if(n&&document.activeElement!==n)n.value=v;
  [['pad-s',80],['pad-m',100],['pad-l',150]].forEach(([id,val])=>{const b=$(id);if(b)b.classList.toggle('active',v===val);});
  fitBoard();
}
function applyBoardScale(){
  const v=Math.min(100,Math.max(55,Number(boardScale)||100));
  boardScale=v;
  const s=$('set-board-size');if(s)s.value=v;
  const n=$('num-board');if(n&&document.activeElement!==n)n.value=v;
  [['board-s',65],['board-m',85],['board-l',100]].forEach(([id,val])=>{const b=$(id);if(b)b.classList.toggle('active',v===val);});
  fitBoard();
}
function syncSpeedControls(){
  [['set-start-speed','num-start','start'],['set-speed-step','num-step','step'],['set-min-speed','num-min','min']].forEach(([sid,nid,key])=>{
    const s=$(sid),n=$(nid);
    if(s)s.value=speed[key];
    if(n&&document.activeElement!==n)n.value=speed[key];
  });
}
function syncShakeControls(){
  const s=$('set-shake-intensity'),n=$('num-shake');
  if(s)s.value=shakeIntensity;
  if(n&&document.activeElement!==n)n.value=shakeIntensity;
}
function syncOpControls(){
  const s=$('set-ui-opacity'),n=$('num-op');
  if(s)s.value=uiOpacity;
  if(n&&document.activeElement!==n)n.value=uiOpacity;
}
function refreshSpeed(){
  if(gameStarted&&!gameOver&&!isGuest()){dropInterval=recalc();armDrop();stats();}
}
function save(){try{
  localStorage.setItem('t8-ui',JSON.stringify(UI));
  localStorage.setItem('t8-pieces',JSON.stringify(PIECE));
  localStorage.setItem('t8-speed',JSON.stringify(speed));
  localStorage.setItem('t8-flags',JSON.stringify(flags));
  localStorage.setItem('t8-op',uiOpacity);
  localStorage.setItem('t8-usebg',useBg);
  localStorage.setItem('t8-shake',shakeIntensity);
  localStorage.setItem('t8-trip',trip?'1':'0');
  localStorage.setItem('t8-quality',quality);
  localStorage.setItem('t8-padscale',padScale);
  localStorage.setItem('t8-boardscale',boardScale);
  localStorage.setItem('t8-zen',soloZen?'1':'0');
  if(bgImage&&bgImage.src)localStorage.setItem('t8-bg',bgImage.src);else localStorage.removeItem('t8-bg');
}catch(e){}}
function load(){try{
  const u=localStorage.getItem('t8-ui');if(u)UI={...DEF_UI,...JSON.parse(u)};
  const p=localStorage.getItem('t8-pieces');if(p)PIECE={...DEF_PIECE,...JSON.parse(p)};
  const s=localStorage.getItem('t8-speed');if(s)speed={...DEF_SPEED,...JSON.parse(s)};
  const f=localStorage.getItem('t8-flags');if(f)flags={...DEF_FLAGS,...JSON.parse(f)};
  const o=localStorage.getItem('t8-op');if(o)uiOpacity=parseInt(o)||75;
  const ub=localStorage.getItem('t8-usebg');if(ub!==null)useBg=ub==='true';
  const sh=localStorage.getItem('t8-shake');if(sh!==null&&!isNaN(parseInt(sh)))shakeIntensity=parseInt(sh);
  const ps=localStorage.getItem('t8-padscale');if(ps!==null&&!isNaN(parseInt(ps)))padScale=parseInt(ps);
  const bs=localStorage.getItem('t8-boardscale');if(bs!==null&&!isNaN(parseInt(bs)))boardScale=Math.min(100,Math.max(55,parseInt(bs)));
  soloZen=localStorage.getItem('t8-zen')==='1';
  trip=localStorage.getItem('t8-trip')==='1';
  const q=localStorage.getItem('t8-quality');if(q==='auto'||q==='high'||q==='low')quality=q;
  const bg=localStorage.getItem('t8-bg');
  if(bg){const i=new Image();i.onload=()=>{bgImage=i;applyBg(i.src);bgStatus();};i.onerror=()=>{try{localStorage.removeItem('t8-bg');}catch(e){}};i.src=bg;}
  const n=localStorage.getItem('t8-nick');
  if(n){const a=$('menu-nick'),b=$('player-nick');if(a)a.value=n;if(b)b.value=n;}
}catch(e){}}

function wireNum(cfg){
  const s=$(cfg.slider),n=$(cfg.num),r=$(cfg.rst);
  const apply=v=>{
    v=Math.round(Number(v));
    if(!isFinite(v))v=cfg.def;
    v=Math.min(cfg.max,Math.max(cfg.min,v));
    cfg.set(v);cfg.sync();
    if(cfg.after)cfg.after();
    save();
  };
  if(s)s.addEventListener('input',e=>apply(e.target.value));
  if(n){
    n.addEventListener('change',e=>apply(e.target.value));
    n.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply(n.value);n.blur();}});
  }
  if(r)r.addEventListener('click',()=>apply(cfg.def));
  cfg.apply=apply;
  return cfg;
}
const NUM_CFG={
  start:wireNum({slider:'set-start-speed',num:'num-start',rst:'rst-start',min:100,max:3000,def:DEF_SPEED.start,
    set:v=>{speed.start=v;},sync:syncSpeedControls,after:refreshSpeed}),
  step:wireNum({slider:'set-speed-step',num:'num-step',rst:'rst-step',min:0,max:500,def:DEF_SPEED.step,
    set:v=>{speed.step=v;},sync:syncSpeedControls,after:refreshSpeed}),
  min:wireNum({slider:'set-min-speed',num:'num-min',rst:'rst-min',min:20,max:1000,def:DEF_SPEED.min,
    set:v=>{speed.min=v;},sync:syncSpeedControls,after:refreshSpeed}),
  shake:wireNum({slider:'set-shake-intensity',num:'num-shake',rst:'rst-shake',min:0,max:200,def:100,
    set:v=>{shakeIntensity=v;},sync:syncShakeControls}),
  op:wireNum({slider:'set-ui-opacity',num:'num-op',rst:'rst-op',min:20,max:100,def:75,
    set:v=>{uiOpacity=v;applyOpacity(v);},sync:syncOpControls}),
  pad:wireNum({slider:'set-pad-size',num:'num-pad',rst:'rst-pad',min:70,max:180,def:100,
    set:v=>{padScale=v;},sync:()=>applyPadScale()}),
  board:wireNum({slider:'set-board-size',num:'num-board',rst:'rst-board',min:55,max:100,def:100,
    set:v=>{boardScale=v;},sync:()=>applyBoardScale()})
};
on('pad-s','click',()=>NUM_CFG.pad.apply(80));
on('pad-m','click',()=>NUM_CFG.pad.apply(100));
on('pad-l','click',()=>NUM_CFG.pad.apply(150));
on('board-s','click',()=>NUM_CFG.board.apply(65));
on('board-m','click',()=>NUM_CFG.board.apply(85));
on('board-l','click',()=>NUM_CFG.board.apply(100));
Object.keys(FLAG_IDS).forEach(k=>on(FLAG_IDS[k],'change',e=>{
  flags[k]=e.target.checked;
  if(k==='smooth'&&!flags.smooth){
    for(let i=0;i<seats();i++){
      const d=drops[i];if(!d)continue;
      while(!collide({type:d.type,matrix:d.matrix,x:d.x,y:d.y+1,owner:i}))d.y++;
      d.animOffset=0;
    }
  }
  applyFlags();save();
}));
on('use-bg-in-board','change',e=>{useBg=e.target.checked;save();});
on('bg-upload','change',e=>{
  const f=e.target.files[0];if(!f)return;
  const r=new FileReader();
  r.onload=ev=>{const i=new Image();i.onload=()=>{bgImage=i;applyBg(i.src);bgStatus();save();};i.src=ev.target.result;};
  r.readAsDataURL(f);e.target.value='';
});
on('bg-reset','click',()=>{bgImage=null;applyBg(null);bgStatus();save();});
on('settings-reset','click',()=>{
  if(!confirm('Сбросить все настройки?'))return;
  PIECE={...DEF_PIECE};UI={...DEF_UI};flags={...DEF_FLAGS};
  useBg=true;bgImage=null;trip=false;quality='auto';
  NUM_CFG.start.apply(DEF_SPEED.start);
  NUM_CFG.step.apply(DEF_SPEED.step);
  NUM_CFG.min.apply(DEF_SPEED.min);
  NUM_CFG.shake.apply(100);
  NUM_CFG.op.apply(75);
  NUM_CFG.pad.apply(100);
  NUM_CFG.board.apply(100);
  applyBg(null);applyUI();applyFlags();applyTrip();resolveQuality();updateQualityUI();bgStatus();
  buildColors();buildUIColors();buildPresets();save();
  if(gameStarted&&!isGuest())reset();
  flash('settings-reset','good');
});

function soloUI(){
  const a=$('solo-mode-normal'),b=$('solo-mode-zen');
  if(a)a.classList.toggle('active',!soloZen);
  if(b)b.classList.toggle('active',soloZen);
  const st=$('solo-start');
  if(st){st.textContent=soloZen?'☯ НАЧАТЬ МЕДИТАЦИЮ':'▶ НАЧАТЬ ИГРУ';st.classList.toggle('zen',soloZen);}
}
function setSoloZen(v){soloZen=v;soloUI();save();}
function openSolo(){soloUI();nextDropAt=0;show('solo-modal',true);}
function closeSolo(){show('solo-modal',false);armDrop();}
on('solo-mode-normal','click',()=>setSoloZen(false));
on('solo-mode-zen','click',()=>setSoloZen(true));
on('solo-close','click',closeSolo);
on('solo-start','click',()=>{closeSolo();startSingle();});

function buildPresets(){
  const box=$('theme-presets');if(!box)return;box.innerHTML='';
  PRESETS.forEach(([name,a,a2])=>{
    const b=document.createElement('button');
    b.className='swatch'+(UI.accent.toLowerCase()===a?' active':'');
    b.innerHTML='<i style="background:'+(name==='TRIP'?'linear-gradient(90deg,#ff004c,#ffe600,#3cff00,#00e5ff,#ff00d0)':a)+'"></i>'+name;
    b.addEventListener('click',()=>{UI.accent=a;UI.accent2=a2;trip=(name==='TRIP');applyUI();applyTrip();buildUIColors();buildPresets();save();});
    box.appendChild(b);
  });
}
function buildUIColors(){
  const box=$('ui-colors-panel');if(!box)return;box.innerHTML='';
  Object.keys(UI_LABELS).forEach(k=>{
    const it=document.createElement('div');it.className='citem';
    const inp=document.createElement('input');inp.type='color';inp.value=UI[k];
    inp.addEventListener('input',()=>{UI[k]=inp.value;applyUI();buildPresets();save();});
    const l=document.createElement('span');l.textContent=UI_LABELS[k];
    it.appendChild(inp);it.appendChild(l);box.appendChild(it);
  });
}
function buildColors(){
  const box=$('colors-panel');if(!box)return;box.innerHTML='';
  Object.keys(DEF_PIECE).filter(k=>k!=='RGB').forEach(t=>{
    const it=document.createElement('div');it.className='citem';
    const pv=document.createElement('span');pv.className='prev';pv.innerHTML=svgPiece(t,PIECE[t]);
    const inp=document.createElement('input');inp.type='color';inp.value=PIECE[t];
    inp.addEventListener('input',()=>{PIECE[t]=inp.value;pv.innerHTML=svgPiece(t,PIECE[t]);tiles.clear();save();drawNext();bossSprite();});
    const l=document.createElement('span');l.textContent=t==='BOSS'?'BOSS ★':t;
    it.appendChild(pv);it.appendChild(inp);it.appendChild(l);box.appendChild(it);
  });
}

function openSettings(){
  if(gameStarted&&!isGuest()&&!gameOver){settingsFromGame=true;settingsPrevPaused=isPaused;if(!isPaused){isPaused=true;pauseBtn();sendState(true);}}
  else settingsFromGame=false;
  nextDropAt=0;show('settings-modal',true);
}
function closeSettings(){
  show('settings-modal',false);
  if(settingsFromGame){isPaused=settingsPrevPaused;pauseBtn();sendState(true);settingsFromGame=false;}
  armDrop();fitBoard();
}
function openLeaders(){show('leaders-modal',true);nextDropAt=0;fetchLB();}
function closeLeaders(){show('leaders-modal',false);armDrop();}
on('btn-settings','click',openSettings);
on('settings-toggle','click',openSettings);
on('settings-close','click',closeSettings);
on('btn-leaders','click',openLeaders);
on('leaders-close','click',closeLeaders);
function openMp(){show('mp-modal',true);nextDropAt=0;lobbyUI();}
function closeMp(){if(channel)leaveRoom();show('mp-modal',false);armDrop();}
on('mp-close','click',closeMp);
on('btn-multiplayer','click',openMp);
on('mp-tab-local','click',()=>{$('mp-tab-local').classList.add('active');$('mp-tab-online').classList.remove('active');show('mp-pane-local',true);show('mp-pane-online',false);});
on('mp-tab-online','click',()=>{$('mp-tab-online').classList.add('active');$('mp-tab-local').classList.remove('active');show('mp-pane-online',true);show('mp-pane-local',false);if(!db)mpStatus('ОНЛАЙН НЕДОСТУПЕН. ИГРАЙ ЛОКАЛЬНО.','bad');});
on('local-mode-coop','click',()=>{localMode='coop';$('local-mode-coop').classList.add('active');$('local-mode-battle').classList.remove('active');});
on('local-mode-battle','click',()=>{localMode='battle';$('local-mode-battle').classList.add('active');$('local-mode-coop').classList.remove('active');});
on('online-mode-coop','click',()=>{if(myRole==='guest')return;onlineMode='coop';lobbyUI();});
on('online-mode-battle','click',()=>{if(myRole==='guest')return;onlineMode='battle';lobbyUI();});
function lpUI(){
  $('lp-val').textContent=lobbyPlayers;
  $('lp-cols').textContent=coopCols(lobbyPlayers);
  $('mp-players-row').style.display=onlineMode==='coop'?'flex':'none';
  $('lp-minus').disabled=myRole==='guest'||lobbyPlayers<=2;
  $('lp-plus').disabled=myRole==='guest'||lobbyPlayers>=MAX_LOBBY;
}
on('lp-minus','click',()=>{if(myRole==='guest')return;lobbyPlayers=Math.max(2,lobbyPlayers-1);hostLobby();});
on('lp-plus','click',()=>{if(myRole==='guest')return;lobbyPlayers=Math.min(MAX_LOBBY,lobbyPlayers+1);hostLobby();});
function hostLobby(){
  seatCount=lobbyPlayers;
  guestConn=Array.from({length:seatCount-1},(_,i)=>!!guestConn[i]);
  guestIds=guestIds.slice(0,seatCount-1);guestNicks=guestNicks.slice(0,seatCount-1);
  matchNicks=Array.from({length:seatCount},(_,i)=>matchNicks[i]||('Игрок '+(i+1)));
  sendCfg();lpUI();lobbyUI();
}
function sendCfg(){if(channel&&myRole==='host'){try{channel.send({type:'broadcast',event:'cfg',payload:{n:seatCount}});}catch(e){}}}

function syncNickInput(src){
  if(account){src.value=account.login;return;}
  const v=src.value,o=$('player-nick'),m=$('menu-nick');
  if(o&&o!==src)o.value=v;
  if(m&&m!==src)m.value=v;
  try{localStorage.setItem('t8-nick',clean(v));}catch(e){}
  if(channel){try{channel.track({id:myId,role:myRole,nick:nick(),ts:Date.now()});}catch(e){}}
  syncNicks();sendState(true);applyAccountUI();
}
on('player-nick','input',e=>syncNickInput(e.target));
on('menu-nick','input',e=>syncNickInput(e.target));
on('menu-nick','keydown',e=>{if(e.key==='Enter'){e.preventDefault();openSolo();}});
function syncNicks(){
  if(!isOnline())return;
  if(isGuest())matchNicks[mySeat]=nick();
  else{matchNicks[0]=nick();for(let i=1;i<seatCount;i++)matchNicks[i]=guestNicks[i-1]||('Игрок '+(i+1));}
  battleHud();
}
on('easter-egg-trigger','click',e=>{
  e.currentTarget.blur();
  if(eggOpen){eggOpen=false;eggClicks=0;heartClicks=0;show('credits-panel',false);show('final-credit',false);fitStage('menu-stage');return;}
  if(eggClicks<13)eggClicks++;
  if(eggClicks===13){eggOpen=true;show('credits-panel',true);fitStage('menu-stage');}
});
on('heart-trigger','click',()=>{if(!eggOpen)return;if(heartClicks<6)heartClicks++;if(heartClicks===6){show('final-credit',true);fitStage('menu-stage');}});
on('admin-clear','click',()=>{
  if(!isAdmin()||isGuest()||isBattle()||!boards.length)return;
  boards[0]=mkBoard(boards[0][0].length);boardDirty=true;score+=100;stats();sendState(true);flash('admin-clear','good');
});
on('admin-squares','click',()=>{
  if(!isAdmin()||isGuest())return;
  cheat2x5=!cheat2x5;
  $('admin-squares').textContent=cheat2x5?'ВЫКЛЮЧИТЬ ЧИТЫ':'ФИГУРА 2x5';
});
on('admin-apply-score','click',async()=>{
  if(!isAdmin())return;
  if(!db){adminStatus('БАЗА НЕДОСТУПНА','bad');return;}
  const t=clean($('admin-target-nick').value),v=parseInt($('admin-set-score').value);
  if(!t||isNaN(v)){adminStatus('ВВЕДИ НИК И ОЧКИ','bad');return;}
  try{
    const{data}=await db.from('leaderboard').select('score').eq('name',t).maybeSingle();
    if(data)await db.from('leaderboard').update({score:v}).eq('name',t);
    else await db.from('leaderboard').insert({name:t,score:v});
    fetchLB();adminStatus('ОЧКИ '+v+' → '+t,'good');
  }catch(e){adminStatus('ОШИБКА БАЗЫ','bad');}
});
on('admin-apply-nick','click',async()=>{
  if(!isAdmin())return;
  if(!db){adminStatus('БАЗА НЕДОСТУПНА','bad');return;}
  const t=clean($('admin-target-nick').value),n=clean($('admin-new-nick').value);
  if(!t||!n){adminStatus('ВВЕДИ ОБА НИКА','bad');return;}
  try{await db.from('leaderboard').update({name:n}).eq('name',t);fetchLB();adminStatus(t+' → '+n,'good');}
  catch(e){adminStatus('ОШИБКА БАЗЫ','bad');}
});

function setLb(m){
  lbMode=m;
  [['lb-tab-single','single'],['lb-tab-coop','coop'],['lb-tab-battle','battle'],['mlb-tab-single','single'],['mlb-tab-coop','coop'],['mlb-tab-battle','battle']]
    .forEach(([id,v])=>{const e=$(id);if(e)e.classList.toggle('active',m===v);});
  fetchLB();
}
['single','coop','battle'].forEach(m=>{on('lb-tab-'+m,'click',()=>setLb(m));on('mlb-tab-'+m,'click',()=>setLb(m));});
function lbHTML(h){const a=$('leaderboard-list'),b=$('leaders-modal-list');if(a)a.innerHTML=h;if(b)b.innerHTML=h;}
const getLocal=k=>{try{return JSON.parse(localStorage.getItem('t8-best-'+k)||'null');}catch(e){return null;}};
const setLocal=(k,o)=>{try{localStorage.setItem('t8-best-'+k,JSON.stringify(o));}catch(e){}};
function renderLB(d,kind){
  if(!d||!d.length){lbHTML('<div class="empty">ПОКА ПУСТО</div>');return;}
  let h='';
  d.forEach((e,i)=>{
    if(kind==='single')h+='<div class="lrow"><span class="lrank">'+(i+1)+'.</span><span class="lname">'+esc(e.name)+'</span><span class="lscore">'+(Number(e.score)||0)+'</span></div>';
    else if(kind==='coop')h+='<div class="lrow"><span class="lrank">'+(i+1)+'.</span><div class="lstack"><div class="lline"><span class="lname">'+esc(e.nick1)+'</span><span class="lscore">'+(Number(e.score)||0)+'</span></div><div class="lline"><span class="lname lsub">'+esc(e.nick2)+'</span><span class="ldate">'+fdate(e.played_at)+'</span></div></div></div>';
    else h+='<div class="lrow"><span class="lrank">'+(i+1)+'.</span><span class="lname">'+esc(e.nick)+'</span><span class="lscore">'+wins(e.wins)+'</span></div>';
  });
  lbHTML(h);
}
function localFallback(){
  const d=getLocal(lbMode),n=$('lb-note');
  if(n)n.textContent=account?'НЕТ СВЯЗИ · ЛОКАЛЬНО':'ГОСТЬ · В БАЗУ НЕ ПИШЕТСЯ';
  if(!d){lbHTML('<div class="empty">ПОКА ПУСТО · СЫГРАЙ ПЕРВЫМ!</div>');return;}
  renderLB([d],lbMode);
}
async function fetchLB(){
  lbHTML('<div class="empty">ЗАГРУЗКА...</div>');
  const n=$('lb-note');if(n)n.textContent=account?'':'ГОСТЬ · РЕЗУЛЬТАТЫ НЕ В БАЗУ';
  if(!db){localFallback();return;}
  try{
    if(lbMode==='single'){const{data,error}=await db.from('leaderboard').select('name, score').order('score',{ascending:false}).limit(20);if(error)throw error;renderLB(data,'single');}
    else if(lbMode==='coop'){const{data,error}=await db.from('coop_leaderboard').select('nick1, nick2, score, played_at').order('score',{ascending:false}).limit(20);if(error)throw error;renderLB(data,'coop');}
    else{const{data,error}=await db.from('battle_leaderboard').select('nick, wins').order('wins',{ascending:false}).limit(20);if(error)throw error;renderLB(data,'battle');}
  }catch(e){localFallback();}
}
async function subSingle(v){
  if(zen)return;
  if(v<=0)return;
  const name=nick(),p=getLocal('single');
  if(!p||v>p.score)setLocal('single',{name,score:v});
  if(!account)return;
  if((account.best_score||0)<v)bumpAccount({best_score:v});
  if(!db)return;
  try{
    const{data}=await db.from('leaderboard').select('score').eq('name',name).maybeSingle();
    if(data){if(v>data.score)await db.from('leaderboard').update({score:v}).eq('name',name);}
    else await db.from('leaderboard').insert({name,score:v});
    if(lbMode==='single')fetchLB();
  }catch(e){}
}
async function subCoop(v){
  if(seatCount>2)return;
  const a=(matchNicks[0]||'Игрок 1').trim(),b=(matchNicks[1]||'Игрок 2').trim();
  const pair=[a,b].sort((x,y)=>x.localeCompare(y,'ru'));
  const p=getLocal('coop');
  if(!p||v>p.score)setLocal('coop',{nick1:pair[0],nick2:pair[1],score:v,played_at:new Date().toISOString()});
  if(!account)return;
  if((account.best_score||0)<v)bumpAccount({best_score:v});
  if(!db)return;
  try{
    const{data}=await db.from('coop_leaderboard').select('id, score').eq('nick1',pair[0]).eq('nick2',pair[1]).maybeSingle();
    if(data){if(v>data.score)await db.from('coop_leaderboard').update({score:v,played_at:new Date().toISOString()}).eq('id',data.id);}
    else await db.from('coop_leaderboard').insert({nick1:pair[0],nick2:pair[1],score:v});
    if(lbMode==='coop')fetchLB();
  }catch(e){}
}
async function subBattle(){
  if(battleWinner!==0&&battleWinner!==1)return;
  const n=(matchNicks[battleWinner]||'Игрок').trim(),p=getLocal('battle');
  if(p&&p.nick===n)setLocal('battle',{nick:n,wins:(Number(p.wins)||0)+1});
  else if(!p)setLocal('battle',{nick:n,wins:1});
  if(!account)return;
  const won=(isGuest()&&battleWinner===mySeat)||(!isGuest()&&battleWinner===0);
  if(won)bumpAccount({wins:(account.wins||0)+1});
  if(!db)return;
  try{
    const{data}=await db.from('battle_leaderboard').select('id, wins').eq('nick',n).maybeSingle();
    if(data)await db.from('battle_leaderboard').update({wins:(Number(data.wins)||0)+1}).eq('id',data.id);
    else await db.from('battle_leaderboard').insert({nick:n,wins:1});
    if(lbMode==='battle')fetchLB();
  }catch(e){}
}

function layout(){
  if(isBattle()){boards=[mkBoard(BATTLE_COLS),mkBoard(BATTLE_COLS)];canvas.width=BATTLE_COLS*BLOCK*2+BATTLE_GAP;}
  else if(isCoop()){const c=isOnline()?coopCols(seatCount):COOP_COLS;boards=[mkBoard(c)];canvas.width=c*BLOCK;}
  else{boards=[mkBoard(SINGLE_COLS)];canvas.width=SINGLE_COLS*BLOCK;}
  canvas.height=ROWS*BLOCK;
  ctx.imageSmoothingEnabled=false;
  boardDirty=true;fitBoard();
}
function fitStage(id){
  const s=$(id);if(!s)return;
  s.style.transform='scale(1)';
  const w=s.offsetWidth||1,h=s.offsetHeight||1;
  s.style.transform='scale('+Math.min(1,(innerWidth-16)/w,(innerHeight-16)/h)+')';
}
function fitBoard(){
  if(!canvas.height)return;
  const touch=matchMedia(TOUCH_MQ).matches;
  const aspect=canvas.width/canvas.height;
  let aw,ah;
  if(touch){
    let used=0;
    ['top-bar','mode-chip','battle-hud','boss-hud','mobile-controls','mp-pads','side-panel'].forEach(id=>{
      const e=$(id);if(e&&e.offsetParent)used+=e.offsetHeight;
    });
    used+=26;
    ah=Math.max(150,innerHeight-used);
    aw=Math.max(110,innerWidth-12);
  }else{
    const lb=$('lb-panel'),sb=$('side-panel'),c=$('game-center');
    const lw=(lb&&lb.offsetParent)?lb.offsetWidth:200,sw=(sb&&sb.offsetParent)?sb.offsetWidth:180;
    aw=innerWidth-24-24-6-lw-sw-32;
    let other=0;
    if(c)[...c.children].forEach(e=>{if(e.id!=='game-area'&&e.offsetParent)other+=e.offsetHeight+8;});
    ah=innerHeight-24-24-(other||44)-12;
  }
  ah=Math.max(140,ah);aw=Math.max(110,aw);
  const scale=touch?Math.min(1,Math.max(.55,(Number(boardScale)||100)/100)):1;
  const h=Math.min(ah,aw/aspect)*scale,w=h*aspect;
  canvas.style.width=Math.floor(w)+'px';
  canvas.style.height=Math.floor(h)+'px';
}
addEventListener('resize',()=>{fitStage('menu-stage');fitStage('auth-stage');fitBoard();});
addEventListener('orientationchange',()=>setTimeout(()=>{fitStage('menu-stage');fitStage('auth-stage');fitBoard();},250));

function active(i){
  if(i>=seatCount)return false;
  if(mode==='single')return i===0;
  if(mode==='coop-local'||mode==='battle-local')return true;
  if(mode==='coop-host'||mode==='battle-host')return i===0?true:!!guestConn[i-1];
  return true;
}
const canPlay=i=>active(i)&&alive[i];
function bagPull(bag,keys){if(!bag.length){const f=[...keys];for(let i=f.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[f[i],f[j]]=[f[j],f[i]];}bag.push(...f);}return bag.pop();}
function spawnX(i,w){
  const cols=boards[0]?boards[0][0].length:SINGLE_COLS;
  if(isCoop()){const z=Math.floor(cols/seatCount),base=i*z;return Math.max(0,Math.min(cols-w,base+Math.floor((z-w)/2)));}
  return Math.floor((SINGLE_COLS-w)/2);
}
function newPiece(i){
  let t,m;
  if(!isBattle()&&cheat2x5){t='RGB';m=CHEAT_2x5.map(r=>[...r]);}
  else if(!isBattle()&&secretReady){secretReady=false;t='O';m=SECRET.map(r=>[...r]);}
  else if(!isBattle()&&bossActive){t='BOSS';m=BOSS_SHAPES[bagPull(bossBag,Object.keys(BOSS_SHAPES))].map(r=>[...r]);}
  else{const k=bagPull(pieceBag,Object.keys(SHAPES));t=k;m=SHAPES[k].map(r=>[...r]);}
  return{type:t,matrix:m,x:spawnX(i,m[0].length),y:0,owner:i};
}
function rotate(m){const n=m.length,w=m[0].length,r=Array.from({length:w},()=>Array(n).fill(0));for(let y=0;y<n;y++)for(let x=0;x<w;x++)r[x][n-1-y]=m[y][x];return r;}
function blocked(px,py,o){const b=boardFor(o);if(!b)return true;const w=b[0].length;if(px<0||px>=w||py>=ROWS)return true;return py>=0&&!!b[py][px];}
function collide(p){for(let y=0;y<p.matrix.length;y++)for(let x=0;x<p.matrix[y].length;x++){if(p.matrix[y][x]&&blocked(p.x+x,p.y+y,p.owner))return true;}return false;}
function ghostY(i){const p=pieces[i];if(!p)return 0;let y=p.y;const pr={type:p.type,matrix:p.matrix,x:p.x,y,owner:i};for(;;){pr.y=y+1;if(collide(pr))break;y++;}return y;}
function merge(b,p){p.matrix.forEach((row,y)=>row.forEach((v,x)=>{const py=p.y+y,px=p.x+x;if(v&&py>=0&&py<ROWS&&px>=0&&px<b[0].length)b[py][px]=p.type;}));boardDirty=true;}
function overlaps(p){const b=boardFor(p.owner);if(!b)return false;for(let y=0;y<p.matrix.length;y++)for(let x=0;x<p.matrix[y].length;x++){if(!p.matrix[y][x])continue;const py=p.y+y,px=p.x+x;if(py>=0&&py<ROWS&&px>=0&&px<b[0].length&&b[py][px])return true;}return false;}
function settle(){
  for(let pass=0;pass<2;pass++){
    let ch=false;
    for(let i=0;i<seats();i++){
      const p=pieces[i];if(!p||!canPlay(i)||!overlaps(p))continue;
      const oy=p.y;let ok=false;
      for(let u=1;u<=6;u++){p.y=oy-u;if(!overlaps(p)){ok=true;break;}}
      if(ok)continue;
      p.y=oy;merge(boardFor(i),p);pieces[i]=null;clearLines(boardIdx(i),i);spawn(i);ch=true;
    }
    if(!ch)break;
  }
}
function endGame(){
  if(gameOver)return;
  gameOver=true;nextDropAt=0;shake(6,320);
  if(!zen&&!isGuest()&&!submitted){submitted=true;if(mode==='single')subSingle(score);else if(isCoop())subCoop(score);}
  sendState(true);modeUI();
}
function endBattle(force){
  if(battleEnded)return;
  battleEnded=true;gameOver=true;nextDropAt=0;
  battleWinner=(force===0||force===1)?force:(scores[0]===scores[1]?-1:(scores[0]>scores[1]?0:1));
  shake(6,320);
  if(!isGuest()&&!submitted){submitted=true;subBattle();}
  battleHud();sendState(true);modeUI();
}
function kill(i){
  if(isGuest()){alive[i]=false;pieces[i]=null;drops[i]=null;next[i]=null;modeUI();drawNext();return;}
  if(isBattle()){endBattle(1-i);return;}
  if(!alive[i])return;
  alive[i]=false;pieces[i]=null;drops[i]=null;next[i]=null;shake(6,300);
  const others=[...Array(seats()).keys()].some(j=>j!==i&&active(j)&&alive[j]);
  if(!others)endGame();
  modeUI();drawNext();sendState(true);
}
function spawn(i){
  if(!canPlay(i)){pieces[i]=null;next[i]=null;return;}
  const p=next[i]||newPiece(i);
  p.x=spawnX(i,p.matrix[0].length);p.y=0;p.owner=i;pieces[i]=p;next[i]=newPiece(i);
  if(collide(p)){pieces[i]=null;kill(i);return;}
  drawNext();
}
function lockPiece(i){
  const p=pieces[i];if(!p)return;
  merge(boardFor(i),p);pieces[i]=null;
  settle();clearLines(boardIdx(i),i);spawn(i);armDrop();
}
function stepGravity(){
  const landed=[];
  for(let i=0;i<seats();i++){
    if(!canPlay(i)||!pieces[i])continue;
    const p=pieces[i];p.y++;
    if(collide(p)){p.y--;landed.push(i);}
  }
  if(!landed.length)return;
  landed.forEach(i=>{if(pieces[i]){merge(boardFor(i),pieces[i]);pieces[i]=null;}});
  settle();
  landed.forEach(i=>{if(canPlay(i))clearLines(boardIdx(i),i);});
  landed.forEach(i=>spawn(i));
}
function hardDrop(i){
  if(!canPlay(i)||drops[i]||!pieces[i])return;
  const p=pieces[i],fy=ghostY(i);
  if(p.type==='RGB'||fy<=p.y||!flags.smooth){
    const l={type:p.type,matrix:p.matrix,x:p.x,y:fy,owner:i};
    burst(l);shake(5,170);merge(boardFor(i),l);pieces[i]=null;
    sendFx({t:'land',p:{t:l.type,m:l.matrix,x:l.x,y:l.y},o:i});
    settle();clearLines(boardIdx(i),i);spawn(i);armDrop();return;
  }
  drops[i]={type:p.type,matrix:p.matrix,x:p.x,y:p.y,startY:p.y,animOffset:0,owner:i};
  pieces[i]=null;spawn(i);armDrop();
}
function finishDrop(i,d){
  const l={type:d.type,matrix:d.matrix,x:d.x,y:d.y,owner:i};
  burst(l);shake(5,170);merge(boardFor(i),l);drops[i]=null;
  sendFx({t:'land',p:{t:l.type,m:l.matrix,x:l.x,y:l.y},o:i});
  settle();clearLines(boardIdx(i),i);armDrop();
}
function updateDrops(dt){
  for(let i=0;i<seats();i++){
    const d=drops[i];if(!d)continue;
    d.animOffset+=dt*DROP_SPEED;trail(d);
    let landed=false;
    for(;;){
      if(collide({type:d.type,matrix:d.matrix,x:d.x,y:d.y+1,owner:i})){landed=true;break;}
      if(d.animOffset<1)break;
      d.y++;d.animOffset-=1;
    }
    if(landed){d.animOffset=0;finishDrop(i,d);}
  }
}
function guestDrops(dt){
  for(let i=0;i<seats();i++){
    const d=drops[i];if(!d)continue;
    if(!flags.smooth){while(!collide({type:d.type,matrix:d.matrix,x:d.x,y:d.y+1,owner:i}))d.y++;d.animOffset=0;continue;}
    d.animOffset+=dt*DROP_SPEED;trail(d);
    while(d.animOffset>=1){
      if(collide({type:d.type,matrix:d.matrix,x:d.x,y:d.y+1,owner:i})){d.animOffset=0;break;}
      d.y++;d.animOffset-=1;
    }
  }
}
function act(i,a){
  if(!canPlay(i))return;
  if(a==='drop'){hardDrop(i);return;}
  const p=pieces[i];if(!p)return;
  if(a==='left'||a==='right'){const dx=a==='left'?-1:1;p.x+=dx;if(collide(p))p.x-=dx;}
  else if(a==='rotate'){
    const om=p.matrix,ox=p.x;p.matrix=rotate(p.matrix);
    for(const k of[0,-1,1,-2,2]){p.x=ox+k;if(!collide(p))return;}
    p.matrix=om;p.x=ox;
  }
  else if(a==='down'){p.y++;if(collide(p)){p.y--;lockPiece(i);}else armDrop();}
}
function input(t,a){
  if(!gameStarted||gameOver||isPaused||bossPaused||anyModal()||isOpen('main-menu')||isOpen('auth-screen'))return;
  if(isGuest()){if(t!==mySeat)return;guestSeq++;sendInput(mySeat,a,guestSeq);return;}
  act(t,a);if(isOnline())sendState(true);
}

function bossUI(){
  const p=Math.max(0,bossHP/BOSS_HP_MAX*100);
  const a=$('boss-hud-fill'),b=$('boss-modal-fill');
  if(a)a.style.width=p+'%';if(b)b.style.width=p+'%';
  const t=Math.max(0,bossHP)+'/'+BOSS_HP_MAX;
  const c=$('boss-hud-text'),d=$('boss-modal-text');
  if(c)c.textContent=t;if(d)d.textContent=t.replace('/',' / ');
}
function bossModal(){
  const g=isGuest();
  show('boss-modal',bossActive&&bossPaused&&!isBattle());
  show('btn-start-boss',!g);show('boss-wait',g);show('boss-hud',bossActive&&!isBattle());
}
function checkBoss(){if(zen||isBattle()||isGuest())return;if(!bossActive&&!bossPaused&&score>=bossTarget)triggerBoss();}
function triggerBoss(){
  if(zen||isGuest()||isBattle())return;
  bossActive=true;bossPaused=true;bossHP=BOSS_HP_MAX;nextDropAt=0;
  bossUI();bossModal();shake(7,350);sendFx({t:'boss'});sendState(true);fitBoard();
}
function startBoss(){
  if(zen||isGuest()||isBattle())return;
  bossHP=BOSS_HP_MAX;bossActive=true;bossPaused=false;bossBag=[];
  boards[0]=mkBoard(boards[0][0].length);boardDirty=true;
  particles=[];trails=[];flashes=[];pops=[];
  drops=arr(null);pieces=arr(null);next=arr(null);
  for(let i=0;i<seats();i++)if(canPlay(i)){next[i]=newPiece(i);spawn(i);}
  dropInterval=recalc();armDrop();
  bossUI();bossModal();stats();drawNext();sendState(true);fitBoard();
}
function replaceBoss(){
  for(let i=0;i<seats();i++){
    if(drops[i]&&drops[i].type==='BOSS'){burst(drops[i]);drops[i]=null;}
    if(pieces[i]&&pieces[i].type==='BOSS')pieces[i]=newPiece(i);
    if(next[i]&&next[i].type==='BOSS')next[i]=newPiece(i);
  }
  drawNext();
}
on('btn-start-boss','click',startBoss);

function popText(txt,x,y,color){
  if(lowFX)return;
  pops.push({txt,x,y,color,life:1});
  if(pops.length>12)pops.shift();
}
function explode(row,types,bi){
  if(flags.particles){
    const ox=offX(bi);
    types.forEach((t,x)=>{
      if(!t)return;
      const c=cellColor(t),cx=ox+x*BLOCK+BLOCK/2,cy=row*BLOCK+BLOCK/2;
      for(let i=0;i<(lowFX?2:4);i++)particles.push({x:cx+(Math.random()-0.5)*BLOCK,y:cy+(Math.random()-0.5)*BLOCK,vx:(Math.random()-0.5)*8,vy:-Math.random()*5-1.5,size:BLOCK*(0.3+Math.random()*0.25),color:c,life:1});
    });
    if(particles.length>pMax())particles.splice(0,particles.length-pMax());
  }
  if(flags.flash)flashes.push({y:row,bi,life:1});
}
function clearLines(bi,trig){
  const b=boards[bi];if(!b)return;
  let n=0;const fx=[];let lastRow=ROWS-1;
  for(let y=ROWS-1;y>=0;y--){
    if(b[y].every(c=>c)){
      const t=b[y].slice();explode(y,t,bi);
      fx.push({y,c:t.map(v=>CELL_CHARS[v]||'B').join('')});
      lastRow=y;
      b.splice(y,1);b.unshift(Array(b[0].length).fill(null));n++;y++;
    }
  }
  if(!n)return;
  boardDirty=true;
  const g=[0,100,300,500,800][n]*level;
  if(isBattle())scores[bi]+=g;
  else{score+=g;playerScores[(trig>=0&&trig<seats())?trig:0]+=g;}
  lines+=n;shake(2+n*1.5,200);
  popText('+'+g,offX(bi)+b[0].length*BLOCK/2,lastRow*BLOCK,n>=4?'#ffe600':accent());
  sendFx({t:'clear',rows:fx,s:2+n*1.5,bi});
  if(!isBattle()&&!zen){
    if(bossActive){
      bossHP-=n*15;bossUI();
      if(bossHP<=0){
        bossActive=false;bossTarget=score+BOSS_AFTER;
        boards[0]=mkBoard(boards[0][0].length);boardDirty=true;armDrop();
        shake(9,450);sendFx({t:'win'});
        popText('BOSS DOWN',canvas.width/2,canvas.height/2,'#ffe600');
        bossModal();replaceBoss();fitBoard();
      }
    }else checkBoss();
  }
  const nl=Math.floor(lines/LINES_PER_LEVEL)+1;
  if(nl!==level){level=nl;bumpStat('level');if(!zen)bumpStat('speed');}
  dropInterval=recalc();stats();battleHud();
}
function recalc(){
  if(zen)return Math.max(speed.min,speed.start);
  const pr=(lines%LINES_PER_LEVEL)/LINES_PER_LEVEL;
  const t=Math.max(speed.min,speed.start-(level-1)*speed.step);
  return Math.max(speed.min,t*(1-pr*0.25));
}
function shake(p,d){
  if(reduced||!flags.shake||shakeIntensity<=0)return;
  d=d||180;
  const left=shakeTime>0?shakePower*(shakeTime/shakeDur):0;
  shakePower=Math.max(left,p);shakeDur=d;shakeTime=d;
}
function updateShake(dt){
  if(shakeTime<=0)return;
  shakeTime-=dt;
  if(shakeTime<=0){shakeTime=0;gc.style.transform='';return;}
  const k=shakeTime/shakeDur,p=shakePower*k*k*(shakeIntensity/100);
  gc.style.transform='translate('+Math.round((Math.random()*2-1)*p/2)*2+'px,'+Math.round((Math.random()*2-1)*p/2)*2+'px)';
}
function burst(p){
  if(!flags.particles)return;
  const c=cellColor(p.type),ox=offX(p.owner);
  p.matrix.forEach((row,y)=>row.forEach((v,x)=>{
    if(!v)return;
    const cx=ox+(p.x+x)*BLOCK+BLOCK/2,cy=(p.y+y)*BLOCK+BLOCK/2;
    for(let i=0;i<(lowFX?1:3);i++)particles.push({x:cx+(Math.random()-0.5)*BLOCK,y:cy+(Math.random()-0.5)*BLOCK,vx:(Math.random()-0.5)*4,vy:-Math.random()*4-2,size:BLOCK*0.4,color:c,life:1});
  }));
  if(particles.length>pMax())particles.splice(0,particles.length-pMax());
}
function trail(p){
  if(!flags.trail)return;
  const c=cellColor(p.type),ox=offX(p.owner);
  p.matrix.forEach((row,y)=>row.forEach((v,x)=>{
    if(!v)return;
    if(lowFX&&((x+y)&1))return;
    trails.push({x:ox+(p.x+x)*BLOCK+Math.random()*BLOCK,y:(p.y+y+(p.animOffset||0))*BLOCK,vx:(Math.random()-0.5)*1.5,vy:Math.random()*2+1,size:Math.random()*6+2,color:c,life:1});
  }));
  if(trails.length>tMax())trails.splice(0,trails.length-tMax());
}
function updateParticles(){
  for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vy+=0.3;p.size-=0.6;p.life-=0.03;if(p.life<=0||p.size<=0)particles.splice(i,1);}
  for(let i=trails.length-1;i>=0;i--){const p=trails[i];p.x+=p.vx;p.y+=p.vy;p.life-=0.05;if(p.life<=0)trails.splice(i,1);}
  for(let i=flashes.length-1;i>=0;i--){flashes[i].life-=0.07;if(flashes[i].life<=0)flashes.splice(i,1);}
  for(let i=pops.length-1;i>=0;i--){const p=pops[i];p.y-=0.6;p.life-=0.016;if(p.life<=0)pops.splice(i,1);}
}

function stats(){
  $('score').textContent=isBattle()?scores[0]+':'+scores[1]:score;
  $('lines').textContent=lines;
  $('level').textContent=zen?'∞':level;
  $('speed').textContent=Math.round(speed.start/gravityInterval()*100)+'%';
  const cw=$('charge-wrap');
  if(zen||isBattle()||bossActive)cw.classList.add('hidden');
  else{
    cw.classList.remove('hidden');
    const prev=bossTarget===FIRST_BOSS?0:bossTarget-BOSS_AFTER;
    $('charge-fill').style.width=Math.round(Math.min(1,Math.max(0,(score-prev)/(bossTarget-prev)))*100)+'%';
  }
}
function pauseBtn(){
  const b=$('pause-btn');if(b)b.textContent=isPaused?'ПРОДОЛЖИТЬ':'ПАУЗА';
  const r=$('r-pause');
  if(r){
    r.classList.toggle('is-paused',isPaused);
    r.title=isPaused?'ПРОДОЛЖИТЬ':'ПАУЗА';
    r.setAttribute('aria-label',isPaused?'Продолжить':'Пауза');
  }
}
function battleHud(){
  $('bh-name-0').textContent=matchNicks[0]||'ИГРОК 1';
  $('bh-name-1').textContent=matchNicks[1]||'ИГРОК 2';
  $('bh-score-0').textContent=isBattle()?scores[0]:(playerScores[0]||0);
  $('bh-score-1').textContent=isBattle()?scores[1]:(playerScores[1]||0);
  $('bh-side-0').classList.toggle('dead',isMulti()&&!alive[0]);
  $('bh-side-1').classList.toggle('dead',isMulti()&&!alive[1]);
  const t=$('bh-timer');
  t.classList.toggle('hidden',!isBattle());
  if(isBattle())t.textContent=fmt(battleTime);
}
function modeUI(){
  const multi=isMulti(),online=isOnline(),battle=isBattle();
  gc.classList.toggle('multi',multi);
  const own=online?mySeat:0;
  $('next-title-1').textContent=multi?('ИГРОК '+(own+1)):'NEXT';
  const second=seatCount>1?(own+1)%seatCount:-1;
  show('next-block-2',multi&&second>=0&&second!==own);
  if(second>=0)$('next-title-2').textContent='ИГРОК '+(second+1);
  show('mp-exit',online);show('r-exit',online);
  show('mobile-controls',!multi);
  show('mp-pads',multi);
  show('mp-pad-1',multi&&!(online&&isGuest()));
  show('mp-pad-2',multi&&seatCount>=2&&!(online&&!isGuest()));
  show('admin-panel',isAdmin()&&!isGuest()&&!battle);
  const g=isGuest();
  $('restart').disabled=g;$('pause-btn').disabled=g;
  const rr=$('r-restart'),rp=$('r-pause');
  if(rr)rr.disabled=g;
  if(rp)rp.disabled=g;
  show('battle-hud',multi);show('boss-hud',bossActive&&!battle&&!zen);
  const names={'single':(zen?'☯ МЕДИТАЦИЯ':'ОДИНОЧНАЯ ИГРА'),'coop-local':'КООП · ЛОКАЛЬНО','battle-local':'1 НА 1 · ЛОКАЛЬНО','coop-host':'КООП · ОНЛАЙН · ХОСТ','coop-guest':'КООП · ОНЛАЙН · ГОСТЬ','battle-host':'1 НА 1 · ОНЛАЙН · ХОСТ','battle-guest':'1 НА 1 · ОНЛАЙН · ГОСТЬ'};
  $('mode-text').textContent=(names[mode]||'ОДИНОЧНАЯ ИГРА')+((mode==='coop-host'||mode==='coop-guest')?' · '+seatCount+' ИГР.':'');
  const mr=$('mode-room');mr.classList.toggle('hidden',!online);mr.textContent=online?roomCode:'';
  $('mode-dot').className='dot '+(online?(netLost||!partnerConnected?'bad':'good'):(zen?'good':'local'));
  stats();battleHud();drawNext();fitBoard();
}
function togglePause(){
  if(!gameStarted||gameOver||isGuest()||anyModal()||isOpen('main-menu'))return;
  isPaused=!isPaused;pauseBtn();sendState(true);
  if(isPaused)nextDropAt=0;else armDrop();
}
function doRestart(){
  if(!gameStarted||isGuest())return;
  if(isOnline()){askRestart();return;}
  reset();
}
on('pause-btn','click',e=>{e.currentTarget.blur();togglePause();});
on('restart','click',e=>{e.currentTarget.blur();doRestart();});
on('menu-btn','click',e=>{e.currentTarget.blur();exitMenu();});
on('r-restart','click',e=>{e.currentTarget.blur();doRestart();});
on('r-pause','click',e=>{e.currentTarget.blur();togglePause();});
on('r-leaders','click',e=>{e.currentTarget.blur();openLeaders();});
on('r-settings','click',e=>{e.currentTarget.blur();openSettings();});
on('r-menu','click',e=>{e.currentTarget.blur();exitMenu();});
on('r-exit','click',e=>{e.currentTarget.blur();exitMenu();});

function askRestart(){
  if(pendingRestart)return;
  const need=guestIds.filter((id,i)=>id&&guestConn[i]);
  if(!need.length){reset();broadcastStart();return;}
  pendingRestart=new Set();nextDropAt=0;
  try{channel.send({type:'broadcast',event:'restart-request',payload:{from:myId}});}catch(e){}
  flash('restart','good');flash('r-restart','good');
}
function answerRestart(ok){
  show('restart-modal',false);armDrop();
  try{channel.send({type:'broadcast',event:'restart-answer',payload:{from:myId,ok:ok}});}catch(e){}
}
on('restart-yes','click',e=>{e.currentTarget.blur();answerRestart(true);});
on('restart-no','click',e=>{e.currentTarget.blur();answerRestart(false);});

const tiles=new Map();
function paint(c,px,py,s,color){
  const u=Math.max(1,Math.round(s/15));
  c.fillStyle=color;c.fillRect(px,py,s,s);
  c.fillStyle='rgba(255,255,255,.55)';c.fillRect(px+1,py+1,s-2,u);c.fillRect(px+1,py+1,u,s-2);
  c.fillStyle='rgba(0,0,0,.4)';c.fillRect(px+1,py+s-1-u,s-2,u);c.fillRect(px+s-1-u,py+1,u,s-2);
  c.strokeStyle='#000';c.lineWidth=1;c.strokeRect(px+0.5,py+0.5,s-1,s-1);
}
function tile(color,s){
  const k=color+'|'+s,h=tiles.get(k);
  if(h)return h;
  if(tiles.size>600)tiles.clear();
  const t=document.createElement('canvas');t.width=s;t.height=s;
  paint(t.getContext('2d'),0,0,s,color);
  tiles.set(k,t);return t;
}
function block(c,x,y,color,s){
  s=s||BLOCK;
  const px=Math.round(x*s),py=Math.round(y*s);
  if(trip)paint(c,px,py,s,color);else c.drawImage(tile(color,s),px,py);
}
function ghost(px,py,color){
  ctx.globalAlpha=0.4;ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(px+2,py+2,BLOCK-4,BLOCK-4);
  ctx.globalAlpha=0.1;ctx.fillStyle=color;ctx.fillRect(px+2,py+2,BLOCK-4,BLOCK-4);
  ctx.globalAlpha=1;
}
function outline(px,py,color){ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(px+3.5,py+3.5,BLOCK-7,BLOCK-7);}
function frame(bi,ox){
  const w=boards[bi][0].length*BLOCK,h=ROWS*BLOCK;
  if(flags.grid){
    ctx.strokeStyle=trip?'hsl('+Math.round(tripQ)+',100%,22%)':'#241028';ctx.lineWidth=1;ctx.beginPath();
    for(let x=0;x<=boards[bi][0].length;x++){ctx.moveTo(ox+x*BLOCK+0.5,0);ctx.lineTo(ox+x*BLOCK+0.5,h);}
    for(let y=0;y<=ROWS;y++){ctx.moveTo(ox,y*BLOCK+0.5);ctx.lineTo(ox+w,y*BLOCK+0.5);}
    ctx.stroke();
  }
  ctx.globalAlpha=0.75;ctx.strokeStyle=isBattle()?ownerColor(bi):accent();ctx.lineWidth=2;ctx.strokeRect(ox+1,1,w-2,h-2);ctx.globalAlpha=1;
}
function draw(){
  if(!boards.length)return;
  ctx.imageSmoothingEnabled=false;ctx.globalAlpha=1;
  const W=canvas.width,H=canvas.height,acc=accent();
  if(bgImage&&useBg&&!trip){
    const ir=bgImage.width/bgImage.height,cr=W/H;
    let sx=0,sy=0,sw=bgImage.width,sh=bgImage.height;
    if(ir>cr){sw=bgImage.height*cr;sx=(bgImage.width-sw)/2;}
    else{sh=bgImage.width/cr;sy=(bgImage.height-sh)/2;}
    ctx.drawImage(bgImage,sx,sy,sw,sh,0,0,W,H);
    ctx.fillStyle='rgba(13,2,18,.68)';ctx.fillRect(0,0,W,H);
  }else{
    ctx.fillStyle=trip?'hsl('+Math.round(tripQ)+',100%,5%)':UI.bg;
    ctx.fillRect(0,0,W,H);
  }
  const bc=isBattle()?2:1;
  for(let bi=0;bi<bc;bi++){
    const ox=offX(bi);frame(bi,ox);
    ctx.save();ctx.translate(ox,0);
    boards[bi].forEach((row,y)=>row.forEach((t,x)=>{if(t)block(ctx,x,y,cellColor(t));}));
    ctx.restore();
  }
  if(isBattle()){
    const mid=BATTLE_COLS*BLOCK+BATTLE_GAP/2;
    ctx.save();ctx.strokeStyle='rgba(255,255,255,.25)';ctx.setLineDash([6,8]);ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(mid,0);ctx.lineTo(mid,H);ctx.stroke();ctx.restore();
  }
  if(bossActive&&!isBattle()){ctx.strokeStyle=cellColor('BOSS');ctx.lineWidth=4;ctx.strokeRect(2,2,W-4,H-4);}
  flashes.forEach(f=>{
    const ox=offX(f.bi),w=boards[f.bi][0].length*BLOCK;
    ctx.globalAlpha=f.life*0.7;ctx.fillStyle='#fff';ctx.fillRect(ox,f.y*BLOCK,w,BLOCK);
    ctx.globalAlpha=f.life;ctx.fillStyle=acc;
    ctx.fillRect(ox,f.y*BLOCK,w,3);ctx.fillRect(ox,f.y*BLOCK+BLOCK-3,w,3);
  });
  ctx.globalAlpha=1;
  for(let i=0;i<seats();i++){
    const d=drops[i];if(!d)continue;
    const ox=offX(i),color=cellColor(d.type);
    d.matrix.forEach((row,y)=>row.forEach((v,x)=>{
      if(!v)return;
      const cy=d.y+y+(d.animOffset||0),fy=d.startY+y;
      if(flags.trail&&cy>fy){
        if(lowFX){ctx.globalAlpha=0.18;ctx.fillStyle=color;ctx.fillRect(ox+(d.x+x)*BLOCK,fy*BLOCK,BLOCK,(cy-fy)*BLOCK);ctx.globalAlpha=1;}
        else{
          ctx.save();ctx.globalAlpha=0.4;
          const g=ctx.createLinearGradient(0,fy*BLOCK,0,cy*BLOCK);
          g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,color);
          ctx.fillStyle=g;ctx.fillRect(ox+(d.x+x)*BLOCK,fy*BLOCK,BLOCK,(cy-fy)*BLOCK);
          ctx.restore();
        }
      }
      ctx.save();ctx.translate(ox,0);block(ctx,d.x+x,cy,color);ctx.restore();
      if(isMulti())outline(ox+(d.x+x)*BLOCK,cy*BLOCK,ownerColor(i));
    }));
  }
  if(!gameOver){
    for(let i=0;i<seats();i++){
      const p=pieces[i];if(!p)continue;
      const ox=offX(i),ow=ownerColor(i),color=cellColor(p.type);
      if(flags.ghost){
        const gy=ghostY(i);
        if(gy>p.y)p.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)ghost(ox+(p.x+x)*BLOCK,(gy+y)*BLOCK,mode==='single'?color:ow);}));
      }
      p.matrix.forEach((row,y)=>row.forEach((v,x)=>{
        if(!v)return;
        ctx.save();ctx.translate(ox,0);block(ctx,p.x+x,p.y+y,color);ctx.restore();
        if(isMulti())outline(ox+(p.x+x)*BLOCK,(p.y+y)*BLOCK,ow);
      }));
    }
  }
  for(let i=0;i<particles.length;i++){
    const p=particles[i];
    ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;
    const h=p.size/2;ctx.fillRect(p.x-h,p.y-h,p.size,p.size);
  }
  for(let i=0;i<trails.length;i++){
    const p=trails[i];
    ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;
    ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);
  }
  ctx.globalAlpha=1;
  const F='"Press Start 2P",monospace';
  ctx.textAlign='center';
  pops.forEach(p=>{
    ctx.globalAlpha=Math.max(0,p.life);
    ctx.font='12px '+F;ctx.fillStyle='#000';ctx.fillText(p.txt,p.x+2,p.y+2);
    ctx.fillStyle=p.color;ctx.fillText(p.txt,p.x,p.y);
  });
  ctx.globalAlpha=1;
  if(gameOver){
    ctx.fillStyle='rgba(6,0,10,.86)';ctx.fillRect(0,0,W,H);
    if(isBattle()){
      const nm=battleWinner===-1?'НИЧЬЯ':'ПОБЕДА: '+(matchNicks[battleWinner]||'');
      ctx.fillStyle=battleWinner===-1?curText():ownerColor(battleWinner);
      ctx.font=(nm.length>14?12:18)+'px '+F;ctx.fillText(nm,W/2,H/2-30);
      ctx.fillStyle=curText();ctx.font='16px '+F;ctx.fillText(scores[0]+' : '+scores[1],W/2,H/2+8);
      ctx.fillStyle='#b9a3bd';ctx.font='8px '+F;
      ctx.fillText(isGuest()?'ХОСТ МОЖЕТ НАЧАТЬ ЗАНОВО':'НАЖМИ «ЗАНОВО»',W/2,H/2+44);
    }else{
      ctx.fillStyle=acc;ctx.font='22px '+F;ctx.fillText('GAME OVER',W/2,H/2-24);
      ctx.fillStyle=curText();ctx.font='12px '+F;ctx.fillText('СЧЁТ: '+score,W/2,H/2+10);
      let y=H/2+34;
      if(isCoop()){
        ctx.font='8px '+F;
        for(let i=0;i<seats();i++){
          ctx.fillStyle=ownerColor(i);
          ctx.fillText((matchNicks[i]||('ИГРОК '+(i+1)))+': '+(playerScores[i]||0),W/2,y);
          y+=14;
        }
      }
      ctx.fillStyle=zen?'#a8ff00':(account?'#b9a3bd':'#ffb000');ctx.font='8px '+F;
      ctx.fillText(zen?'МЕДИТАЦИЯ · РЕЗУЛЬТАТ НЕ ПИШЕТСЯ':(account?'РЕЗУЛЬТАТ В БАЗЕ':'ГОСТЬ · НЕ В БАЗЕ'),W/2,y+8);
      ctx.fillStyle='#b9a3bd';
      ctx.fillText(isGuest()?'ХОСТ МОЖЕТ НАЧАТЬ ЗАНОВО':'НАЖМИ «ЗАНОВО»',W/2,y+24);
    }
  }else if(isGuest()&&netLost){
    ctx.fillStyle='rgba(6,0,10,.86)';ctx.fillRect(0,0,W,H);
    ctx.fillStyle='#ffb000';ctx.font='13px '+F;
    ctx.fillText('СВЯЗЬ С ХОСТОМ',W/2,H/2-14);ctx.fillText('ПОТЕРЯНА',W/2,H/2+8);
    ctx.fillStyle='#b9a3bd';ctx.font='8px '+F;ctx.fillText('ПРОВЕРЬ ИНТЕРНЕТ',W/2,H/2+38);
  }else if(isPaused&&!anyModal()){
    ctx.fillStyle='rgba(6,0,10,.86)';ctx.fillRect(0,0,W,H);
    ctx.fillStyle=acc;ctx.font='24px '+F;ctx.fillText('ПАУЗА',W/2,H/2);
    ctx.fillStyle='#b9a3bd';ctx.font='8px '+F;
    ctx.fillText((isOnline()&&!isGuest()&&!partnerConnected)?'ИГРОКИ ОТКЛЮЧИЛИСЬ':'P / ESC — ПРОДОЛЖИТЬ',W/2,H/2+32);
  }
}
function drawNextOne(cnv,c,p,ow){
  if(!cnv||!c)return;
  c.imageSmoothingEnabled=false;
  c.fillStyle=trip?'hsl('+Math.round(tripQ)+',100%,6%)':UI.bg;
  c.fillRect(0,0,cnv.width,cnv.height);
  if(isMulti()){c.save();c.globalAlpha=0.85;c.strokeStyle=ow;c.lineWidth=2;c.strokeRect(1,1,cnv.width-2,cnv.height-2);c.restore();}
  if(!p)return;
  const m=p.matrix,s=Math.min(24,Math.floor((cnv.width-12)/m[0].length),Math.floor((cnv.height-12)/m.length));
  const ox=Math.floor((cnv.width-m[0].length*s)/2),oy=Math.floor((cnv.height-m.length*s)/2);
  c.save();c.translate(ox,oy);
  const color=cellColor(p.type);
  m.forEach((row,y)=>row.forEach((v,x)=>{if(v)block(c,x,y,color,s);}));
  c.restore();
}
function drawNext(){
  const own=isOnline()?mySeat:0;
  drawNextOne(nextC,nctx,next[own],ownerColor(own));
  if(isMulti()&&seatCount>1){
    const s=(own+1)%seatCount;
    drawNextOne(nextC2,nctx2,next[s],ownerColor(s));
  }
}

function reset(){
  score=0;scores=[0,0];playerScores=arr(0);alive=arr(true);lines=0;level=1;
  dropInterval=recalc();battleTime=BATTLE_TIME;
  gameOver=false;submitted=false;battleEnded=false;battleWinner=-1;
  particles=[];trails=[];flashes=[];pops=[];
  pieces=arr(null);drops=arr(null);next=arr(null);
  pieceBag=[];bossBag=[];secretReady=false;secretBuf='';
  bossTarget=FIRST_BOSS;bossHP=BOSS_HP_MAX;bossActive=false;bossPaused=false;isPaused=false;
  guestSeq=0;seqBySeat={};stateSeq=0;lastStateSeq=0;boardDirty=true;
  shakeTime=0;drawAcc=0;gc.style.transform='';
  layout();
  for(let i=0;i<seats();i++)if(canPlay(i)){next[i]=newPiece(i);spawn(i);}
  stats();pauseBtn();bossUI();bossModal();modeUI();battleHud();
  armDrop();draw();
}
function loop(t){
  rafId=requestAnimationFrame(loop);
  const raw=t-lastTime;lastTime=t;
  const dt=Math.min(Math.max(raw,0),100);
  if(trip)advanceTrip(dt);
  if(!gameStarted)return;
  gravityTick();
  updateShake(dt);updateParticles();
  if(isGuest()){
    if(performance.now()-lastStateAt>4000&&!netLost){netLost=true;modeUI();}
    guestDrops(dt);
  }else{
    if(isOnline())sendState(false);
    if(!gameOver&&!isPaused&&!bossPaused){
      if(isBattle()){
        battleTime-=dt;
        if(battleTime<=0){battleTime=0;battleHud();endBattle();}
        else if(Math.floor(battleTime/1000)!==Math.floor((battleTime+dt)/1000))battleHud();
      }
      updateDrops(dt);
    }
  }
  if(!lowFX&&!trip)hue=(hue+2)%360;
  drawAcc+=dt;
  if(!lowFX||drawAcc>=33){draw();drawAcc=0;}
}
function startMode(m){
  mode=m;
  zen=(m==='single')?soloZen:false;
  seatCount=(m==='single')?1:(m==='coop-host'?lobbyPlayers:2);
  if(m!=='coop-host'&&m!=='coop-guest')mySeat=0;
  matchNicks=Array.from({length:seatCount},(_,i)=>matchNicks[i]||('Игрок '+(i+1)));
  show('main-menu',false);show('auth-screen',false);show('game-container',true);
  show('solo-modal',false);show('mp-modal',false);show('settings-modal',false);show('leaders-modal',false);show('restart-modal',false);show('profile-modal',false);
  settingsFromGame=false;gameStarted=true;netLost=false;pendingRestart=null;
  layout();setLb(isBattle()?'battle':(isCoop()?'coop':'single'));reset();
  requestAnimationFrame(()=>{fitBoard();draw();});
  if(account&&!zen)bumpAccount({games:(account.games||0)+1});
}
function startSingle(){
  if(!account){
    const n=clean($('menu-nick').value)||'ИГРОК';
    $('player-nick').value=n;
    try{localStorage.setItem('t8-nick',n);}catch(e){}
  }
  matchNicks=[nick(),'Игрок 2'];
  startMode('single');
}
function exitMenu(){
  gameStarted=false;nextDropAt=0;leaveRoom();
  mode='single';zen=false;seatCount=1;mySeat=0;cfgKnown=false;pendingRestart=null;
  layout();
  pieces=[null];drops=[null];next=[null];alive=[true];playerScores=[0];
  particles=[];trails=[];flashes=[];pops=[];
  gameOver=false;isPaused=false;bossActive=false;bossPaused=false;
  shakeTime=0;gc.style.transform='';
  show('game-container',false);show('restart-modal',false);show('solo-modal',false);
  bossModal();pauseBtn();modeUI();setLb('single');
  show('main-menu',true);applyAccountUI();fitStage('menu-stage');
}
on('btn-play','click',openSolo);
on('mp-start-local','click',()=>{
  if(channel)leaveRoom();
  matchNicks=[clean($('local-nick-1').value)||nick(),clean($('local-nick-2').value)||'Игрок 2'];
  startMode(localMode==='battle'?'battle-local':'coop-local');
});

function mpStatus(t,k){const n=$('mp-status');if(n){n.textContent=t;n.className='status'+(k?' '+k:'');}}
function makeCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let o='';for(let i=0;i<4;i++)o+=A[Math.floor(Math.random()*A.length)];return o;}
const rrow=(role,name,color,conn)=>'<div class="rrow'+(conn?'':' wait')+'" style="border-left-color:'+color+'"><span class="rrole">'+esc(role)+'</span><span class="rname">'+esc(name)+'</span><span class="rstate">'+(conn?'В СЕТИ':'ОЖИДАНИЕ...')+'</span></div>';
function lobbyUI(){
  $('mp-code').textContent=roomCode||'----';
  show('mp-online-setup',!roomCode);show('mp-room',!!roomCode);
  const canPick=myRole!=='guest';
  const a=$('online-mode-coop'),b=$('online-mode-battle');
  a.disabled=!canPick;a.classList.toggle('active',onlineMode==='coop');
  b.disabled=!canPick;b.classList.toggle('active',onlineMode==='battle');
  lpUI();
  const r=$('mp-roster');if(!r)return;
  if(!roomCode){r.innerHTML='';const s=$('mp-start-online');s.disabled=true;s.textContent='ЖДЁМ ИГРОКОВ...';return;}
  let h='';
  if(myRole==='host'){
    h+=rrow('ХОСТ · S1',nick()+' (ВЫ)',ownerColor(0),true);
    for(let s=1;s<seatCount;s++){
      const c=!!guestConn[s-1];
      h+=rrow('S'+(s+1),c?(guestNicks[s-1]||'Игрок'):'СЛОТ '+(s+1),ownerColor(s),c);
    }
  }else{
    h+=rrow('ХОСТ · S1',partnerNick||'ХОСТ',ownerColor(0),partnerConnected);
    const g=presenceGuests();
    for(let s=1;s<seatCount;s++){
      const me=g[s-1],isMe=me&&me.id===myId;
      h+=rrow('S'+(s+1),isMe?nick()+' (ВЫ)':(me?(me.nick||'Игрок'):'СЛОТ '+(s+1)),ownerColor(s),!!me);
    }
  }
  r.innerHTML=h;
  const st=$('mp-start-online');
  st.disabled=!(myRole==='host'&&partnerConnected);
  st.textContent=myRole==='host'?(partnerConnected?'▶ НАЧАТЬ ИГРУ':'ЖДЁМ ИГРОКОВ...'):'ЖДЁМ СТАРТА ХОСТА...';
}
function mySeatCalc(){
  if(!channel||myRole!=='guest')return;
  const g=presenceGuests(),i=g.findIndex(m=>m.id===myId);
  if(i>=0)mySeat=i+1;
  if(cfgKnown&&mySeat>=seatCount){mpStatus('ЛОББИ ЗАПОЛНЕНО','bad');leaveRoom();}
}
function joinChannel(){
  return new Promise(res=>{
    try{
      channel=db.realtime.channel('ttrizz-'+roomCode,{config:{broadcast:{self:false},presence:{key:myId}}});
      channel.on('presence',{event:'sync'},presenceSync);
      channel.on('broadcast',{event:'state'},({payload})=>{if(myRole==='guest')applyState(payload);});
      channel.on('broadcast',{event:'fx'},({payload})=>{if(myRole==='guest')applyFx(payload);});
      channel.on('broadcast',{event:'cfg'},({payload})=>{
        if(myRole!=='guest'||!payload||!payload.n)return;
        seatCount=payload.n;lobbyPlayers=payload.n;cfgKnown=true;
        guestConn=Array.from({length:seatCount-1},(_,i)=>!!guestConn[i]);
        lpUI();mySeatCalc();lobbyUI();modeUI();
      });
      channel.on('broadcast',{event:'cfg-req'},()=>{if(myRole==='host')sendCfg();});
      channel.on('broadcast',{event:'input'},({payload})=>{
        if(!payload||payload.from===myId||isGuest())return;
        if(!gameStarted||gameOver||isPaused||bossPaused)return;
        const s=payload.i|0;
        if(s<1||s>=seatCount||guestIds[s-1]!==payload.from)return;
        if(typeof payload.seq==='number'&&payload.seq>0){
          if(payload.seq<=(seqBySeat[s]||0))return;
          seqBySeat[s]=payload.seq;
        }
        act(s,payload.a);sendState(true);
      });
      channel.on('broadcast',{event:'start'},({payload})=>{if(myRole==='guest')startGuest(payload);});
      channel.on('broadcast',{event:'restart-request'},()=>{if(myRole==='guest'&&gameStarted){show('restart-modal',true);nextDropAt=0;}});
      channel.on('broadcast',{event:'restart-answer'},({payload})=>{
        if(myRole!=='host'||!payload||!pendingRestart)return;
        if(!payload.ok){pendingRestart=null;armDrop();flash('restart','bad');flash('r-restart','bad');return;}
        pendingRestart.add(payload.from);
        const need=guestIds.filter((id,i)=>id&&guestConn[i]);
        if(need.every(id=>pendingRestart.has(id))){pendingRestart=null;reset();broadcastStart();flash('restart','good');}
      });
      channel.on('broadcast',{event:'full'},({payload})=>{if(myRole==='guest'&&payload&&payload.to===myId){mpStatus('ЛОББИ ЗАНЯТО','bad');leaveRoom();}});
      channel.on('broadcast',{event:'bye'},({payload})=>{if(payload&&payload.from!==myId)partnerLeft(payload.from);});
      channel.subscribe(st=>{
        if(st==='SUBSCRIBED'){
          channel.track({id:myId,role:myRole,nick:nick(),ts:Date.now()});
          if(myRole==='host')sendCfg();
          else{try{channel.send({type:'broadcast',event:'cfg-req',payload:{from:myId}});}catch(e){}}
          mpStatus(myRole==='host'?'ЛОББИ СОЗДАНО. ОТПРАВЬ КОД.':'ПОДКЛЮЧЕНО. ЖДЁМ ХОСТА.','good');
          lobbyUI();res(true);
        }else if(st==='CHANNEL_ERROR'||st==='TIMED_OUT'){mpStatus('НЕ УДАЛОСЬ ПОДКЛЮЧИТЬСЯ','bad');leaveRoom();res(false);}
      });
    }catch(e){mpStatus('ОШИБКА СОЕДИНЕНИЯ','bad');res(false);}
  });
}
function presenceSync(){
  if(!channel)return;
  const metas=Object.values(channel.presenceState()).flat();
  const guests=metas.filter(m=>m.role==='guest').sort((a,b)=>a.ts-b.ts);
  const hosts=metas.filter(m=>m.role==='host').sort((a,b)=>a.ts-b.ts);
  if(myRole==='host'){
    guests.forEach((g,i)=>{if(i>=seatCount-1){try{channel.send({type:'broadcast',event:'full',payload:{to:g.id}});}catch(e){}}});
    const acc=guests.slice(0,seatCount-1);
    guestIds=acc.map(g=>g.id);guestNicks=acc.map(g=>g.nick||'');guestConn=acc.map(()=>true);
    while(guestConn.length<seatCount-1)guestConn.push(false);
    const was=partnerConnected;
    partnerConnected=acc.length>0;partnerNick=guestNicks[0]||'';
    syncNicks();sendCfg();
    if(gameStarted&&!isGuest()){
      if(was&&!partnerConnected){for(let i=1;i<seats();i++){pieces[i]=null;drops[i]=null;next[i]=null;}isPaused=true;nextDropAt=0;pauseBtn();}
      if(!was&&partnerConnected){
        for(let i=1;i<seats();i++)if(guestConn[i-1]){alive[i]=true;if(!pieces[i])spawn(i);}
        boardDirty=true;isPaused=false;pauseBtn();armDrop();
      }
      sendState(true);
    }
  }else{
    const h=hosts[0]||null,was=partnerConnected;
    partnerConnected=!!h;partnerNick=h?h.nick:'';
    mySeatCalc();syncNicks();
    if(gameStarted&&was&&!partnerConnected)netLost=true;
  }
  lobbyUI();modeUI();
}
function partnerLeft(id){
  if(id){const i=guestIds.indexOf(id);if(i>=0){guestIds[i]=null;guestNicks[i]='';guestConn[i]=false;}}
  partnerConnected=guestIds.some((v,i)=>v&&guestConn[i]);
  partnerNick=guestNicks.find(n=>n)||'';
  if(!id){partnerConnected=false;partnerNick='';}
  if(!isGuest()&&gameStarted){
    for(let i=1;i<seats();i++)if(!guestConn[i-1]){pieces[i]=null;drops[i]=null;next[i]=null;}
    if(!partnerConnected){isPaused=true;nextDropAt=0;pauseBtn();}
    sendState(true);
  }
  if(isGuest()&&!partnerConnected)netLost=true;
  lobbyUI();modeUI();
}
function leaveRoom(){
  if(channel){
    try{channel.send({type:'broadcast',event:'bye',payload:{from:myId}});}catch(e){}
    try{channel.unsubscribe();}catch(e){}
    try{db.realtime.removeChannel(channel);}catch(e){}
    channel=null;
  }
  partnerConnected=false;partnerNick='';roomCode='';myRole=null;netLost=false;lastStateSeq=0;
  guestIds=[];guestNicks=[];guestConn=[];mySeat=0;cfgKnown=false;pendingRestart=null;
  show('restart-modal',false);lobbyUI();
}
on('mp-create','click',async()=>{
  if(!db){mpStatus('ОНЛАЙН НЕДОСТУПЕН','bad');return;}
  if(channel)leaveRoom();
  myRole='host';mySeat=0;cfgKnown=true;seatCount=onlineMode==='coop'?lobbyPlayers:2;
  roomCode=makeCode();mpStatus('СОЗДАЁМ ЛОББИ...','warn');lobbyUI();
  await joinChannel();
});
on('mp-join','click',async()=>{
  if(!db){mpStatus('ОНЛАЙН НЕДОСТУПЕН','bad');return;}
  const c=$('mp-code-input').value.trim().toUpperCase();
  if(c.length!==4){mpStatus('ВВЕДИ 4 СИМВОЛА','warn');return;}
  if(channel)leaveRoom();
  myRole='guest';cfgKnown=false;roomCode=c;mpStatus('ПОДКЛЮЧАЕМСЯ...','warn');lobbyUI();
  await joinChannel();
});
on('mp-code-input','input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');});
on('mp-code-input','keydown',e=>{if(e.key==='Enter'){e.preventDefault();$('mp-join').click();}});
async function copyText(t,m,statusFn){
  const set=statusFn||mpStatus;
  try{await navigator.clipboard.writeText(t);set(m,'good');}
  catch(e){
    const a=document.createElement('textarea');a.value=t;a.className='sel';a.style.position='fixed';a.style.opacity='0';
    document.body.appendChild(a);a.select();
    try{document.execCommand('copy');set(m,'good');}catch(x){set('НЕ УДАЛОСЬ СКОПИРОВАТЬ','bad');}
    a.remove();
  }
}
on('mp-copy-code','click',()=>copyText(roomCode,'КОД СКОПИРОВАН'));
on('mp-copy-link','click',()=>copyText(location.href.split('#')[0]+'#room='+roomCode,'ССЫЛКА СКОПИРОВАНА'));
on('mp-leave','click',()=>{leaveRoom();mpStatus('ТЫ ВЫШЕЛ ИЗ ЛОББИ','warn');});
on('mp-exit','click',()=>{exitMenu();});
on('mp-start-online','click',()=>{
  if(myRole!=='host'||!partnerConnected)return;
  seatCount=onlineMode==='coop'?lobbyPlayers:2;
  matchNicks=Array.from({length:seatCount},(_,i)=>i===0?nick():(guestNicks[i-1]||('Игрок '+(i+1))));
  startMode(onlineMode==='battle'?'battle-host':'coop-host');
  broadcastStart();
});
function broadcastStart(){
  if(!channel||isGuest())return;
  boardDirty=true;stateSeq++;
  try{channel.send({type:'broadcast',event:'start',payload:buildState(true)});}catch(e){}
  boardDirty=false;
}
function startGuest(p){
  mode=p.md&&p.md.startsWith('battle')?'battle-guest':'coop-guest';
  zen=false;
  seatCount=p.seats||2;lobbyPlayers=seatCount;cfgKnown=true;
  lastStateSeq=-1;stateSeq=0;
  matchNicks=Array.from({length:seatCount},(_,i)=>'Игрок '+(i+1));
  mySeatCalc();
  if(p.mn)matchNicks=p.mn;
  layout();
  show('main-menu',false);show('auth-screen',false);show('game-container',true);show('mp-modal',false);show('restart-modal',false);
  gameStarted=true;netLost=false;submitted=false;pendingRestart=null;
  particles=[];trails=[];flashes=[];pops=[];
  alive=arr(true);playerScores=arr(0);guestSeq=0;
  applyState(p);syncNicks();setLb(isBattle()?'battle':'coop');lpUI();modeUI();
  requestAnimationFrame(()=>{fitBoard();draw();});
}
function buildState(withBoard){
  const st={
    sq:stateSeq,md:mode,seats:seatCount,
    p:pieces.map(p=>p?{t:p.type,m:p.matrix,x:p.x,y:p.y}:null),
    d:drops.map(d=>d?{t:d.type,m:d.matrix,x:d.x,y:d.y,s:d.startY,o:d.animOffset}:null),
    n:next.map(n=>n?{t:n.type,m:n.matrix}:null),
    al:alive.map(a=>a?1:0),ps:playerScores.slice(),
    sc:score,scs:scores.slice(),ln:lines,lv:level,
    di:Math.round(gravityInterval()),bt:Math.round(battleTime),
    be:battleEnded?1:0,bw:battleWinner,
    bh:bossHP,ba:bossActive?1:0,bp:bossPaused?1:0,btarget:bossTarget,
    go:gameOver?1:0,pa:isPaused?1:0,h:hue,mn:matchNicks.slice()
  };
  if(withBoard)st.b=boards.map(b=>b.map(r=>r.map(t=>t?(CELL_CHARS[t]||'B'):'.').join('')));
  return st;
}
function sendState(force){
  if(!isOnline()||isGuest()||!channel)return;
  const now=performance.now();
  if(!force&&now-lastNetSend<20)return;
  lastNetSend=now;stateSeq++;
  const wb=boardDirty,p=buildState(wb);
  try{channel.send({type:'broadcast',event:'state',payload:p});if(wb)boardDirty=false;}catch(e){}
}
function sendFx(p){if(!isOnline()||isGuest()||!channel)return;try{channel.send({type:'broadcast',event:'fx',payload:p});}catch(e){}}
function sendInput(i,a,seq){if(!channel)return;try{channel.send({type:'broadcast',event:'input',payload:{from:myId,i,a,seq:seq||0}});}catch(e){}}
function applyState(s){
  if(!s||!s.p)return;
  if(typeof s.sq==='number'){if(s.sq<=lastStateSeq)return;lastStateSeq=s.sq;}
  const nm=s.md&&s.md.startsWith('battle')?'battle-guest':'coop-guest';
  const ns=s.seats||s.p.length||2;
  if(ns!==seatCount){seatCount=ns;lobbyPlayers=ns;cfgKnown=true;lpUI();}
  const want=isCoop()?coopCols(seatCount):(isBattle()?BATTLE_COLS:SINGLE_COLS);
  if(nm!==mode){mode=nm;layout();}
  else if(!boards.length||boards[0][0].length!==want)layout();
  if(s.b)boards=s.b.map(rows=>rows.map(r=>r.split('').map(ch=>CHAR_CELLS[ch]||null)));
  pieces=s.p.map((o,i)=>o?{type:o.t,matrix:o.m,x:o.x,y:o.y,owner:i}:null);
  drops=(s.d||[]).map((o,i)=>o?{type:o.t,matrix:o.m,x:o.x,y:o.y,startY:o.s,animOffset:o.o,owner:i}:null);
  next=(s.n||[]).map(o=>o?{type:o.t,matrix:o.m,x:0,y:0}:null);
  while(drops.length<seatCount)drops.push(null);
  while(next.length<seatCount)next.push(null);
  alive=s.al?s.al.map(v=>!!v):arr(true);
  playerScores=(s.ps&&s.ps.length===seatCount)?s.ps.slice():arr(0);
  score=s.sc;scores=s.scs||[0,0];lines=s.ln;level=s.lv;
  dropInterval=Number(s.di)||gravityInterval();
  if(typeof s.bt==='number')battleTime=s.bt;
  hue=s.h;battleEnded=!!s.be;battleWinner=s.bw;
  bossHP=s.bh;bossTarget=s.btarget;bossActive=!!s.ba;bossPaused=!!s.bp;isPaused=!!s.pa;
  if(s.mn)matchNicks=s.mn;
  const was=gameOver;gameOver=!!s.go;
  if(gameOver&&!was&&!submitted)submitted=true;
  if(!gameOver)submitted=false;
  lastStateAt=performance.now();
  if(netLost){netLost=false;modeUI();}
  stats();bossUI();bossModal();pauseBtn();battleHud();drawNext();
}
function applyFx(f){
  if(!f)return;
  if(f.t==='clear'){
    (f.rows||[]).forEach(r=>explode(r.y,r.c.split('').map(ch=>CHAR_CELLS[ch]||null),f.bi||0));
    shake(f.s||4,200);
  }else if(f.t==='land'&&f.p){
    burst({type:f.p.t,matrix:f.p.m,x:f.p.x,y:f.p.y,owner:f.o||0});shake(5,170);
  }else if(f.t==='boss'){shake(7,350);}
  else if(f.t==='win'){shake(9,450);}
}
document.addEventListener('keydown',e=>{
  const a=document.activeElement;
  if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'))return;
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(anyModal()){
    if(isOpen('solo-modal')){
      if(e.code==='Escape'){e.preventDefault();closeSolo();}
      else if(e.code==='Enter'||e.code==='NumpadEnter'){e.preventDefault();closeSolo();startSingle();}
      else if(e.code==='ArrowLeft'||e.code==='KeyA'){e.preventDefault();setSoloZen(false);}
      else if(e.code==='ArrowRight'||e.code==='KeyD'){e.preventDefault();setSoloZen(true);}
      return;
    }
    if(e.code==='Escape'){
      e.preventDefault();
      if(isOpen('settings-modal'))closeSettings();
      else if(isOpen('leaders-modal'))closeLeaders();
      else if(isOpen('profile-modal')){show('profile-modal',false);armDrop();}
      else if(isOpen('mp-modal'))closeMp();
      else if(isOpen('restart-modal'))answerRestart(false);
    }
    return;
  }
  if(isOpen('auth-screen')||isOpen('main-menu')||!gameStarted)return;
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();togglePause();return;}
  if(gameOver)return;
  if(e.code==='Digit6'||e.code==='Digit7'){
    secretBuf+=e.code==='Digit6'?'6':'7';
    if(secretBuf.includes('67')){
      secretReady=true;secretBuf='';
      popText('SECRET',canvas.width/2,canvas.height/2,'#ffe600');
    }
    if(secretBuf.length>5)secretBuf='';
  }else secretBuf='';
  let t=-1,ac=null;
  if(mode==='single'){ac=P1_MAP[e.code]||P2_MAP[e.code]||EXTRA_DROP[e.code]||null;t=0;}
  else if(mode==='coop-local'||mode==='battle-local'){
    if(P1_MAP[e.code]){t=0;ac=P1_MAP[e.code];}
    else if(P2_MAP[e.code]){t=1;ac=P2_MAP[e.code];}
  }
  else if(isGuest()){ac=P1_MAP[e.code]||P2_MAP[e.code]||null;t=mySeat;}
  else{ac=P1_MAP[e.code]||P2_MAP[e.code]||null;t=0;}
  if(!ac)return;
  e.preventDefault();
  if(e.repeat&&ac==='drop')return;
  input(t,ac);
});
function pad(id,getP,ac,rep){
  const el=$(id);if(!el)return;
  let d=null,r=null;
  const fire=()=>{const p=getP();if(p<0)return;input(p,ac);};
  const stop=()=>{clearTimeout(d);clearInterval(r);d=null;r=null;};
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.blur();fire();if(rep)d=setTimeout(()=>{r=setInterval(fire,80);},200);});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,stop));
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
const t0=()=>0,t1=()=>(isOnline()&&isGuest())?-1:0,t2=()=>(isOnline()&&!isGuest())?-1:1;
pad('mob-left',t0,'left',true);pad('mob-right',t0,'right',true);pad('mob-down',t0,'down',true);pad('mob-rotate',t0,'rotate',false);pad('mob-drop',t0,'drop',false);
pad('m1-left',t1,'left',true);pad('m1-right',t1,'right',true);pad('m1-down',t1,'down',true);pad('m1-rotate',t1,'rotate',false);pad('m1-drop',t1,'drop',false);
pad('m2-left',t2,'left',true);pad('m2-right',t2,'right',true);pad('m2-down',t2,'down',true);pad('m2-rotate',t2,'rotate',false);pad('m2-drop',t2,'drop',false);

const BOSS_SPRITE=["#..........#","##........##",".##......##.",".##########.","############","##oo####oo##","##oo####oo##","############",".###oooo###.",".##########.","..#.#..#.#.."];
function bossSprite(){
  const el=$('boss-sprite');if(!el)return;
  const body=trip?'var(--accent)':PIECE.BOSS;
  let r='';
  BOSS_SPRITE.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      const c=row[x];
      if(c==='#')r+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="'+body+'"/>';
      else if(c==='o')r+='<rect x="'+x+'" y="'+y+'" width="1" height="1" fill="var(--text)"/>';
    }
  });
  el.innerHTML='<svg width="96" height="88" viewBox="0 0 12 11" shape-rendering="crispEdges">'+r+'</svg>';
}

(function init(){
  load();resolveQuality();updateQualityUI();
  applyUI();applyFlags();applyTrip();applyPadScale();applyBoardScale();
  buildPresets();buildUIColors();buildColors();bossSprite();
  syncSpeedControls();syncShakeControls();syncOpControls();
  $('use-bg-in-board').checked=useBg;
  $('sql-pre').textContent=SQL;
  bgStatus();lpUI();layout();pauseBtn();modeUI();lobbyUI();bossModal();soloUI();
  setLb('single');
  if(!db)mpStatus('ОНЛАЙН НЕДОСТУПЕН. ЛОКАЛЬНЫЙ МУЛЬТИПЛЕЕР РАБОТАЕТ.','bad');

  (async()=>{
    await probeAccounts();
    if(!accountsCloud)show('sql-card',true);
    const ok=await restoreSession();
    applyAccountUI();
    if(ok){show('auth-screen',false);show('main-menu',true);}
    else{
      setAuthMode('login');
      if(!accountsCloud)authStatus(db?'НЕТ ТАБЛИЦЫ АККАУНТОВ — ЛОКАЛЬНО':'ОФФЛАЙН — ЛОКАЛЬНЫЕ АККАУНТЫ','warn');
    }
    fitStage('menu-stage');fitStage('auth-stage');
    const hm=location.hash.match(/room=([A-Za-z0-9]{4})/);
    if(hm&&!isOpen('auth-screen')){openMp();$('mp-tab-online').click();$('mp-code-input').value=hm[1].toUpperCase();mpStatus('КОД ПОДСТАВЛЕН — НАЖМИ «ВОЙТИ»','warn');}
  })();

  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{fitStage('menu-stage');fitStage('auth-stage');fitBoard();drawNext();});
  lastTime=performance.now();
  rafId=requestAnimationFrame(loop);
})();