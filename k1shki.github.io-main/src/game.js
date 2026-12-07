'use strict';
const SUPABASE_URL='https://mzqgdpygxxddsfyjiaxk.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_7B-N_d0iNJJzT_0VfZxN_w_lBuo5zLD';
const ADMIN_LOGIN='ADM1N';
const KAD_NAMES=['kadaseya','кадасея'];
const KAD_SCORE=666666;
const NET_TIMEOUT=12000;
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
function busy(id,on,label){
const b=$(id);if(!b)return;
if(on){b.dataset.txt=b.textContent;b.disabled=true;b.textContent=label||'...';}
else{b.disabled=false;if(b.dataset.txt)b.textContent=b.dataset.txt;}
}
const clean=v=>String(v||'').replace(/\s+/g,' ').trim();
const authStatus=(m,k)=>{const n=$('auth-status');if(n){n.textContent=m||'';n.className='status'+(k?' '+k:'');}};
const profStatus=(m,k)=>{const n=$('prof-status');if(n){n.textContent=m||'';n.className='status'+(k?' '+k:'');}};
const adminStatus=(m,k)=>{const n=$('admin-status');if(n){n.textContent=m||'';n.className='status'+(k?' '+k:'');}};
let account=null,token=null,setupLogin=null,backendReady=false,bootPromise=null,banMsg='';
function loadSession(){try{const s=JSON.parse(localStorage.getItem('t8-session')||'null');if(s&&s.login&&s.token)return s;}catch(e){}return null;}
function saveSession(){try{if(account&&token)localStorage.setItem('t8-session',JSON.stringify({login:account.login,token}));else localStorage.removeItem('t8-session');}catch(e){}}
function clearSession(){token=null;try{localStorage.removeItem('t8-session');}catch(e){}}
function cacheAccount(){try{if(account)localStorage.setItem('t8-account',JSON.stringify(account));else localStorage.removeItem('t8-account');}catch(e){}}
function loadCachedAccount(){try{const a=JSON.parse(localStorage.getItem('t8-account')||'null');if(a&&a.login)return a;}catch(e){}return null;}
function cacheBackend(v){try{localStorage.setItem('t8-backend',v?'1':'0');}catch(e){}}
function loadCachedBackend(){try{return localStorage.getItem('t8-backend')==='1';}catch(e){return false;}}
async function rpc(fn,args,opt){
if(!db)return{ok:false,error:'НЕТ СВЯЗИ С БАЗОЙ',offline:true};
const tries=(opt&&opt.tries)||2;
const timeout=(opt&&opt.timeout)||NET_TIMEOUT;
for(let a=0;a<tries;a++){
const ctrl=new AbortController();
const t=setTimeout(()=>ctrl.abort(),timeout);
try{
const{data,error}=await db.rpc(fn,args||{}).abortSignal(ctrl.signal);
clearTimeout(t);
if(error)return{ok:false,error:error.message||'ОШИБКА ЗАПРОСА',code:error.code};
const out=data||{ok:false,error:'ПУСТОЙ ОТВЕТ'};
if(out&&out.banned===true&&fn!=='ttrizz_admin_ban'&&fn!=='ttrizz_admin_bans')forceBanLogout(out.error);
return out;
}catch(e){
clearTimeout(t);
if(a+1<tries){await new Promise(r=>setTimeout(r,350));continue;}
return{ok:false,error:'СЕТЬ НЕДОСТУПНА',offline:true};
}
}
}
async function q(builder){
const c=new AbortController();
const t=setTimeout(()=>c.abort(),NET_TIMEOUT);
try{return await builder.abortSignal(c.signal);}
finally{clearTimeout(t);}
}
function bootstrap(){
if(bootPromise)return bootPromise;
bootPromise=(async()=>{
const s=loadSession();
if(s){
const ca=loadCachedAccount();
if(ca&&ca.login===s.login){account=ca;token=s.token;applyAccountUI();show('auth-screen',false);show('main-menu',true);}
const r=await rpc('ttrizz_session',{p_login:s.login,p_token:s.token},{tries:2});
if(r.code==='PGRST202')backendReady=false;
else if(!r.offline)backendReady=true;
if(r.ok){account=Object.assign({},r.account,{src:'cloud'});token=s.token;saveSession();cacheAccount();}
else if(!r.offline&&r.code!=='PGRST202'){account=null;clearSession();cacheAccount();}
}else{
const r=await rpc('ttrizz_session',{p_login:'',p_token:''},{tries:1,timeout:8000});
if(r.code==='PGRST202')backendReady=false;
else if(!r.offline)backendReady=true;
}
cacheBackend(backendReady);
applyAccountUI();soloUI();
if(banMsg){openAuth();authStatus(banMsg,'bad');}
else if(!backendReady&&db)authStatus('ВЫПОЛНИ SQL В SUPABASE (СХЕМА ЗАЩИТЫ)','warn');
return backendReady;
})();
return bootPromise;
}
setInterval(()=>{if(!db||document.hidden||!backendReady)return;rpc('ttrizz_session',{p_login:'',p_token:''},{tries:1,timeout:8000});},240000);
const isAdmin=()=>!!(account&&account.is_admin&&account.login===ADMIN_LOGIN);
function nick(){
if(account)return account.login;
const a=$('player-nick'),b=$('menu-nick');
return clean((a&&a.value)||(b&&b.value))||'ИГРОК';
}
function kadaseyaUnlocked(){
if(account){
const l=(account.login||'').toLowerCase();
if(KAD_NAMES.includes(l))return true;
if(account.kadaseya_unlocked)return true;
}
try{if(localStorage.getItem('t8-kadaseya')==='1')return true;}catch(e){}
return false;
}
async function unlockKadaseya(){
if(kadaseyaUnlocked())return;
try{localStorage.setItem('t8-kadaseya','1');}catch(e){}
if(account){
const r=await rpc('ttrizz_unlock_kadaseya',{p_login:account.login,p_token:token});
if(r.ok&&r.account){account=Object.assign({},account,r.account);cacheAccount();applyAccountUI();}
}
soloUI();
}
function checkKadaseyaUnlock(){
if(zen&&score>=KAD_SCORE&&!kadaseyaUnlocked()){
unlockKadaseya();
popText('КАДАСЕЯ ОТКРЫТА',canvas.width/2,canvas.height/2,'#ffe600');
}
}
function applyAccountUI(){
const adm=isAdmin(),n=nick();
const set=(id,v)=>{const e=$(id);if(e)e.textContent=v;};
set('acc-avatar',(n[0]||'?').toUpperCase());set('acc-nick',n);
set('acc-login',account?'АККАУНТ В БАЗЕ':'РЕЗУЛЬТАТЫ НЕ В БАЗУ');
const b=$('acc-badge');if(b){b.textContent=adm?'ADMIN':(account?'ИГРОК':'ГОСТЬ');b.className='badge'+(adm?'':' guest');}
set('acc-stats',account?('РЕКОРД: '+(account.best_score||0)+' · ПОБЕД: '+(account.wins||0)+' · ИГР: '+(account.games||0)):'ГОСТЬ · РЕКОРД ТОЛЬКО В БРАУЗЕРЕ');
const ba=$('btn-account');if(ba)ba.textContent=account?'ПРОФИЛЬ':'ВОЙТИ';
show('guest-nick-box',!account);
const pn=$('player-nick');if(pn){pn.value=n;pn.disabled=!!account;}
const mn=$('menu-nick');if(mn&&!account&&mn.value!==n)mn.value=n;
const sl=$('side-nick-label');if(sl)sl.textContent=account?'НИК АККАУНТА':'НИК ГОСТЯ';
set('prof-avatar',(n[0]||'?').toUpperCase());set('prof-nick',n);
set('prof-login',account?'АККАУНТ В БАЗЕ':'ГОСТЬ');
const pb=$('prof-badge');if(pb){pb.textContent=adm?'ADMIN':(account?'ИГРОК':'ГОСТЬ');pb.className='badge'+(adm?'':' guest');}
set('prof-stats',account?('РЕКОРД: '+(account.best_score||0)+' · ПОБЕД: '+(account.wins||0)+' · ИГР: '+(account.games||0)):'ВОЙДИ, ЧТОБЫ ПИСАТЬ В БАЗУ');
show('prof-pass-section',!!account);
const lo=$('prof-logout');if(lo)lo.textContent=account?'ВЫЙТИ ИЗ АККАУНТА':'ВОЙТИ В АККАУНТ';
show('admin-panel',isAdmin()&&!isGuest()&&!isBattle()&&gameStarted);
soloUI();
}
function setAuthMode(m){
show('auth-form-login',m==='login');show('auth-form-reg',m==='reg');show('auth-form-admin',m==='admin');
show('auth-tabs',m!=='admin');
const a=$('auth-tab-login'),b=$('auth-tab-reg');
if(a)a.classList.toggle('active',m==='login');
if(b)b.classList.toggle('active',m==='reg');
const t=$('auth-title');
if(t)t.textContent=m==='admin'?(setupLogin&&setupLogin!==ADMIN_LOGIN?'НОВЫЙ ПАРОЛЬ':'ПАРОЛЬ АДМИНА'):(m==='reg'?'РЕГИСТРАЦИЯ':'ВХОД');
const btn=$('auth-do-admin');
if(btn)btn.textContent=(m==='admin'&&setupLogin&&setupLogin!==ADMIN_LOGIN)?'★ СОХРАНИТЬ И ВОЙТИ':'★ УСТАНОВИТЬ И ВОЙТИ';
authStatus('');fitStage('auth-stage');
}
function openAuth(){setupLogin=null;show('auth-screen',true);show('main-menu',false);setAuthMode('login');fitStage('auth-stage');}
function closeAuth(){show('auth-screen',false);show('main-menu',true);fitStage('menu-stage');}
function adoptAccount(r){
account=Object.assign({},r.account,{src:'cloud'});
if(r.token)token=r.token;
banMsg='';
saveSession();cacheAccount();applyAccountUI();
}
async function doLogin(){
const l=clean($('au-login').value),p=$('au-pass').value||'';
if(!l)return authStatus('ВВЕДИ НИК','bad');
if(!p)return authStatus('ВВЕДИ ПАРОЛЬ','bad');
busy('auth-do-login',true,'ПОДКЛЮЧАЕМСЯ...');
authStatus('ПРОВЕРЯЕМ...','warn');
const wake=setTimeout(()=>authStatus('БАЗА ПРОСЫПАЕТСЯ · ЕЩЁ НЕМНОГО...','warn'),3500);
const r=await rpc('ttrizz_login',{p_login:l,p_password:p},{tries:2,timeout:15000});
clearTimeout(wake);busy('auth-do-login',false);
if(r.banned)return authStatus(r.error||'АККАУНТ ЗАБАНЕН','bad');
if(r.code==='PGRST202'){backendReady=false;cacheBackend(false);return authStatus('ВЫПОЛНИ SQL В SUPABASE','bad');}
if(r.offline)return authStatus('НЕТ СВЯЗИ С БАЗОЙ · ПОВТОРИ','bad');
if(r.need_setup){setupLogin=r.login;setAuthMode('admin');authStatus(r.isAdmin?'ЗАДАЙ ПАРОЛЬ АДМИНА':'АККАУНТ БЕЗ ПАРОЛЯ — ЗАДАЙ НОВЫЙ','warn');return;}
if(!r.ok)return authStatus(r.error||'ОШИБКА ВХОДА','bad');
backendReady=true;cacheBackend(true);
adoptAccount(r);closeAuth();fetchLB(true);
}
async function doRegister(){
const l=clean($('au-reg-login').value);
const p1=$('au-reg-pass').value||'',p2=$('au-reg-pass2').value||'';
if(p1.length<4)return authStatus('ПАРОЛЬ: МИН. 4 СИМВОЛА','bad');
if(p1!==p2)return authStatus('ПАРОЛИ НЕ СОВПАДАЮТ','bad');
busy('auth-do-reg',true,'СОЗДАЁМ...');
authStatus('СОЗДАЁМ...','warn');
const r=await rpc('ttrizz_register',{p_login:l,p_password:p1},{tries:2,timeout:15000});
busy('auth-do-reg',false);
if(r.code==='PGRST202'){backendReady=false;cacheBackend(false);return authStatus('ВЫПОЛНИ SQL В SUPABASE','bad');}
if(r.offline)return authStatus('НЕТ СВЯЗИ С БАЗОЙ · ПОВТОРИ','bad');
if(!r.ok)return authStatus(r.error||'ОШИБКА РЕГИСТРАЦИИ','bad');
backendReady=true;cacheBackend(true);
adoptAccount(r);closeAuth();fetchLB(true);
}
async function doAdminSetup(){
const login=setupLogin||ADMIN_LOGIN;
const p1=$('au-adm-pass').value||'',p2=$('au-adm-pass2').value||'';
if(p1.length<4)return authStatus('ПАРОЛЬ: МИН. 4 СИМВОЛА','bad');
if(p1!==p2)return authStatus('ПАРОЛИ НЕ СОВПАДАЮТ','bad');
busy('auth-do-admin',true,'СОХРАНЯЕМ...');
authStatus('СОХРАНЯЕМ...','warn');
const r=await rpc('ttrizz_set_password',{p_login:login,p_password:p1},{tries:2,timeout:15000});
busy('auth-do-admin',false);
if(r.code==='PGRST202'){backendReady=false;cacheBackend(false);return authStatus('ВЫПОЛНИ SQL В SUPABASE','bad');}
if(r.offline)return authStatus('НЕТ СВЯЗИ С БАЗОЙ · ПОВТОРИ','bad');
if(!r.ok)return authStatus(r.error||'ОШИБКА','bad');
backendReady=true;cacheBackend(true);
setupLogin=null;adoptAccount(r);closeAuth();fetchLB(true);
}
function doLogout(){
account=null;banMsg='';clearSession();cacheAccount();
show('profile-modal',false);applyAccountUI();openAuth();
}
function forceBanLogout(msg){
banMsg=msg||'АККАУНТ ЗАБАНЕН';
account=null;clearSession();cacheAccount();
if(gameStarted)exitMenu();
show('profile-modal',false);
applyAccountUI();openAuth();
authStatus(banMsg,'bad');
}
on('auth-tab-login','click',()=>{setupLogin=null;setAuthMode('login');});
on('auth-tab-reg','click',()=>{setupLogin=null;setAuthMode('reg');});
on('auth-do-login','click',doLogin);
on('auth-do-reg','click',doRegister);
on('auth-do-admin','click',doAdminSetup);
on('auth-admin-back','click',()=>{setupLogin=null;setAuthMode('login');});
on('auth-guest','click',()=>{account=null;banMsg='';clearSession();cacheAccount();applyAccountUI();closeAuth();});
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
const r=await rpc('ttrizz_change_password',{p_login:account.login,p_token:token,p_old:o,p_new:n1});
if(!r.ok)return profStatus(r.error||'ОШИБКА','bad');
$('prof-old').value='';$('prof-new').value='';$('prof-new2').value='';
profStatus('ПАРОЛЬ ИЗМЕНЁН — ВОЙДИ ЗАНОВО','good');
clearSession();account=null;cacheAccount();applyAccountUI();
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
const DEF_PHYS={bounce:22,elast:60};
const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH_MQ='(max-width:1024px),(hover:none) and (pointer:coarse)';
const WEAK_HW=((navigator.hardwareConcurrency||8)<=4)||((navigator.deviceMemory||8)<=4);
let speed={...DEF_SPEED},flags={...DEF_FLAGS},shakeIntensity=100;
let phys={...DEF_PHYS};
let padScale=100,boardScale=100;
let zen=false,kad=false,jelly=false,soloMode='normal',zenAccel=false;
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
const activeSpeed=()=>zen?speed:DEF_SPEED;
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
const anyModal=()=>isOpen('solo-modal')||isOpen('picker-modal')||isOpen('settings-modal')||isOpen('leaders-modal')||isOpen('mp-modal')||isOpen('restart-modal')||isOpen('profile-modal');
function gravityInterval(){
const v=Number(dropInterval);
if(isFinite(v)&&v>=16)return v;
const s=Number(activeSpeed().start);
return isFinite(s)&&s>=16?s:800;
}
function armDrop(delay){
const iv=gravityInterval();
nextDropAt=performance.now()+(typeof delay==='number'?delay:iv);
}
function dropAllowed(){
if(kad||jelly)return false;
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
return'<svg width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'" shape-rendering="crispEdges">'+r+'</svg>';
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
function accelPreview(){
const el=$('accel-preview');if(!el)return;
const at=lv=>Math.max(speed.min,speed.start-(lv-1)*speed.step);
el.textContent='1 УР. '+speed.start+' МС · 5 УР. '+at(5)+' МС · 10 УР. '+at(10)+' МС';
}
function syncSpeedControls(){
[['set-start-speed','num-start','start'],['set-speed-step','num-step','step'],['set-min-speed','num-min','min']].forEach(([sid,nid,key])=>{
const s=$(sid),n=$(nid);
if(s)s.value=speed[key];
if(n&&document.activeElement!==n)n.value=speed[key];
});
accelPreview();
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
function syncPhysControls(){
const a=$('set-bounce'),an=$('num-bounce'),b=$('set-elast'),bn=$('num-elast');
if(a)a.value=phys.bounce;
if(an&&document.activeElement!==an)an.value=phys.bounce;
if(b)b.value=phys.elast;
if(bn&&document.activeElement!==bn)bn.value=phys.elast;
}
const speedVisible=()=>gameStarted?zen:soloMode==='zen';
function speedUI(){
const on=speedVisible();
show('speed-sec',on);
show('speed-locked-hint',!on);
show('accel-rows',on&&zenAccel);
const cb=$('tgl-zen-accel');if(cb)cb.checked=zenAccel;
accelPreview();
}
function refreshSpeed(){
if(gameStarted&&!gameOver&&!isGuest()){dropInterval=recalc();armDrop();stats();}
}
function saveBg(){try{if(bgImage&&bgImage.src)localStorage.setItem('t8-bg',bgImage.src);else localStorage.removeItem('t8-bg');}catch(e){}}
function save(){try{
localStorage.setItem('t8-ui',JSON.stringify(UI));
localStorage.setItem('t8-pieces',JSON.stringify(PIECE));
localStorage.setItem('t8-speed',JSON.stringify(speed));
localStorage.setItem('t8-zenaccel',zenAccel?'1':'0');
localStorage.setItem('t8-phys',JSON.stringify(phys));
localStorage.setItem('t8-flags',JSON.stringify(flags));
localStorage.setItem('t8-op',uiOpacity);
localStorage.setItem('t8-usebg',useBg);
localStorage.setItem('t8-shake',shakeIntensity);
localStorage.setItem('t8-trip',trip?'1':'0');
localStorage.setItem('t8-quality',quality);
localStorage.setItem('t8-padscale',padScale);
localStorage.setItem('t8-boardscale',boardScale);
localStorage.setItem('t8-solomode',soloMode);
}catch(e){}}
function load(){try{
const u=localStorage.getItem('t8-ui');if(u)UI={...DEF_UI,...JSON.parse(u)};
const p=localStorage.getItem('t8-pieces');if(p)PIECE={...DEF_PIECE,...JSON.parse(p)};
const s=localStorage.getItem('t8-speed');if(s)speed={...DEF_SPEED,...JSON.parse(s)};
zenAccel=localStorage.getItem('t8-zenaccel')==='1';
const ph=localStorage.getItem('t8-phys');if(ph)phys={...DEF_PHYS,...JSON.parse(ph)};
const f=localStorage.getItem('t8-flags');if(f)flags={...DEF_FLAGS,...JSON.parse(f)};
const o=localStorage.getItem('t8-op');if(o)uiOpacity=parseInt(o)||75;
const ub=localStorage.getItem('t8-usebg');if(ub!==null)useBg=ub==='true';
const sh=localStorage.getItem('t8-shake');if(sh!==null&&!isNaN(parseInt(sh)))shakeIntensity=parseInt(sh);
const ps=localStorage.getItem('t8-padscale');if(ps!==null&&!isNaN(parseInt(ps)))padScale=parseInt(ps);
const bs=localStorage.getItem('t8-boardscale');if(bs!==null&&!isNaN(parseInt(bs)))boardScale=Math.min(100,Math.max(55,parseInt(bs)));
const sm=localStorage.getItem('t8-solomode');
if(sm==='normal'||sm==='zen'||sm==='jelly'||sm==='kadaseya')soloMode=sm;
else if(localStorage.getItem('t8-zen')==='1')soloMode='zen';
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
const RST_ICON='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1"/><path d="M3 4.2v5h5"/></svg>';
function buildSpeedSection(){
const anchor=$('set-start-speed');if(!anchor)return;
const sec=anchor.closest('.sec');if(!sec)return;
sec.id='speed-sec';
const h=sec.querySelector('h3');if(h)h.textContent='СКОРОСТЬ ПАДЕНИЯ · МЕДИТАЦИЯ';
let box=$('accel-rows');
if(!box){
box=document.createElement('div');box.id='accel-rows';
const st=$('set-speed-step'),mn=$('set-min-speed');
const ss=st?(st.closest('.slider')||st.parentElement):null;
const ms=mn?(mn.closest('.slider')||mn.parentElement):null;
if(ss)box.appendChild(ss);
if(ms)box.appendChild(ms);
const pv=document.createElement('div');pv.id='accel-preview';pv.className='hint';
box.appendChild(pv);
sec.appendChild(box);
}
if(!$('tgl-zen-accel')){
const lab=document.createElement('label');lab.className='check';lab.id='accel-check';
lab.innerHTML='<input type="checkbox" id="tgl-zen-accel"><span>УСКОРЕНИЕ ПО УРОВНЯМ</span>';
sec.insertBefore(lab,box);
const cb=lab.querySelector('input');
cb.checked=zenAccel;
cb.addEventListener('change',()=>{
zenAccel=cb.checked;
speedUI();refreshSpeed();save();
flash('speed-sec',zenAccel?'good':'bad');
});
}
if(!$('accel-hint')){
const hint=document.createElement('div');hint.className='hint';hint.id='accel-hint';
hint.textContent='ВЫКЛ — СКОРОСТЬ ВСЕГДА КАК НА СТАРТЕ. ВКЛ — ФИГУРЫ ПАДАЮТ БЫСТРЕЕ С КАЖДЫМ УРОВНЕМ, НИЖЕ ПОЯВЯТСЯ СИЛА УСКОРЕНИЯ И ПРЕДЕЛ.';
sec.appendChild(hint);
}
if(!$('speed-locked-hint')){
const note=document.createElement('div');note.className='sec hidden';note.id='speed-locked-hint';
note.innerHTML='<h3>СКОРОСТЬ ПАДЕНИЯ</h3><div class="hint">НАСТРАИВАЕТСЯ ТОЛЬКО В РЕЖИМЕ «МЕДИТАЦИЯ». В ОСТАЛЬНЫХ РЕЖИМАХ СКОРОСТЬ ФИКСИРОВАННАЯ.</div>';
sec.parentNode.insertBefore(note,sec);
}
const zc=$('solo-mode-zen');
if(zc){
const list=zc.querySelector('.solo-list');
if(list){
list.querySelectorAll('span').forEach(s=>{if(/СКОРОСТЬ ВСЕГДА/i.test(s.textContent))s.textContent='СКОРОСТЬ ПАДЕНИЯ — В НАСТРОЙКАХ';});
if(!list.querySelector('.zen-accel-note')){
const s=document.createElement('span');s.className='zen-accel-note';
s.textContent='УСКОРЕНИЕ ВКЛЮЧАЕТСЯ ОТДЕЛЬНО';
list.appendChild(s);
}
}
}
}
function buildPhysicsSettings(){
if($('set-bounce'))return;
const anchor=$('set-start-speed');
if(!anchor)return;
const sec=anchor.closest('.sec');
if(!sec||!sec.parentNode)return;
const wrap=document.createElement('div');
wrap.className='sec';
wrap.id='phys-sec';
wrap.innerHTML=
'<h3>ФИЗИКА ЖЕЛЕ · ЖЕЛЕТРИС</h3>'+
'<div class="slider"><label>УПРУГОСТЬ <span class="s-ctl">'+
'<input id="num-bounce" class="num sel" type="number" min="0" max="100" step="1">'+
'<button id="rst-bounce" class="rst" type="button" title="Сбросить">'+RST_ICON+'</button>'+
'</span></label><input id="set-bounce" type="range" min="0" max="100" step="1"></div>'+
'<div class="slider"><label>ЭЛАСТИЧНОСТЬ <span class="s-ctl">'+
'<input id="num-elast" class="num sel" type="number" min="0" max="100" step="1">'+
'<button id="rst-elast" class="rst" type="button" title="Сбросить">'+RST_ICON+'</button>'+
'</span></label><input id="set-elast" type="range" min="0" max="100" step="1"></div>'+
'<div class="hint">УПРУГОСТЬ — ОТСКОК ОТ ПОЛА И ФИГУР. ЭЛАСТИЧНОСТЬ — НАСКОЛЬКО СИЛЬНО ЖЕЛЕ МНЁТСЯ И ДРОЖИТ. 0 — ПОЧТИ ТВЁРДОЕ, 100 — ЖИДКОЕ.</div>';
sec.parentNode.insertBefore(wrap,sec.nextSibling);
}
function wirePhysicsSettings(){
if(!$('set-bounce')||NUM_CFG.bounce)return;
NUM_CFG.bounce=wireNum({slider:'set-bounce',num:'num-bounce',rst:'rst-bounce',min:0,max:100,def:DEF_PHYS.bounce,
set:v=>{phys.bounce=v;},sync:syncPhysControls});
NUM_CFG.elast=wireNum({slider:'set-elast',num:'num-elast',rst:'rst-elast',min:0,max:100,def:DEF_PHYS.elast,
set:v=>{phys.elast=v;},sync:syncPhysControls});
syncPhysControls();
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
r.onload=ev=>{const i=new Image();i.onload=()=>{bgImage=i;applyBg(i.src);bgStatus();saveBg();};i.src=ev.target.result;};
r.readAsDataURL(f);e.target.value='';
});
on('bg-reset','click',()=>{bgImage=null;applyBg(null);bgStatus();saveBg();});
on('settings-reset','click',()=>{
if(!confirm('Сбросить все настройки?'))return;
PIECE={...DEF_PIECE};UI={...DEF_UI};flags={...DEF_FLAGS};
useBg=true;bgImage=null;trip=false;quality='auto';zenAccel=false;
NUM_CFG.start.apply(DEF_SPEED.start);
NUM_CFG.step.apply(DEF_SPEED.step);
NUM_CFG.min.apply(DEF_SPEED.min);
NUM_CFG.shake.apply(100);
NUM_CFG.op.apply(75);
NUM_CFG.pad.apply(100);
NUM_CFG.board.apply(100);
if(NUM_CFG.bounce)NUM_CFG.bounce.apply(DEF_PHYS.bounce);
if(NUM_CFG.elast)NUM_CFG.elast.apply(DEF_PHYS.elast);
applyBg(null);applyUI();applyFlags();applyTrip();resolveQuality();updateQualityUI();bgStatus();saveBg();
buildColors();buildUIColors();buildPresets();speedUI();save();
if(gameStarted&&!isGuest())reset();
flash('settings-reset','good');
});
function ensureKadCard(){
if($('solo-mode-kadaseya'))return;
const zenCard=$('solo-mode-zen');
const solos=zenCard?zenCard.parentElement:document.querySelector('.solos');
if(!solos)return;
const b=document.createElement('button');
b.type='button';b.id='solo-mode-kadaseya';b.className='solo-card kad hidden';
b.innerHTML='<div class="solo-head">✦ КАДАСЕЯ</div><div class="solo-list"><span>НЕТ ГРАВИТАЦИИ: ▼ ОПУСКАЕТ, ▲ ПОДНИМАЕТ</span><span>«ПОСТАВИТЬ» ТЕПЕРЬ ВРАЩАЕТ ФИГУРУ</span><span>КЛИК ПО NEXT — ВЫБОР ЛЮБОЙ ФИГУРЫ</span><span>БОСС И РЕКОРДЫ КАК В ОБЫЧНОЙ</span></div><div class="solo-tag">СЕКРЕТ</div>';
solos.appendChild(b);
}
function ensureJellyCard(){
if($('solo-mode-jelly'))return;
const zenCard=$('solo-mode-zen');
const solos=zenCard?zenCard.parentElement:document.querySelector('.solos');
if(!solos)return;
const b=document.createElement('button');
b.type='button';b.id='solo-mode-jelly';b.className='solo-card jelly';
b.innerHTML='<div class="solo-head"><span class="jelly-blob" aria-hidden="true"></span>ЖЕЛЕТРИС</div><div class="solo-list"><span>ФИГУРЫ — МЯГКОЕ ЖЕЛЕ: МНУТСЯ И ПРУЖИНЯТ</span><span>W / Q — ВРАЩЕНИЕ · ЗАЖМИ — КРУТИТСЯ</span><span>ЛИНИИ СЧИТАЮТСЯ ПО ЗАПОЛНЕНИЮ ЖЕЛЕ</span><span>УПРУГОСТЬ И ЭЛАСТИЧНОСТЬ — В НАСТРОЙКАХ</span><span>БЕЗ БОССА · РЕЗУЛЬТАТЫ НЕ ПИШУТСЯ</span></div><div class="solo-tag">ФИЗИКА</div>';
b.addEventListener('click',()=>setSoloMode('jelly'));
if(zenCard&&zenCard.nextSibling)zenCard.parentElement.insertBefore(b,zenCard.nextSibling);
else solos.appendChild(b);
}
function ensurePicker(){
if($('picker-modal'))return;
const m=document.createElement('div');
m.id='picker-modal';m.className='modal hidden';
m.innerHTML='<div class="win w-sm"><div class="win-head"><span class="win-title">ВЫБОР ФИГУРЫ</span><button class="x" id="picker-close" type="button">×</button></div><div class="win-body"><div class="picker-grid" id="picker-grid"></div></div></div>';
document.body.appendChild(m);
}
const KAD_UP_TEXT='▲';
const KAD_ROT_SVG='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.34-5.66"/><path d="M20 4v4h-4"/></svg>';
function ensurePadIcons(){
[['mob-rotate',KAD_UP_TEXT,'Поднять',true],['mob-drop',KAD_ROT_SVG,'Повернуть',false]].forEach(([id,content,label,isText])=>{
const el=$(id);if(!el||el.querySelector('.ic-kad'))return;
const normal=document.createElement('span');
normal.className='ic-normal';
while(el.firstChild)normal.appendChild(el.firstChild);
const kad=document.createElement('span');
kad.className='ic-kad'+(isText?' ic-text':'');
kad.setAttribute('aria-label',label);
kad.textContent=isText?content:'';
if(!isText)kad.innerHTML=content;
el.appendChild(normal);
el.appendChild(kad);
});
}
function soloModes(){
const list=['normal','zen','jelly'];
if(kadaseyaUnlocked())list.push('kadaseya');
return list;
}
function soloUI(){
const unlocked=kadaseyaUnlocked();
if(!unlocked&&soloMode==='kadaseya')soloMode='normal';
show('solo-mode-kadaseya',unlocked);
const a=$('solo-mode-normal'),b=$('solo-mode-zen'),c=$('solo-mode-kadaseya'),j=$('solo-mode-jelly');
if(a)a.classList.toggle('active',soloMode==='normal');
if(b)b.classList.toggle('active',soloMode==='zen');
if(c)c.classList.toggle('active',soloMode==='kadaseya');
if(j)j.classList.toggle('active',soloMode==='jelly');
const st=$('solo-start');
if(st){
st.textContent=soloMode==='zen'?'☯ НАЧАТЬ МЕДИТАЦИЮ':(soloMode==='kadaseya'?'✦ РЕЖИМ КАДАСЕЯ':(soloMode==='jelly'?'◉ НАЧАТЬ ЖЕЛЕТРИС':'▶ НАЧАТЬ ИГРУ'));
st.classList.toggle('zen',soloMode==='zen');
st.classList.toggle('jelly',soloMode==='jelly');
}
speedUI();
}
function setSoloMode(m){
if(m==='kadaseya'&&!kadaseyaUnlocked())return;
soloMode=m;soloUI();save();
}
function openSolo(){soloUI();nextDropAt=0;show('solo-modal',true);}
function closeSolo(){show('solo-modal',false);armDrop();}
on('solo-mode-normal','click',()=>setSoloMode('normal'));
on('solo-mode-zen','click',()=>setSoloMode('zen'));
on('solo-mode-kadaseya','click',()=>setSoloMode('kadaseya'));
on('solo-close','click',closeSolo);
on('solo-start','click',()=>{closeSolo();startSingle();});
function buildPicker(){
const grid=$('picker-grid');if(!grid)return;
grid.innerHTML='';
Object.keys(SHAPES).forEach(t=>{
const b=document.createElement('button');
b.type='button';b.className='pick-btn';b.title=t;
b.innerHTML=svgPiece(t,cellColor(t));
b.addEventListener('click',()=>pickPiece(t));
grid.appendChild(b);
});
}
function pickPiece(t){
const own=isOnline()?mySeat:0;
next[own]={type:t,matrix:SHAPES[t].map(r=>[...r]),x:0,y:0};
drawNext();
closePicker();
}
function openPicker(){
if(!kad||!gameStarted||gameOver)return;
buildPicker();show('picker-modal',true);
}
function closePicker(){show('picker-modal',false);armDrop();}
on('picker-close','click',closePicker);
on('next','click',openPicker);
on('next-panel','click',openPicker);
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
function buildAdminReset(){
const panel=$('admin-panel');if(!panel||$('admin-reset-pass'))return;
const wrap=document.createElement('div');
wrap.style.marginTop='8px';
wrap.innerHTML=
'<input id="admin-reset-login" class="inp sm sel" placeholder="НИК ИГРОКА" autocomplete="off">'+
'<input id="admin-reset-pass" class="inp sm sel" type="text" placeholder="НОВЫЙ ПАРОЛЬ" autocomplete="off">'+
'<button id="admin-reset-btn" class="btn2 wide" type="button">СБРОСИТЬ ПАРОЛЬ ИГРОКА</button>';
panel.appendChild(wrap);
on('admin-reset-btn','click',async()=>{
if(!isAdmin())return adminStatus('НЕТ ПРАВ','bad');
const t=clean($('admin-reset-login').value),p=$('admin-reset-pass').value||'';
if(!t||p.length<4)return adminStatus('НИК + ПАРОЛЬ (МИН.4)','bad');
const r=await rpc('ttrizz_admin_reset',{p_login:account.login,p_token:token,p_target:t,p_new:p});
if(!r.ok)return adminStatus(r.error||'ОШИБКА','bad');
$('admin-reset-login').value='';$('admin-reset-pass').value='';
adminStatus('ПАРОЛЬ СБРОШЕН → '+t,'good');
});
}
function renderBanList(list){
const box=$('admin-ban-list');if(!box)return;
if(!list||!list.length){box.innerHTML='<div class="hint">БАНОВ НЕТ</div>';return;}
box.innerHTML=list.map(e=>
'<div class="ban-row"><span class="ban-nick">'+esc(e.login)+'</span>'+
'<span class="ban-why">'+esc(e.reason||'БЕЗ ПРИЧИНЫ')+'</span>'+
'<button class="btn2 sm ban-off" type="button" data-nick="'+esc(e.login)+'">СНЯТЬ</button></div>'
).join('');
box.querySelectorAll('.ban-off').forEach(b=>b.addEventListener('click',()=>setBan(b.dataset.nick,false,'')));
}
async function loadBanList(){
if(!isAdmin())return adminStatus('НЕТ ПРАВ','bad');
busy('admin-ban-list-btn',true,'ЗАГРУЗКА...');
const r=await rpc('ttrizz_admin_bans',{p_login:account.login,p_token:token});
busy('admin-ban-list-btn',false);
if(!r.ok)return adminStatus(r.error||'ОШИБКА','bad');
renderBanList(r.list);
adminStatus('БАНОВ: '+((r.list&&r.list.length)||0),'good');
}
async function setBan(target,banned,reason){
if(!isAdmin())return adminStatus('НЕТ ПРАВ','bad');
const t=clean(target);
if(!t)return adminStatus('ВВЕДИ НИК','bad');
if(banned&&!confirm('ЗАБАНИТЬ АККАУНТ «'+t+'»?\nОн не сможет войти и писать результаты.'))return;
busy('admin-ban-btn',true,'...');busy('admin-unban-btn',true,'...');
const r=await rpc('ttrizz_admin_ban',{p_login:account.login,p_token:token,p_target:t,p_banned:!!banned,p_reason:clean(reason||'')});
busy('admin-ban-btn',false);busy('admin-unban-btn',false);
if(!r.ok)return adminStatus(r.error||'ОШИБКА','bad');
adminStatus((r.is_banned?'ЗАБАНЕН → ':'РАЗБАНЕН → ')+r.login,r.is_banned?'warn':'good');
flash('admin-ban-btn',r.is_banned?'bad':'good');
if(r.is_banned){const n=$('admin-ban-nick');if(n)n.value='';const rs=$('admin-ban-reason');if(rs)rs.value='';}
loadBanList();
}
function buildAdminBan(){
const panel=$('admin-panel');if(!panel||$('admin-ban-nick'))return;
const wrap=document.createElement('div');
wrap.className='ban-box';
wrap.innerHTML=
'<div class="ban-title">БАН АККАУНТА</div>'+
'<input id="admin-ban-nick" class="inp sm sel" placeholder="НИК ИГРОКА" autocomplete="off">'+
'<input id="admin-ban-reason" class="inp sm sel" placeholder="ПРИЧИНА (НЕОБЯЗАТЕЛЬНО)" autocomplete="off">'+
'<div class="ban-actions">'+
'<button id="admin-ban-btn" class="btn2 danger" type="button">ЗАБАНИТЬ</button>'+
'<button id="admin-unban-btn" class="btn2" type="button">РАЗБАНИТЬ</button>'+
'</div>'+
'<button id="admin-ban-list-btn" class="btn2 wide" type="button">СПИСОК БАНОВ</button>'+
'<div id="admin-ban-list" class="ban-list"></div>';
panel.appendChild(wrap);
on('admin-ban-btn','click',()=>setBan($('admin-ban-nick').value,true,$('admin-ban-reason').value));
on('admin-unban-btn','click',()=>setBan($('admin-ban-nick').value,false,''));
on('admin-ban-list-btn','click',loadBanList);
on('admin-ban-nick','keydown',e=>{if(e.key==='Enter'){e.preventDefault();setBan($('admin-ban-nick').value,true,$('admin-ban-reason').value);}});
}
function openSettings(){
if(gameStarted&&!isGuest()&&!gameOver){settingsFromGame=true;settingsPrevPaused=isPaused;if(!isPaused){isPaused=true;pauseBtn();sendState(true);}}
else settingsFromGame=false;
nextDropAt=0;syncSpeedControls();syncPhysControls();speedUI();show('settings-modal',true);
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
if(jelly){const a=jellyActive;jellyBodies=a?[a]:[];jellyGridClear();jellyRebuild();}
});
on('admin-squares','click',()=>{
if(!isAdmin()||isGuest())return;
cheat2x5=!cheat2x5;
$('admin-squares').textContent=cheat2x5?'ВЫКЛЮЧИТЬ ЧИТЫ':'ФИГУРА 2x5';
});
on('admin-apply-score','click',async()=>{
if(!isAdmin())return;
adminStatus('ОЧКИ МЕНЯЮТСЯ ТОЛЬКО ИГРОКОМ (ЗАЩИТА)','warn');
});
on('admin-apply-nick','click',async()=>{
if(!isAdmin())return;
adminStatus('СМЕНА НИКА ОТКЛЮЧЕНА (ЗАЩИТА)','warn');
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
if(kind==='single'){
const star=(e.kadaseya||e.kad)?'<span class="lb-star" title="РЕКОРД В РЕЖИМЕ КАДАСЕЯ">✦</span>':'';
h+='<div class="lrow"><span class="lrank">'+(i+1)+'.</span>'+star+'<span class="lname">'+esc(e.name)+'</span><span class="lscore">'+(Number(e.score)||0)+'</span></div>';
}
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
const lbInflight={};
function lbCacheRead(m){try{const o=JSON.parse(localStorage.getItem('t8-lb-'+m)||'null');if(o&&Array.isArray(o.d))return o;}catch(e){}return null;}
function lbCacheWrite(m,d){try{localStorage.setItem('t8-lb-'+m,JSON.stringify({t:Date.now(),d:d||[]}));}catch(e){}}
async function fetchLB(force){
const m=lbMode;
const cached=lbCacheRead(m);
if(cached)renderLB(cached.d,m);
else lbHTML('<div class="empty">ЗАГРУЗКА...</div>');
const n=$('lb-note');
if(n)n.textContent=account?'':'ГОСТЬ · РЕЗУЛЬТАТЫ НЕ В БАЗУ';
if(!db){localFallback();return;}
if(lbInflight[m]&&!force)return;
if(cached&&Date.now()-cached.t<45000&&!force){if(n)n.textContent=(account?'':'ГОСТЬ · ')+'КЭШ · СВЕЖИЙ';return;}
lbInflight[m]=true;
if(n&&cached)n.textContent='ОБНОВЛЯЕМ...';
try{
let data;
if(m==='single'){
let r=await q(db.from('leaderboard').select('name, score, kadaseya').order('score',{ascending:false}).limit(20));
if(r.error)r=await q(db.from('leaderboard').select('name, score').order('score',{ascending:false}).limit(20));
if(r.error)throw r.error;
data=r.data;
}
else if(m==='coop'){const r=await q(db.from('coop_leaderboard').select('nick1, nick2, score, played_at').order('score',{ascending:false}).limit(20));if(r.error)throw r.error;data=r.data;}
else{const r=await q(db.from('battle_leaderboard').select('nick, wins').order('wins',{ascending:false}).limit(20));if(r.error)throw r.error;data=r.data;}
lbCacheWrite(m,data);
if(lbMode===m){renderLB(data,m);if(n)n.textContent=account?'':'ГОСТЬ · РЕЗУЛЬТАТЫ НЕ В БАЗУ';}
}catch(e){
if(lbMode===m){if(cached){if(n)n.textContent='НЕТ СВЯЗИ · КЭШ';}else localFallback();}
}finally{lbInflight[m]=false;}
}
async function subSingle(v){
if(zen||jelly||v<=0)return;
const name=nick(),kadRec=kad,p=getLocal('single');
if(!p||v>p.score)setLocal('single',{name,score:v,kad:kadRec});
if(!account)return;
const r=await rpc('ttrizz_submit_single',{p_login:account.login,p_token:token,p_score:v,p_kad:kadRec});
if(r.ok&&r.account){account=Object.assign({},account,r.account);cacheAccount();applyAccountUI();}
if(lbMode==='single')fetchLB(true);
}
async function subCoop(v){
if(seatCount>2)return;
const a=(matchNicks[0]||'Игрок 1').trim(),b=(matchNicks[1]||'Игрок 2').trim();
const pair=[a,b].sort((x,y)=>x.localeCompare(y,'ru'));
const p=getLocal('coop');
if(!p||v>p.score)setLocal('coop',{nick1:pair[0],nick2:pair[1],score:v,played_at:new Date().toISOString()});
const r=await rpc('ttrizz_submit_coop',{p_login:account?account.login:'',p_token:token||'',p_nick1:pair[0],p_nick2:pair[1],p_score:v});
if(r.ok&&r.account&&account){account=Object.assign({},account,r.account);cacheAccount();applyAccountUI();}
if(lbMode==='coop')fetchLB(true);
}
async function subBattle(){
if(battleWinner!==0&&battleWinner!==1)return;
const n=(matchNicks[battleWinner]||'Игрок').trim(),p=getLocal('battle');
if(p&&p.nick===n)setLocal('battle',{nick:n,wins:(Number(p.wins)||0)+1});
else if(!p)setLocal('battle',{nick:n,wins:1});
const won=(isGuest()&&battleWinner===mySeat)||(!isGuest()&&battleWinner===0);
const r=await rpc('ttrizz_battle_win',{p_login:(won&&account)?account.login:'',p_token:(won&&token)?token:'',p_nick:n});
if(r.ok&&r.account&&account&&won){account=Object.assign({},account,r.account);cacheAccount();applyAccountUI();}
if(lbMode==='battle')fetchLB(true);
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
if(!zen&&!jelly&&!isGuest()&&!submitted){submitted=true;if(mode==='single')subSingle(score);else if(isCoop())subCoop(score);}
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
if(jelly)jellyDropActive();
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
if(jelly){jellySpawn(i);return;}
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
function doRotate(i){
const p=pieces[i];if(!p)return;
const om=p.matrix,ox=p.x;
p.matrix=rotate(p.matrix);
for(const k of[0,-1,1,-2,2]){p.x=ox+k;if(!collide(p))return;}
p.matrix=om;p.x=ox;
}
function act(i,a){
if(!canPlay(i))return;
if(jelly){jellyAct(i,a);return;}
if(kad){
if(a==='rotate')a='up';
else if(a==='drop')a='rotate';
}
if(a==='up'){
const p=pieces[i];if(!p)return;
if(p.y>0){p.y--;if(collide(p))p.y++;}
return;
}
if(a==='drop'){hardDrop(i);return;}
const p=pieces[i];if(!p)return;
if(a==='left'||a==='right'){const dx=a==='left'?-1:1;p.x+=dx;if(collide(p))p.x-=dx;}
else if(a==='rotate'){doRotate(i);}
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
function checkBoss(){if(zen||jelly||isBattle()||isGuest())return;if(!bossActive&&!bossPaused&&score>=bossTarget)triggerBoss();}
function triggerBoss(){
if(zen||jelly||isGuest()||isBattle())return;
bossActive=true;bossPaused=true;bossHP=BOSS_HP_MAX;nextDropAt=0;
bossUI();bossModal();shake(7,350);sendFx({t:'boss'});sendState(true);fitBoard();
}
function startBoss(){
if(zen||jelly||isGuest()||isBattle())return;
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
const g=(n<=4?[0,100,300,500,800][n]:800+(n-4)*400)*level;
if(isBattle())scores[bi]+=g;
else{score+=g;playerScores[(trig>=0&&trig<seats())?trig:0]+=g;}
lines+=n;shake(2+n*1.5,200);
popText('+'+g,offX(bi)+b[0].length*BLOCK/2,lastRow*BLOCK,n>=4?'#ffe600':accent());
sendFx({t:'clear',rows:fx,s:2+n*1.5,bi});
checkKadaseyaUnlock();
if(!isBattle()&&!zen&&!jelly){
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
if(nl!==level){
level=nl;
if((!zen||zenAccel)&&!kad&&!jelly){bumpStat('level');bumpStat('speed');}
}
dropInterval=recalc();stats();battleHud();
}
function recalc(){
const S=activeSpeed();
if(kad||jelly||(zen&&!zenAccel))return Math.max(S.min,S.start);
const pr=(lines%LINES_PER_LEVEL)/LINES_PER_LEVEL;
const t=Math.max(S.min,S.start-(level-1)*S.step);
return Math.max(S.min,t*(1-pr*0.25));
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
$('level').textContent=(kad||jelly||(zen&&!zenAccel))?'∞':level;
$('speed').textContent=Math.round(activeSpeed().start/gravityInterval()*100)+'%';
const cw=$('charge-wrap');
if(zen||jelly||isBattle()||bossActive)cw.classList.add('hidden');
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
let keysHTML=null;
function jellyHint(){
const el=document.querySelector('.keys');if(!el)return;
if(keysHTML===null)keysHTML=el.innerHTML;
if(jelly)el.innerHTML='A / D — ДВИГАТЬ<br>W / Q — ПОВОРОТ<br>ЗАЖМИ W / Q — КРУТИТСЯ<br>S — ВНИЗ · SPACE — БРОСИТЬ<br>P / ESC — ПАУЗА';
else if(keysHTML!==null)el.innerHTML=keysHTML;
}
function modeUI(){
const multi=isMulti(),online=isOnline(),battle=isBattle();
gc.classList.toggle('multi',multi);
const own=online?mySeat:0;
$('next-title-1').textContent=multi?('ИГРОК '+(own+1)):(kad?'NEXT · ВЫБОР':'NEXT');
const second=seatCount>1?(own+1)%seatCount:-1;
show('next-block-2',multi&&second>=0&&second!==own);
if(second>=0)$('next-title-2').textContent='ИГРОК '+(second+1);
show('mp-exit',online);show('r-exit',online);
show('mobile-controls',!multi);
show('mp-pads',multi);
show('mp-pad-1',multi&&!(online&&isGuest()));
show('mp-pad-2',multi&&seatCount>=2&&!(online&&!isGuest()));
show('admin-panel',isAdmin()&&!isGuest()&&!battle);
const padEl=$('mobile-controls');
if(padEl)padEl.classList.toggle('kad',kad);
const np=$('next-panel');
if(np)np.classList.toggle('pickable',kad);
const g=isGuest();
$('restart').disabled=g;$('pause-btn').disabled=g;
const rr=$('r-restart'),rp=$('r-pause');
if(rr)rr.disabled=g;
if(rp)rp.disabled=g;
show('battle-hud',multi);show('boss-hud',bossActive&&!battle&&!zen&&!jelly);
const zenName='☯ МЕДИТАЦИЯ'+(zenAccel?' · УСКОРЕНИЕ':'');
const names={'single':(jelly?'◉ ЖЕЛЕТРИС':(kad?'✦ КАДАСЕЯ':(zen?zenName:'ОДИНОЧНАЯ ИГРА'))),'coop-local':'КООП · ЛОКАЛЬНО','battle-local':'1 НА 1 · ЛОКАЛЬНО','coop-host':'КООП · ОНЛАЙН · ХОСТ','coop-guest':'КООП · ОНЛАЙН · ГОСТЬ','battle-host':'1 НА 1 · ОНЛАЙН · ХОСТ','battle-guest':'1 НА 1 · ОНЛАЙН · ГОСТЬ'};
$('mode-text').textContent=(names[mode]||'ОДИНОЧНАЯ ИГРА')+((mode==='coop-host'||mode==='coop-guest')?' · '+seatCount+' ИГР.':'');
const mr=$('mode-room');mr.classList.toggle('hidden',!online);mr.textContent=online?roomCode:'';
$('mode-dot').className='dot '+(online?(netLost||!partnerConnected?'bad':'good'):((zen||jelly)?'good':'local'));
jellyHint();stats();battleHud();drawNext();fitBoard();
}
function togglePause(){
if(!gameStarted||gameOver||isGuest()||anyModal()||isOpen('main-menu'))return;
isPaused=!isPaused;pauseBtn();sendState(true);
if(isPaused){nextDropAt=0;if(jelly&&jellyActive){jellyActive.rotDir=0;jellyActive.steerT=0;jellyActive.softT=0;}}
else armDrop();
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
function fieldClip(){
ctx.beginPath();
ctx.rect(2,2,canvas.width-4,canvas.height-4);
ctx.clip();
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
ctx.save();fieldClip();
flashes.forEach(f=>{
const ox=offX(f.bi),w=boards[f.bi][0].length*BLOCK;
ctx.globalAlpha=f.life*0.7;ctx.fillStyle='#fff';ctx.fillRect(ox,f.y*BLOCK,w,BLOCK);
ctx.globalAlpha=f.life;ctx.fillStyle=acc;
ctx.fillRect(ox,f.y*BLOCK,w,3);ctx.fillRect(ox,f.y*BLOCK+BLOCK-3,w,3);
});
ctx.restore();ctx.globalAlpha=1;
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
if(flags.ghost&&!kad&&!jelly){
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
if(jelly)jellyDraw();
ctx.save();fieldClip();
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
ctx.restore();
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
if(kad){
ctx.fillStyle=acc;ctx.font='8px '+F;
ctx.fillText('✦ КАДАСЕЯ · РЕКОРД ОТМЕЧЕН ЗВЕЗДОЙ',W/2,y+8);
y+=16;
}else{
ctx.fillStyle=jelly?'#00e5ff':(zen?'#a8ff00':(account?'#b9a3bd':'#ffb000'));ctx.font='8px '+F;
ctx.fillText(jelly?'ЖЕЛЕТРИС · РЕЗУЛЬТАТ НЕ ПИШЕТСЯ':(zen?'МЕДИТАЦИЯ · РЕЗУЛЬТАТ НЕ ПИШЕТСЯ':(account?'РЕЗУЛЬТАТ В БАЗЕ':'ГОСТЬ · НЕ В БАЗЕ')),W/2,y+8);
}
ctx.fillStyle='#b9a3bd';ctx.font='8px '+F;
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
if(isMulti()){c.save();c.globalAlpha=0.85;c.strokeStyle=ow;c.lineWidth=2;c.strokeRect(1,1,cnv.width-2,cnv.height-2);c.restore;}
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
// ================== JELLY ENGINE ==================
const PAD=2;
const JZ={
sub:1/120,subLow:1/90,iter:6,iterLow:4,
grav:1400,
slop:0.02,relax:0.9,
fric:0.26,fricGround:0.5,
dead:0.02,
steerAcc:2700,steerMax:400,steerImp:230,steerHold:0.6,hDamp:0.90,
softMul:8,softHold:0.6,
slamV:1300,maxDisp:9,
spinStep:Math.PI/18,spinRate:200*Math.PI/180,spinHold:0.085,rotLag:0.72,
aeroMax:0.6
};
const JP={e:0,shapeAir:0,shapeGround:0,devAir:0,devGround:0,dragAir:0,dragGround:0,aero:0,restThresh:0};
function jellyParams(dt){
const el=Math.max(0,Math.min(100,Number(phys.elast)||0))/100;
const bo=Math.max(0,Math.min(100,Number(phys.bounce)||0))/100;
JP.e=bo*0.72;
JP.shapeAir=0.22+(0.020-0.22)*el;
JP.shapeGround=0.36+(0.065-0.36)*el;
JP.devAir=(0.10+(0.60-0.10)*el)*BLOCK;
JP.devGround=(0.05+(0.28-0.05)*el)*BLOCK;
JP.dragAir=0.985+(0.9975-0.985)*el;
JP.dragGround=0.978+(0.9930-0.978)*el;
JP.aero=0.02+0.06*el;
JP.restThresh=60*dt;
}
let jellyBodies=[],jellyActive=null,jellyAcc=0,jellyScanT=0,jellyZid=1;
const ZHC=48,ZGW=26,ZGH=38,ZGO=8;
const jellyGrid=new Array(ZGW*ZGH).fill(null),jellyUsed=[];
const zA=[],zC=[],zS=[];
const FA={x:0,y:0,ax:1,ay:0,bx:0,by:1,hx:15,hy:15,rad:21};
const FB={x:0,y:0,ax:1,ay:0,bx:0,by:1,hx:15,hy:15,rad:21};
const FC={x:0,y:0,ax:1,ay:0,bx:0,by:1,hx:15,hy:15,rad:21};
function jellyGridClear(){for(let i=0;i<jellyUsed.length;i++)jellyGrid[jellyUsed[i]]=null;jellyUsed.length=0;}
function jellyIdx(x,y){
let gx=Math.floor(x/ZHC)+ZGO,gy=Math.floor(y/ZHC)+ZGO;
if(gx<0)gx=0;else if(gx>=ZGW)gx=ZGW-1;
if(gy<0)gy=0;else if(gy>=ZGH)gy=ZGH-1;
return gy*ZGW+gx;
}
function jellyReset(){jellyBodies=[];jellyActive=null;jellyAcc=0;jellyScanT=0;jellyZid=1;jellyGridClear();}
function jellyDropActive(){
if(!jellyActive)return;
const i=jellyBodies.indexOf(jellyActive);
if(i>=0)jellyBodies.splice(i,1);
jellyActive=null;
}
function jellyCX(b,c){const P=b.P;return(P[c.p[0]].x+P[c.p[1]].x+P[c.p[2]].x+P[c.p[3]].x)*0.25;}
function jellyCY(b,c){const P=b.P;return(P[c.p[0]].y+P[c.p[1]].y+P[c.p[2]].y+P[c.p[3]].y)*0.25;}
function jellyFrame(b,c,o){
const P=b.P,a=P[c.p[0]],q=P[c.p[1]],r=P[c.p[2]],d=P[c.p[3]];
o.x=(a.x+q.x+r.x+d.x)*0.25;
o.y=(a.y+q.y+r.y+d.y)*0.25;
const ex=((q.x-a.x)+(r.x-d.x))*0.5,ey=((q.y-a.y)+(r.y-d.y))*0.5;
const fx=((d.x-a.x)+(r.x-q.x))*0.5,fy=((d.y-a.y)+(r.y-q.y))*0.5;
const le=Math.hypot(ex,ey)||1e-6,lf=Math.hypot(fx,fy)||1e-6;
o.ax=ex/le;o.ay=ey/le;o.hx=le*0.5;
o.bx=fx/lf;o.by=fy/lf;o.hy=lf*0.5;
o.rad=Math.hypot(o.hx,o.hy);
}
function jellyWire(b){
const use=new Map(),edges=[],seams=[];
const edge=(a,i,ci)=>{
const key=Math.min(a,i)+'-'+Math.max(a,i);
const u=use.get(key);
if(u){u.n++;return;}
use.set(key,{n:1,a,b:i,cell:ci});
};
b.cells.forEach((c,ci)=>{
const a=c.p[0],p2=c.p[1],c2=c.p[2],d=c.p[3];
edge(a,p2,ci);edge(p2,c2,ci);edge(c2,d,ci);edge(d,a,ci);
});
use.forEach(u=>{
if(u.n===1)edges.push({a:u.a,b:u.b,cell:u.cell});
else seams.push({a:u.a,b:u.b});
});
b.edges=edges;b.seams=seams;
}
function jellyBlank(type,owner,P,q,cells){
let R=1;
for(let i=0;i<q.length;i++){const d=Math.hypot(q[i].x,q[i].y);if(d>R)R=d;}
const b={zid:jellyZid++,type,owner,P,q,cells,edges:[],seams:[],R,
cx:0,cy:0,angle:0,cos:1,sin:0,grounded:false,energy:0,active:false,
steer:0,steerT:0,softT:0,rotDir:0,rotT:0,slam:false,thud:false,preVy:0};
jellyWire(b);jellyMatch(b);return b;
}
function jellyMakeBody(type,matrix,px,py,owner){
const ids=new Map(),P=[],q=[],cells=[];
const pid=(gx,gy)=>{
const k=gx+','+gy;
if(ids.has(k))return ids.get(k);
const x=px+gx*BLOCK+PAD,y=py+gy*BLOCK;
ids.set(k,P.length);P.push({x,y,px:x,py:y});q.push({x:gx*BLOCK,y:gy*BLOCK});
return P.length-1;
};
matrix.forEach((row,y)=>row.forEach((v,x)=>{
if(!v)return;
cells.push({p:[pid(x,y),pid(x+1,y),pid(x+1,y+1),pid(x,y+1)]});
}));
let mx=0,my=0;q.forEach(v=>{mx+=v.x;my+=v.y;});mx/=q.length;my/=q.length;
q.forEach(v=>{v.x-=mx;v.y-=my;});
return jellyBlank(type,owner,P,q,cells);
}
function jellyMatch(b){
const P=b.P,q=b.q,n=P.length;
let cx=0,cy=0;
for(let i=0;i<n;i++){cx+=P[i].x;cy+=P[i].y;}
cx/=n;cy/=n;
let a00=0,a01=0,a10=0,a11=0;
for(let i=0;i<n;i++){
const dx=P[i].x-cx,dy=P[i].y-cy;
a00+=dx*q[i].x;a01+=dx*q[i].y;a10+=dy*q[i].x;a11+=dy*q[i].y;
}
const ang=Math.atan2(a10-a01,a00+a11);
b.cx=cx;b.cy=cy;b.angle=ang;b.cos=Math.cos(ang);b.sin=Math.sin(ang);
}
function jellyShape(b){
jellyMatch(b);
const al=b.grounded?JP.shapeGround:JP.shapeAir;
const P=b.P,q=b.q,cs=b.cos,sn=b.sin;
for(let i=0;i<P.length;i++){
const gx=b.cx+q[i].x*cs-q[i].y*sn,gy=b.cy+q[i].x*sn+q[i].y*cs;
P[i].x+=(gx-P[i].x)*al;P[i].y+=(gy-P[i].y)*al;
}
}
function jellyClampDev(b){
const P=b.P,q=b.q,cs=b.cos,sn=b.sin;
const lim=b.grounded?JP.devGround:JP.devAir;
for(let i=0;i<P.length;i++){
const gx=b.cx+q[i].x*cs-q[i].y*sn,gy=b.cy+q[i].x*sn+q[i].y*cs;
const dx=P[i].x-gx,dy=P[i].y-gy,d=Math.hypot(dx,dy);
if(d>lim){const k=lim/d;P[i].x=gx+dx*k;P[i].y=gy+dy*k;}
}
}
function jellyRebuild(){
jellyGridClear();
for(let bi=0;bi<jellyBodies.length;bi++){
const b=jellyBodies[bi];
for(let i=0;i<b.cells.length;i++){
const c=b.cells[i];
const k=jellyIdx(jellyCX(b,c),jellyCY(b,c));
let a=jellyGrid[k];
if(!a){a=[];jellyGrid[k]=a;jellyUsed.push(k);}
a.push({b,c});
}
}
}
function jellyNear(x,y,out){
out.length=0;
let gx=Math.floor(x/ZHC)+ZGO,gy=Math.floor(y/ZHC)+ZGO;
if(gx<0)gx=0;else if(gx>=ZGW)gx=ZGW-1;
if(gy<0)gy=0;else if(gy>=ZGH)gy=ZGH-1;
for(let i=-1;i<=1;i++){
const xx=gx+i;if(xx<0||xx>=ZGW)continue;
for(let j=-1;j<=1;j++){
const yy=gy+j;if(yy<0||yy>=ZGH)continue;
const a=jellyGrid[yy*ZGW+xx];
if(a)for(let k=0;k<a.length;k++)out.push(a[k]);
}
}
return out;
}
function jellyCovered(x,y,inf,skip){
const near=jellyNear(x,y,zC);
for(let i=0;i<near.length;i++){
const s=near[i];
if(s.b.active||s.b===skip)continue;
jellyFrame(s.b,s.c,FC);
const dx=x-FC.x,dy=y-FC.y;
const lx=dx*FC.ax+dy*FC.ay,ly=dx*FC.bx+dy*FC.by;
if(Math.abs(lx)<FC.hx+inf&&Math.abs(ly)<FC.hy+inf)return true;
}
return false;
}
function jellyPointHit(x,y,skip,shrink){
const near=jellyNear(x,y,zC);
for(let i=0;i<near.length;i++){
const s=near[i];
if(s.b===skip)continue;
jellyFrame(s.b,s.c,FC);
const dx=x-FC.x,dy=y-FC.y;
const lx=dx*FC.ax+dy*FC.ay,ly=dx*FC.bx+dy*FC.by;
const hx=FC.hx*shrink,hy=FC.hy*shrink;
if(Math.abs(lx)<hx&&Math.abs(ly)<hy)return Math.min(hx-Math.abs(lx),hy-Math.abs(ly));
}
return 0;
}
function jellyPair(bA,cA,bB,cB,relax){
const dx=FB.x-FA.x,dy=FB.y-FA.y;
const rr=FA.rad+FB.rad;
if(dx*dx+dy*dy>rr*rr)return;
let best=1e9,nx=0,ny=0;
for(let a=0;a<4;a++){
let ax,ay;
if(a===0){ax=FA.ax;ay=FA.ay;}
else if(a===1){ax=FA.bx;ay=FA.by;}
else if(a===2){ax=FB.ax;ay=FB.ay;}
else{ax=FB.bx;ay=FB.by;}
const rA=FA.hx*Math.abs(ax*FA.ax+ay*FA.ay)+FA.hy*Math.abs(ax*FA.bx+ay*FA.by);
const rB=FB.hx*Math.abs(ax*FB.ax+ay*FB.ay)+FB.hy*Math.abs(ax*FB.bx+ay*FB.by);
const d=dx*ax+dy*ay;
const ov=rA+rB-Math.abs(d);
if(ov<=JZ.slop)return;
if(ov<best){best=ov;const s=d<0?-1:1;nx=ax*s;ny=ay*s;}
}
if(best>=1e9)return;
const A=bA.P,B=bB.P,ca=cA.p,cb=cB.p;
let avx=0,avy=0,bvx=0,bvy=0;
for(let k=0;k<4;k++){
avx+=A[ca[k]].x-A[ca[k]].px;avy+=A[ca[k]].y-A[ca[k]].py;
bvx+=B[cb[k]].x-B[cb[k]].px;bvy+=B[cb[k]].y-B[cb[k]].py;
}
avx*=0.25;avy*=0.25;bvx*=0.25;bvy*=0.25;
const rvn=(avx-bvx)*nx+(avy-bvy)*ny;
if(rvn>0){
const rest=rvn>JP.restThresh?JP.e:0;
const j=rvn*(1+rest)*0.5;
for(let k=0;k<4;k++){
A[ca[k]].px+=nx*j;A[ca[k]].py+=ny*j;
B[cb[k]].px-=nx*j;B[cb[k]].py-=ny*j;
}
avx-=nx*j;avy-=ny*j;bvx+=nx*j;bvy+=ny*j;
}
const tx=-ny,ty=nx;
const rvt=(avx-bvx)*tx+(avy-bvy)*ty;
const fr=(bA.grounded||bB.grounded)?JZ.fricGround:JZ.fric;
const f=rvt*fr*0.5;
for(let k=0;k<4;k++){
A[ca[k]].px+=tx*f;A[ca[k]].py+=ty*f;
B[cb[k]].px-=tx*f;B[cb[k]].py-=ty*f;
}
if(ny>0.45)bA.grounded=true;
else if(ny<-0.45)bB.grounded=true;
const c=(best-JZ.slop)*relax*0.5;
const cx=nx*c,cy=ny*c;
for(let k=0;k<4;k++){
const p=A[ca[k]];p.x-=cx;p.y-=cy;p.px-=cx;p.py-=cy;
const q=B[cb[k]];q.x+=cx;q.y+=cy;q.px+=cx;q.py+=cy;
}
}
function jellySolve(relax){
for(let bi=0;bi<jellyBodies.length;bi++){
const b=jellyBodies[bi];
for(let ci=0;ci<b.cells.length;ci++){
const c=b.cells[ci];
jellyFrame(b,c,FA);
const near=jellyNear(FA.x,FA.y,zA);
for(let k=0;k<near.length;k++){
const s=near[k];
if(s.b===b||s.b.zid<=b.zid)continue;
jellyFrame(s.b,s.c,FB);
jellyPair(b,c,s.b,s.c,relax);
}
}
}
}
function jellyBounds(b){
const W=boards[0][0].length*BLOCK,H=ROWS*BLOCK,P=b.P;
const fl=H-PAD,wl=PAD,wr=W-PAD;
const fr=b.grounded?JZ.fricGround:JZ.fric;
for(let i=0;i<P.length;i++){
const p=P[i];
if(p.y>fl){
const pen=p.y-fl;
p.y-=pen;p.py-=pen;
const v=p.y-p.py;
if(v>0)p.py=p.y+v*(v>JP.restThresh?JP.e:0);
const vx=p.x-p.px;
p.px=p.x-vx*(1-fr);
b.grounded=true;
}
if(p.x<wl){
const pen=wl-p.x;
p.x+=pen;p.px+=pen;
const v=p.x-p.px;
if(v<0)p.px=p.x+v*((-v)>JP.restThresh?JP.e:0);
}else if(p.x>wr){
const pen=p.x-wr;
p.x-=pen;p.px-=pen;
const v=p.x-p.px;
if(v>0)p.px=p.x+v*(v>JP.restThresh?JP.e:0);
}
}
}
function jellyBoundsAll(){for(let i=0;i<jellyBodies.length;i++)jellyBounds(jellyBodies[i]);}
function jellyIntegrate(b,dt){
const P=b.P,n=P.length;
const damp=b.grounded?JP.dragGround:JP.dragAir;
const isA=b.active;
const term=(1000/gravityInterval())*BLOCK*(b.softT>0?JZ.softMul:1);
const maxDy=isA?Math.min(JZ.maxDisp,(b.slam?JZ.slamV:term)*dt):JZ.maxDisp;
const maxDx=isA?JZ.steerMax*dt:JZ.maxDisp;
const steering=isA&&b.steerT>0;
const ax=steering?b.steer*JZ.steerAcc:0;
let vx=0,vy=0;
for(let i=0;i<n;i++){vx+=P[i].x-P[i].px;vy+=P[i].y-P[i].py;}
vx/=n;vy/=n;
const sp=Math.hypot(vx,vy)/dt;
let ux=0,uy=0,mag=0;
if(sp>25){
const inv=1/(sp*dt);
ux=vx*inv;uy=vy*inv;
mag=Math.min(JZ.aeroMax,sp*JP.aero*dt);
}
let sy=0;
for(let i=0;i<n;i++){
const p=P[i];
let dx=(p.x-p.px)*damp,dy=(p.y-p.py)*damp;
dy+=JZ.grav*dt*dt;
if(steering){
const t=((p.x-b.cx)*b.steer)/b.R;
dx+=ax*dt*dt*(1+0.55*Math.max(-1,Math.min(1,t)));
}else if(isA)dx*=JZ.hDamp;
if(mag>0){
const face=((p.x-b.cx)*ux+(p.y-b.cy)*uy)/b.R;
if(face>0){const f=mag*(face>1?1:face);dx-=ux*f;dy-=uy*f;}
}
if(dy>maxDy)dy=maxDy;else if(dy<-maxDy)dy=-maxDy;
if(dx>maxDx)dx=maxDx;else if(dx<-maxDx)dx=-maxDx;
p.px=p.x;p.py=p.y;p.x+=dx;p.y+=dy;sy+=dy;
}
b.preVy=sy/n/dt;
}
function jellyDeadzone(b){
if(!b.grounded)return;
const P=b.P,d=JZ.dead;
for(let i=0;i<P.length;i++){
const p=P[i];
if(Math.abs(p.x-p.px)<d)p.px=p.x;
if(Math.abs(p.y-p.py)<d)p.py=p.y;
}
}
function jellyRotateBy(b,da){
if(!da)return;
jellyMatch(b);
const P=b.P,cx=b.cx,cy=b.cy;
const cs=Math.cos(da),sn=Math.sin(da);
const lag=da*JZ.rotLag,cl=Math.cos(lag),sl=Math.sin(lag);
const save=new Array(P.length*4);
for(let i=0;i<P.length;i++){
const p=P[i];
save[i*4]=p.x;save[i*4+1]=p.y;save[i*4+2]=p.px;save[i*4+3]=p.py;
const x=p.x-cx,y=p.y-cy;
p.x=cx+x*cs-y*sn;p.y=cy+x*sn+y*cs;
const u=p.px-cx,v=p.py-cy;
p.px=cx+u*cl-v*sl;p.py=cy+u*sl+v*cl;
}
const W=boards[0][0].length*BLOCK,H=ROWS*BLOCK;
let bad=false;
for(let i=0;i<P.length;i++){
const p=P[i];
if(p.x<PAD||p.x>W-PAD||p.y>H-PAD){bad=true;break;}
if(jellyPointHit(p.x,p.y,b,0.9)>3.5){bad=true;break;}
}
if(bad){
for(let i=0;i<P.length;i++){
const p=P[i];
p.x=save[i*4];p.y=save[i*4+1];p.px=save[i*4+2];p.py=save[i*4+3];
}
}
}
function jellySparks(b,maxY,col){
if(!flags.particles)return;
const P=b.P;
for(let i=0;i<(lowFX?3:9);i++){
const p=P[Math.floor(Math.random()*P.length)];
if(p.y<maxY-BLOCK)continue;
particles.push({x:p.x+(Math.random()-0.5)*BLOCK,y:maxY,vx:(Math.random()-0.5)*6,vy:-Math.random()*3-1,size:BLOCK*0.26,color:col||'#ffffff',life:0.85});
}
if(particles.length>pMax())particles.splice(0,particles.length-pMax());
}
function jellyComponents(b,cells){
const n=cells.length,par=cells.map((_,i)=>i);
const find=i=>{while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
let sh=0;
for(let a=0;a<4;a++)for(let c=0;c<4;c++)if(cells[i].p[a]===cells[j].p[c])sh++;
if(sh>=2){const x=find(i),y=find(j);if(x!==y)par[x]=y;}
}
const groups=new Map();
for(let i=0;i<n;i++){
const r=find(i);
if(!groups.has(r))groups.set(r,[]);
groups.get(r).push(cells[i]);
}
const out=[];
groups.forEach(gc=>{
const set=new Set();
gc.forEach(c=>c.p.forEach(i=>set.add(i)));
const idx=[...set],map=new Map();
idx.forEach((old,k)=>map.set(old,k));
const P=idx.map(i=>b.P[i]);
let mx=0,my=0;
idx.forEach(i=>{mx+=b.q[i].x;my+=b.q[i].y;});
mx/=idx.length;my/=idx.length;
const q=idx.map(i=>({x:b.q[i].x-mx,y:b.q[i].y-my}));
const cs=gc.map(c=>({p:c.p.map(i=>map.get(i))}));
out.push(jellyBlank(b.type,b.owner,P,q,cs));
});
return out;
}
function jellyClearRows(rows){
const bands=rows.map(r=>[r*BLOCK,(r+1)*BLOCK]);
const gone=[];
for(let i=jellyBodies.length-1;i>=0;i--){
const b=jellyBodies[i];
if(b.active)continue;
const keep=[];
for(let ci=0;ci<b.cells.length;ci++){
const c=b.cells[ci],cy=jellyCY(b,c);
let cut=false;
for(let k=0;k<bands.length;k++)if(cy>=bands[k][0]&&cy<bands[k][1]){cut=true;break;}
if(cut)gone.push({x:jellyCX(b,c),y:cy,col:cellColor(b.type)});
else keep.push(c);
}
if(keep.length===b.cells.length)continue;
jellyBodies.splice(i,1);
if(keep.length)jellyComponents(b,keep).forEach(nb=>jellyBodies.push(nb));
}
if(!gone.length)return;
const n=rows.length;
if(flags.particles){
gone.forEach(g=>{
for(let i=0;i<(lowFX?2:5);i++)particles.push({x:g.x+(Math.random()-0.5)*BLOCK,y:g.y+(Math.random()-0.5)*BLOCK,vx:(Math.random()-0.5)*8,vy:-Math.random()*5-1.5,size:BLOCK*(0.3+Math.random()*0.25),color:g.col,life:1});
});
if(particles.length>pMax())particles.splice(0,particles.length-pMax());
}
if(flags.flash)rows.forEach(r=>flashes.push({y:r,bi:0,life:1}));
const g=(n<=4?[0,100,300,500,800][n]:800+(n-4)*400)*level;
score+=g;playerScores[0]+=g;lines+=n;
shake(2+n*1.5,220);
popText('+'+g,canvas.width/2,rows[0]*BLOCK,n>=4?'#ffe600':accent());
const nl=Math.floor(lines/LINES_PER_LEVEL)+1;
if(nl!==level)level=nl;
bumpStat('lines');stats();
jellyRebuild();
}
function jellyScan(){
if(gameOver||jellyBodies.length<2)return;
const cols=boards[0][0].length;
jellyRebuild();
const rows=[];
for(let y=0;y<ROWS;y++){
const cy=y*BLOCK+BLOCK/2;
let full=true;
for(let i=0;i<cols&&full;i++){
for(let s=0;s<3;s++){
if(!jellyCovered(i*BLOCK+BLOCK*(0.2+s*0.3),cy,1.5)){full=false;break;}
}
}
if(full)rows.push(y);
}
if(rows.length)jellyClearRows(rows);
}
function jellyLand(b){
if(jellyActive!==b)return;
b.active=false;jellyActive=null;
b.steerT=0;b.rotDir=0;b.rotT=0;b.softT=0;
let maxY=-1e9;
for(let i=0;i<b.P.length;i++)if(b.P[i].y>maxY)maxY=b.P[i].y;
if(b.slam&&!b.thud&&b.preVy>320){
b.thud=true;shake(4,170);jellySparks(b,maxY);
}else shake(1.4,100);
b.slam=false;
if(flags.particles){
const col=cellColor(b.type);
for(let ci=0;ci<b.cells.length;ci++){
const c=b.cells[ci],cx=jellyCX(b,c),cy=jellyCY(b,c);
for(let i=0;i<(lowFX?1:2);i++)particles.push({x:cx+(Math.random()-0.5)*BLOCK,y:cy+BLOCK*0.3,vx:(Math.random()-0.5)*3,vy:-Math.random()*2-0.5,size:BLOCK*0.26,color:col,life:0.7});
}
if(particles.length>pMax())particles.splice(0,particles.length-pMax());
}
let top=false;
for(let ci=0;ci<b.cells.length;ci++)if(jellyCY(b,b.cells[ci])<BLOCK*0.5)top=true;
if(top){jellyRebuild();endGame();return;}
jellyScanT=0;
jellySpawn(0);
}
function jellySpawnBlocked(b){
const P=b.P;
for(let i=0;i<P.length;i++)if(jellyCovered(P[i].x,P[i].y,-3,b))return true;
for(let ci=0;ci<b.cells.length;ci++)if(jellyCovered(jellyCX(b,b.cells[ci]),jellyCY(b,b.cells[ci]),-3,b))return true;
return false;
}
function jellySpawn(i){
if(!canPlay(i)){jellyDropActive();next[i]=null;return;}
const p=next[i]||newPiece(i);
const x=spawnX(i,p.matrix[0].length);
next[i]=newPiece(i);
const b=jellyMakeBody(p.type,p.matrix,x*BLOCK,0,i);
b.active=true;
jellyBodies.push(b);
jellyRebuild();
if(jellySpawnBlocked(b)){jellyBodies.pop();jellyActive=null;pieces[i]=null;kill(i);return;}
jellyActive=b;pieces[i]=null;
drawNext();
}
function jellyAct(i,a){
const b=jellyActive;if(!b||b.owner!==i)return;
if(a==='left'||a==='right'){
const s=a==='left'?-1:1;
if(b.steer!==s||b.steerT<=0){
const dv=s*JZ.steerImp*JZ.sub;
for(let k=0;k<b.P.length;k++)b.P[k].px-=dv;
}
b.steer=s;b.steerT=JZ.steerHold;
}else if(a==='down'){b.softT=JZ.softHold;}
else if(a==='rotate'||a==='rotccw'){
const dir=a==='rotccw'?-1:1;
if(b.rotDir!==dir){jellyRotateBy(b,dir*JZ.spinStep);b.rotT=0;}
b.rotDir=dir;
}else if(a==='drop'){
if(b.slam)return;
b.slam=true;b.thud=false;
for(let k=0;k<b.P.length;k++)b.P[k].py=b.P[k].y-JZ.slamV*JZ.sub;
}
}
function jellyRelease(i,a){
const b=jellyActive;if(!b||i<0)return;
if(a==='left'&&b.steer===-1)b.steerT=0;
else if(a==='right'&&b.steer===1)b.steerT=0;
else if(a==='down')b.softT=0;
else if(a==='rotate'&&b.rotDir===1){b.rotDir=0;b.rotT=0;}
else if(a==='rotccw'&&b.rotDir===-1){b.rotDir=0;b.rotT=0;}
}
function jellySub(dt){
jellyParams(dt);
const A=jellyActive;
if(A){
if(A.rotDir){
A.rotT+=dt;
if(A.rotT>JZ.spinHold)jellyRotateBy(A,A.rotDir*JZ.spinRate*dt);
}
A.steerT-=dt;A.softT-=dt;
}
for(let i=0;i<jellyBodies.length;i++){
const b=jellyBodies[i];
jellyIntegrate(b,dt);
b.grounded=false;
jellyShape(b);
jellyClampDev(b);
}
jellyRebuild();
const iter=lowFX?JZ.iterLow:JZ.iter;
for(let it=0;it<iter;it++){
jellySolve(it===iter-1?1:JZ.relax);
jellyBoundsAll();
}
jellyBoundsAll();
for(let i=0;i<jellyBodies.length;i++){
const b=jellyBodies[i];
jellyDeadzone(b);
jellyMatch(b);
let e=0;
for(let k=0;k<b.P.length;k++)e+=Math.abs(b.P[k].x-b.P[k].px)+Math.abs(b.P[k].y-b.P[k].py);
b.energy=e/b.P.length;
}
if(jellyActive&&jellyActive.grounded)jellyLand(jellyActive);
}
function jellyUpdate(dt){
const step=lowFX?JZ.subLow:JZ.sub;
jellyAcc=Math.min(jellyAcc+dt/1000,0.05);
let guard=0;
while(jellyAcc>=step&&guard++<8){jellyAcc-=step;jellySub(step);}
jellyScanT-=dt/1000;
if(jellyScanT<=0){jellyScanT=0.1;jellyScan();}
const b=jellyActive;
if(b&&b.slam&&!b.thud&&flags.trail){
for(let i=0;i<2;i++){
const p=b.P[Math.floor(Math.random()*b.P.length)];
trails.push({x:p.x,y:p.y,vx:(Math.random()-0.5)*1.5,vy:-Math.random()*2,size:Math.random()*5+2,color:cellColor(b.type),life:0.8});
}
if(trails.length>tMax())trails.splice(0,trails.length-tMax());
}
}
function jellyGhostDist(b){
zS.length=0;
const P=b.P,H=ROWS*BLOCK-PAD;
for(let i=0;i<P.length;i++){zS.push(P[i].x);zS.push(P[i].y);}
const blocked=d=>{
for(let i=0;i<zS.length;i+=2){
const y=zS[i+1]+d;
if(y>H)return true;
if(jellyCovered(zS[i],y,-1,b))return true;
}
return false;
};
let d=0;
while(d<H&&!blocked(d+8))d+=8;
while(d<H&&!blocked(d+1))d++;
return d;
}
function jellyPath(b,ox,oy){
const P=b.P;
ctx.beginPath();
for(let i=0;i<b.cells.length;i++){
const c=b.cells[i];
const a=P[c.p[0]],q=P[c.p[1]],r=P[c.p[2]],e=P[c.p[3]];
ctx.moveTo(a.x+ox,a.y+oy);ctx.lineTo(q.x+ox,q.y+oy);
ctx.lineTo(r.x+ox,r.y+oy);ctx.lineTo(e.x+ox,e.y+oy);ctx.closePath();
}
}
function jellyDrawBody(b,act){
const P=b.P,col=cellColor(b.type);
ctx.save();
ctx.globalAlpha=0.28;ctx.fillStyle='#000';
jellyPath(b,1.5,2.5);ctx.fill();
ctx.globalAlpha=1;ctx.fillStyle=col;
jellyPath(b,0,0);ctx.fill();
if(b.seams.length){
ctx.strokeStyle='rgba(0,0,0,.16)';ctx.lineWidth=1;ctx.beginPath();
for(let i=0;i<b.seams.length;i++){
const e=b.seams[i],a=P[e.a],q=P[e.b];
ctx.moveTo(a.x,a.y);ctx.lineTo(q.x,q.y);
}
ctx.stroke();
}
ctx.strokeStyle=act?col:'#000';ctx.lineWidth=act?2.5:2;ctx.lineJoin='round';
jellyPath(b,0,0);ctx.stroke();
if(!act){ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=1;jellyPath(b,0,0);ctx.stroke();}
let light=null,dark=null;
for(let i=0;i<b.edges.length;i++){
const e=b.edges[i],a=P[e.a],q=P[e.b],c=b.cells[e.cell];
const cx=jellyCX(b,c),cy=jellyCY(b,c);
let nx=-(q.y-a.y),ny=q.x-a.x;
const mx=(a.x+q.x)/2,my=(a.y+q.y)/2;
if(nx*(mx-cx)+ny*(my-cy)<0){nx=-nx;ny=-ny;}
const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;
const ox=-nx*2,oy=-ny*2;
if(ny<-0.25){
if(!light)light=[];
light.push(a.x+ox,a.y+oy,q.x+ox,q.y+oy);
}else if(ny>0.25){
if(!dark)dark=[];
dark.push(a.x+ox,a.y+oy,q.x+ox,q.y+oy);
}
}
if(light){
ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2.5;ctx.beginPath();
for(let i=0;i<light.length;i+=4){ctx.moveTo(light[i],light[i+1]);ctx.lineTo(light[i+2],light[i+3]);}
ctx.stroke();
}
if(dark){
ctx.strokeStyle='rgba(0,0,0,.34)';ctx.lineWidth=2.5;ctx.beginPath();
for(let i=0;i<dark.length;i+=4){ctx.moveTo(dark[i],dark[i+1]);ctx.lineTo(dark[i+2],dark[i+3]);}
ctx.stroke();
}
if(b.energy>0.16){
ctx.strokeStyle='rgba(255,255,255,'+Math.min(0.4,(b.energy-0.16)*0.5).toFixed(3)+')';
ctx.lineWidth=3;jellyPath(b,0,0);ctx.stroke();
}
ctx.restore();
}
function jellyDraw(){
ctx.save();
fieldClip();
const b=jellyActive;
if(b&&flags.ghost&&!gameOver){
const d=jellyGhostDist(b);
if(d>3){
ctx.save();
ctx.globalAlpha=0.3;ctx.strokeStyle=cellColor(b.type);ctx.lineWidth=2;
jellyPath(b,0,d);ctx.stroke();
ctx.globalAlpha=0.08;ctx.fillStyle=cellColor(b.type);
jellyPath(b,0,d);ctx.fill();
ctx.restore();
}
}
for(let i=0;i<jellyBodies.length;i++){const t=jellyBodies[i];if(!t.active)jellyDrawBody(t,false);}
if(b)jellyDrawBody(b,true);
ctx.restore();
}
// ================= /JELLY ENGINE =================
function reset(){
score=0;scores=[0,0];playerScores=arr(0);alive=arr(true);lines=0;level=1;
dropInterval=recalc();battleTime=BATTLE_TIME;
gameOver=false;submitted=false;battleEnded=false;battleWinner=-1;
particles=[];trails=[];flashes=[];pops=[];
jellyReset();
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
if(jelly){if(!anyModal())jellyUpdate(dt);}
else updateDrops(dt);
}
}
if(!lowFX&&!trip)hue=(hue+2)%360;
drawAcc+=dt;
if(!lowFX||drawAcc>=33){draw();drawAcc=0;}
}
function startMode(m){
mode=m;
zen=(m==='single')&&soloMode==='zen';
kad=(m==='single')&&soloMode==='kadaseya';
jelly=(m==='single')&&soloMode==='jelly';
seatCount=(m==='single')?1:(m==='coop-host'?lobbyPlayers:2);
if(m!=='coop-host'&&m!=='coop-guest')mySeat=0;
matchNicks=Array.from({length:seatCount},(_,i)=>matchNicks[i]||('Игрок '+(i+1)));
show('main-menu',false);show('auth-screen',false);show('game-container',true);
show('solo-modal',false);show('picker-modal',false);show('mp-modal',false);show('settings-modal',false);show('leaders-modal',false);show('restart-modal',false);show('profile-modal',false);
settingsFromGame=false;gameStarted=true;netLost=false;pendingRestart=null;
layout();setLb(isBattle()?'battle':(isCoop()?'coop':'single'));reset();speedUI();
requestAnimationFrame(()=>{fitBoard();draw();});
if(account&&!zen&&!jelly){rpc('ttrizz_touch',{p_login:account.login,p_token:token},{tries:1}).then(r=>{if(r.ok&&r.account){account=Object.assign({},account,r.account);cacheAccount();applyAccountUI();}});}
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
mode='single';zen=false;kad=false;jelly=false;seatCount=1;mySeat=0;cfgKnown=false;pendingRestart=null;
layout();
pieces=[null];drops=[null];next=[null];alive=[true];playerScores=[0];
particles=[];trails=[];flashes=[];pops=[];
jellyReset();
gameOver=false;isPaused=false;bossActive=false;bossPaused=false;
shakeTime=0;gc.style.transform='';
show('game-container',false);show('restart-modal',false);show('solo-modal',false);show('picker-modal',false);
bossModal();pauseBtn();modeUI();setLb('single');speedUI();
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
zen=false;kad=false;jelly=false;
seatCount=p.seats||2;lobbyPlayers=seatCount;cfgKnown=true;
lastStateSeq=-1;stateSeq=0;
matchNicks=Array.from({length:seatCount},(_,i)=>'Игрок '+(i+1));
mySeatCalc();
if(p.mn)matchNicks=p.mn;
layout();
show('main-menu',false);show('auth-screen',false);show('game-container',true);show('mp-modal',false);show('restart-modal',false);
gameStarted=true;netLost=false;submitted=false;pendingRestart=null;
particles=[];trails=[];flashes=[];pops=[];
jellyReset();
alive=arr(true);playerScores=arr(0);guestSeq=0;
applyState(p);syncNicks();setLb(isBattle()?'battle':'coop');lpUI();modeUI();speedUI();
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
else if(e.code==='ArrowLeft'||e.code==='KeyA'){
e.preventDefault();
const list=soloModes(),i=list.indexOf(soloMode);
setSoloMode(list[(i-1+list.length)%list.length]);
}
else if(e.code==='ArrowRight'||e.code==='KeyD'){
e.preventDefault();
const list=soloModes(),i=list.indexOf(soloMode);
setSoloMode(list[(i+1)%list.length]);
}
return;
}
if(isOpen('picker-modal')){
if(e.code==='Escape'){e.preventDefault();closePicker();}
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
if(jelly&&mode==='single'&&e.code==='KeyQ'){ac='rotccw';t=0;}
if(!ac)return;
e.preventDefault();
if(e.repeat){
if(ac==='drop'&&!kad)return;
if(jelly&&(ac==='rotate'||ac==='rotccw'))return;
}
input(t,ac);
});
document.addEventListener('keyup',e=>{
if(!jelly||!gameStarted||isGuest()||mode!=='single')return;
let ac=P1_MAP[e.code]||P2_MAP[e.code]||null;
if(e.code==='KeyQ')ac='rotccw';
if(ac==='left'||ac==='right'||ac==='down'||ac==='rotate'||ac==='rotccw')jellyRelease(0,ac);
});
window.addEventListener('blur',()=>{
if(!jelly||!jellyActive)return;
jellyActive.steerT=0;jellyActive.softT=0;jellyActive.rotDir=0;jellyActive.rotT=0;
});
function pad(id,getP,ac,rep){
const el=$(id);if(!el)return;
let d=null,r=null;
const fire=fromRepeat=>{
const p=getP();if(p<0)return;
if(fromRepeat&&ac==='rotate'&&!jelly)return;
input(p,ac);
};
const stop=()=>{
clearTimeout(d);clearInterval(r);d=null;r=null;
if(jelly&&(rep||ac==='rotate'))jellyRelease(getP(),ac);
};
el.addEventListener('pointerdown',e=>{
e.preventDefault();el.blur();
try{el.setPointerCapture(e.pointerId);}catch(x){}
fire(false);
if(rep)d=setTimeout(()=>{r=setInterval(()=>fire(true),80);},200);
});
['pointerup','pointercancel'].forEach(ev=>el.addEventListener(ev,stop));
el.addEventListener('lostpointercapture',stop);
el.addEventListener('contextmenu',e=>e.preventDefault());
}
const t0=()=>0,t1=()=>(isOnline()&&isGuest())?-1:0,t2=()=>(isOnline()&&!isGuest())?-1:1;
pad('mob-left',t0,'left',true);pad('mob-right',t0,'right',true);pad('mob-down',t0,'down',true);pad('mob-rotate',t0,'rotate',false);pad('mob-drop',t0,'drop',false);
pad('m1-left',t1,'left',true);pad('m1-right',t1,'right',true);pad('m1-down',t1,'down',true);pad('m1-rotate',t1,'rotate',false);pad('m1-drop',t1,'drop',false);
pad('m2-left',t2,'left',true);pad('m2-right',t2,'right',true);pad('m2-down',t2,'down',true);pad('m2-rotate',t2,'rotate',false);pad('m2-drop',t2,'drop',false);
const BOSS_SPRITE=[
"#..........#",
"##........##",
".##......##.",
".##########.",
"############",
"##oo####oo##",
"##oo####oo##",
"############",
".###oooo###.",
".##########.",
"..#.#..#.#.."
];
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
backendReady=loadCachedBackend();
ensureKadCard();ensureJellyCard();ensurePicker();ensurePadIcons();
buildSpeedSection();buildPhysicsSettings();wirePhysicsSettings();
applyUI();applyFlags();applyTrip();applyPadScale();applyBoardScale();
buildPresets();buildUIColors();buildColors();buildAdminReset();buildAdminBan();bossSprite();
syncSpeedControls();syncShakeControls();syncOpControls();syncPhysControls();speedUI();
$('use-bg-in-board').checked=useBg;
bgStatus();lpUI();layout();pauseBtn();modeUI();lobbyUI();bossModal();soloUI();
setLb('single');
if(!db)mpStatus('ОНЛАЙН НЕДОСТУПЕН. ЛОКАЛЬНЫЙ МУЛЬТИПЛЕЕР РАБОТАЕТ.','bad');
const s=loadSession(),ca=loadCachedAccount();
if(s&&ca&&ca.login===s.login){account=ca;token=s.token;applyAccountUI();show('auth-screen',false);show('main-menu',true);}
else{setAuthMode('login');}
fitStage('menu-stage');fitStage('auth-stage');
const hm=location.hash.match(/room=([A-Za-z0-9]{4})/);
if(hm&&!isOpen('auth-screen')){openMp();$('mp-tab-online').click();$('mp-code-input').value=hm[1].toUpperCase();mpStatus('КОД ПОДСТАВЛЕН — НАЖМИ «ВОЙТИ»','warn');}
bootstrap().then(()=>{fitStage('menu-stage');fitStage('auth-stage');});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{fitStage('menu-stage');fitStage('auth-stage');fitBoard();drawNext();});
lastTime=performance.now();
rafId=requestAnimationFrame(loop);
})();