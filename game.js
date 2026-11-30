'use strict';
/* ================= TTRIZZ ================= */
const SUPABASE_URL='https://mzqgdpygxxddsfyjiaxk.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_7B-N_d0iNJJzT_0VfZxN_w_lBuo5zLD';
let db=null;
try{if(window.supabase&&window.supabase.createClient)db=window.supabase.createClient(SUPABASE_URL.trim(),SUPABASE_ANON_KEY.trim());}catch(e){db=null;}

const $=id=>document.getElementById(id);
const on=(id,ev,fn)=>{const n=$(id);if(n)n.addEventListener(ev,fn);};
const show=(id,visible)=>{const n=$(id);if(n)n.classList.toggle('hidden',!visible);};
const isOpen=id=>{const n=$(id);return n&&!n.classList.contains('hidden');};

const ROWS=20,BLOCK=30,SINGLE_COLS=10,COOP_COLS=20,BATTLE_COLS=10,BATTLE_GAP=20;
const MAX_LOBBY=10,SIDE_COLS_PER_PLAYER=3;
const LINES_PER_LEVEL=8,DROP_SPEED=0.05,BATTLE_TIME=120000;
const DEFAULT_SPEED={start:800,step:55,min:90};
const FIRST_BOSS_SCORE=10000,BOSS_SCORE_AFTER_WIN=25000,BOSS_MAX_HP=400;
const CELL_CHARS={I:'I',O:'O',T:'T',S:'S',Z:'Z',J:'J',L:'L',BOSS:'B',RGB:'R'};
const CHAR_CELLS={I:'I',O:'O',T:'T',S:'S',Z:'Z',J:'J',L:'L',B:'BOSS',R:'RGB'};
const P1_MAP={KeyA:'left',KeyD:'right',KeyW:'rotate',KeyS:'down',Space:'drop'};
const P2_MAP={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'rotate',ArrowDown:'down',Enter:'drop',NumpadEnter:'drop'};
const SINGLE_EXTRA_DROP={Numpad0:'drop',Insert:'drop'};
const SHAPES={I:[[1,1,1,1]],O:[[1,1],[1,1]],T:[[0,1,0],[1,1,1]],S:[[0,1,1],[1,1,0]],Z:[[1,1,0],[0,1,1]],J:[[1,0,0],[1,1,1]],L:[[0,0,1],[1,1,1]]};
const CHEAT_SHAPES={BLOCK_2x5:[[1,1],[1,1],[1,1],[1,1],[1,1]],SECRET:[[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[0,0,1,1,0,0],[1,1,0,0,1,1],[1,1,0,0,1,1]]};
const BOSS_SHAPES={PLUS:[[0,1,0],[1,1,1],[0,1,0]],DOT:[[1]],O_PIMPLE:[[1,1],[1,1],[1,0]],O_PIMPLE_MIRROR:[[1,1],[1,1],[0,1]],P_SHAPE:[[1,1,1],[1,0,0],[1,0,0]],LINE_3:[[1,1,1]],LINE_4:[[1,1,1,1]],T_SHAPE:[[1,1,1],[0,1,0],[0,1,0]],SMALL_G:[[1,0],[1,1]]};
const DEFAULT_PIECE_COLORS={I:'#00e5ff',O:'#ffb000',T:'#ff1493',S:'#a8ff00',Z:'#ff4040',J:'#4d7cff',L:'#ff7a00',BOSS:'#ff1493',RGB:'#ff00ff'};
const DEFAULT_UI={accent:'#ff1493',accent2:'#a8ff00',bg:'#0d0212',panel:'#0d0212',frame:'#3a3a3a',text:'#ffffff'};
const UI_LABELS={accent:'АКЦЕНТ 1',accent2:'АКЦЕНТ 2',bg:'ФОН',panel:'ПАНЕЛИ',frame:'РАМКИ',text:'ТЕКСТ'};
const THEME_PRESETS=[['PINK','#ff1493','#a8ff00'],['LIME','#a8ff00','#ff1493'],['CYAN','#00e5ff','#ffb000'],['AMBER','#ffb000','#00e5ff'],['TRIP','#ff2d78','#00e5ff']];
const EXTRA_OWNER_COLORS=['#a8ff00','#ffb000','#00e5ff','#b04dff','#ff4040','#ff7a00','#4d7cff','#ff00ff','#7bed9f','#ffe66d'];
const reducedMotion=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH_MQ='(max-width:1024px),(hover:none) and (pointer:coarse)';

/* ================= STATE ================= */
let speedSettings={...DEFAULT_SPEED};
let mode='single',boards=[],pieces=[null,null],drops=[null,null],next=[null,null],alive=[true,true];
let playerScores=[0,0],score=0,scores=[0,0],lines=0,level=1;
let dropInterval=DEFAULT_SPEED.start,dropCounter=0,lastTime=0,battleTime=BATTLE_TIME;
let gameOver=false,rafId=null,gameStarted=false,isPaused=false,isBossPaused=false,isBossActive=false;
let bossHP=BOSS_MAX_HP,bossScoreTarget=FIRST_BOSS_SCORE;
let isAdmin=false,cheatSquaresActive=false,secretShapeActive=false,secretCodeBuffer='';
let particles=[],trailParticles=[],lineFlashes=[],hue=0;
let shakeTime=0,shakeDur=1,shakePower=0,pieceBag=[],bossBag=[];
let backgroundImage=null,uiOpacity=75,useBgInBoard=true;
let PIECE_COLORS={...DEFAULT_PIECE_COLORS},UI_COLORS={...DEFAULT_UI};
let flags={grid:true,ghost:true,shake:true,scan:true};
let shakeIntensity=100;
let tripMode=false;
let leaderboardClicks=0,heartClicks=0,isEasterEggOpen=false,lbMode='single';
let battleEnded=false,battleWinner=-1,matchNicks=['Игрок 1','Игрок 2'];
let selectedLocalMode='coop',selectedOnlineMode='coop';
let myId=Math.random().toString(36).slice(2,10).toUpperCase();
let myRole=null,roomCode='',channel=null,partnerConnected=false,partnerNick='';
let lastNetSend=0,lastStateAt=0,netLost=false,scoreSubmitted=false;
let guestInputSeq=0,stateSeq=0,lastStateSeq=0,boardDirty=true;
let lastSeqBySeat={};
let settingsFromGame=false,settingsPrevPaused=false;
/* кастомное лобби */
let lobbyPlayers=2,seatCount=2,mySeat=0,cfgKnown=false;
let guestIds=[],guestNicks=[],guestsConnected=[];
let pendingRestart=null;

const canvas=$('board'),ctx=canvas?canvas.getContext('2d'):null;
const nextCanvas=$('next'),nctx=nextCanvas?nextCanvas.getContext('2d'):null;
const nextCanvas2=$('next2'),nctx2=nextCanvas2?nextCanvas2.getContext('2d'):null;
const gameContainer=$('game-container');

/* ================= HELPERS ================= */
function isBattle(){return mode.startsWith('battle');}
function isCoop(){return mode.startsWith('coop');}
function isOnline(){return mode.endsWith('host')||mode.endsWith('guest');}
function isGuest(){if(myRole==='guest')return true;if(myRole==='host')return false;return mode.endsWith('guest');}
function isMulti(){return mode!=='single';}
function seats(){return seatCount;}
function newSeatArray(fill){return Array.from({length:seatCount},()=>fill);}
function coopColsFor(n){return SINGLE_COLS+2*SIDE_COLS_PER_PLAYER*(n-1);}
function ownerColor(i){if(i===0)return UI_COLORS.accent;if(i===1)return UI_COLORS.accent2;return EXTRA_OWNER_COLORS[(i-2)%EXTRA_OWNER_COLORS.length];}
function createBoard(w){return Array.from({length:ROWS},()=>Array(w).fill(null));}
function boardIndexOf(i){return isBattle()?i:0;}
function boardFor(i){return boards[boardIndexOf(i)];}
function boardPixelOffset(i){return isBattle()?(i===0?0:BATTLE_COLS*BLOCK+BATTLE_GAP):0;}
function roleModeFromState(md){const f=(md&&md.startsWith('battle'))?'battle':'coop';if(myRole==='guest')return f+'-guest';if(myRole==='host')return f+'-host';return md||mode;}
function toast(msg,kind){const box=$('toasts');if(!box)return;const el=document.createElement('div');el.className='toast'+(kind?' '+kind:'');el.textContent=msg;box.appendChild(el);setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),320);},2600);}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function getNick(){const a=$('player-nick'),b=$('menu-nick');return((a&&a.value)||(b&&b.value)||'Игрок').trim()||'Игрок';}
function hexToRgba(hex,a){let r=0,g=0,b=0;if(hex.length===4){r=parseInt(hex[1]+hex[1],16);g=parseInt(hex[2]+hex[2],16);b=parseInt(hex[3]+hex[3],16);}else if(hex.length===7){r=parseInt(hex.substring(1,3),16);g=parseInt(hex.substring(3,5),16);b=parseInt(hex.substring(5,7),16);}return `rgba(${r},${g},${b},${a})`;}
function lum(hex){let r=0,g=0,b=0;if(hex.length===7){r=parseInt(hex.substring(1,3),16);g=parseInt(hex.substring(3,5),16);b=parseInt(hex.substring(5,7),16);}return(0.299*r+0.587*g+0.114*b)/255;}
function fmtTime(ms){const s=Math.max(0,Math.ceil(ms/1000));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function formatDate(s){try{return new Date(s).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit'});}catch(e){return'';}}
function winsText(n){const v=Number(n)||0,a=v%10,b=v%100;let w='ПОБЕД';if(a===1&&b!==11)w='ПОБЕДА';else if(a>=2&&a<=4&&(b<12||b>14))w='ПОБЕДЫ';return v+' '+w;}
function rgbColor(){return `hsl(${Math.round(hue/6)*6},100%,50%)`;}
function applyTrip(){document.body.classList.toggle('trip',tripMode);}
function presenceGuests(){
  if(!channel)return[];
  try{return Object.values(channel.presenceState()).flat().filter(m=>m.role==='guest').sort((a,b)=>a.ts-b.ts);}catch(e){return[];}
}

/* ================= PIECE PREVIEW ================= */
function pieceSVGMatrix(m,color){
  if(!m)return '';
  const rows=m.length,cols=m[0].length,cell=8,pad=2;
  const w=cols*cell+pad*2,h=rows*cell+pad*2;
  let rects='';
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
    if(!m[y][x])continue;
    const px=pad+x*cell,py=pad+y*cell;
    rects+=`<rect x="${px}" y="${py}" width="${cell}" height="${cell}" fill="${color}" stroke="#000" stroke-width="1"/>`;
    rects+=`<rect x="${px}" y="${py}" width="${cell}" height="1.5" fill="rgba(255,255,255,.5)"/>`;
    rects+=`<rect x="${px}" y="${py}" width="1.5" height="${cell}" fill="rgba(255,255,255,.4)"/>`;
    rects+=`<rect x="${px}" y="${py+cell-1.5}" width="${cell}" height="1.5" fill="rgba(0,0,0,.4)"/>`;
    rects+=`<rect x="${px+cell-1.5}" y="${py}" width="1.5" height="${cell}" fill="rgba(0,0,0,.35)"/>`;
  }
  return `<svg class="piece-preview" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${rects}</svg>`;
}
function pieceSVG(type,color){return pieceSVGMatrix(SHAPES[type]||BOSS_SHAPES.PLUS,color);}

/* ================= SETTINGS ================= */
function applyUIColors(){
  const r=document.documentElement.style;
  r.setProperty('--accent',UI_COLORS.accent);r.setProperty('--p2',UI_COLORS.accent2);
  r.setProperty('--bg',UI_COLORS.bg);r.setProperty('--frame',UI_COLORS.frame);r.setProperty('--text',UI_COLORS.text);
  r.setProperty('--on-accent',lum(UI_COLORS.accent)>.45?'#000':'#fff');
  tileCache.clear();
  applyUiOpacity(uiOpacity);draw();drawNext();
}
function applyUiOpacity(v){uiOpacity=v;document.documentElement.style.setProperty('--panel-bg',backgroundImage?hexToRgba(UI_COLORS.panel,v/100):UI_COLORS.panel);}
function applyBackgroundToUI(src){if(src){document.body.style.backgroundImage=`url(${src})`;document.body.classList.add('has-bg');}else{document.body.style.backgroundImage='none';document.body.classList.remove('has-bg');}applyUiOpacity(uiOpacity);}
function updateBgStatus(){const st=$('bg-status');if(st)st.textContent=backgroundImage?'ФОТО ЗАГРУЖЕНО':'ФОН НЕ ЗАДАН';}
function applyFlags(){show('scanlines',flags.scan);const m={grid:'tgl-grid',ghost:'tgl-ghost',shake:'tgl-shake',scan:'tgl-scan'};Object.keys(m).forEach(k=>{const n=$(m[k]);if(n)n.checked=flags[k];});}
function saveSettings(){try{
  localStorage.setItem('t8-ui',JSON.stringify(UI_COLORS));
  localStorage.setItem('t8-pieces',JSON.stringify(PIECE_COLORS));
  localStorage.setItem('t8-speed',JSON.stringify(speedSettings));
  localStorage.setItem('t8-flags',JSON.stringify(flags));
  localStorage.setItem('t8-op',uiOpacity);
  localStorage.setItem('t8-usebg',useBgInBoard);
  localStorage.setItem('t8-shake',shakeIntensity);
  localStorage.setItem('t8-trip',tripMode?'1':'0');
  if(backgroundImage&&backgroundImage.src)localStorage.setItem('t8-bg',backgroundImage.src);else localStorage.removeItem('t8-bg');
}catch(e){}}
function loadSettings(){try{
  const u=localStorage.getItem('t8-ui');if(u)UI_COLORS={...DEFAULT_UI,...JSON.parse(u)};
  const p=localStorage.getItem('t8-pieces');if(p)PIECE_COLORS={...DEFAULT_PIECE_COLORS,...JSON.parse(p)};
  const s=localStorage.getItem('t8-speed');if(s)speedSettings={...DEFAULT_SPEED,...JSON.parse(s)};
  const f=localStorage.getItem('t8-flags');if(f)flags={...flags,...JSON.parse(f)};
  const op=localStorage.getItem('t8-op');if(op)uiOpacity=parseInt(op)||75;
  const ub=localStorage.getItem('t8-usebg');if(ub!==null)useBgInBoard=ub==='true';
  const sh=localStorage.getItem('t8-shake');if(sh!==null)shakeIntensity=parseInt(sh);if(isNaN(shakeIntensity))shakeIntensity=100;
  tripMode=localStorage.getItem('t8-trip')==='1';
  const bg=localStorage.getItem('t8-bg');
  if(bg){const img=new Image();img.onload=()=>{backgroundImage=img;applyBackgroundToUI(img.src);updateBgStatus();draw();};img.onerror=()=>{try{localStorage.removeItem('t8-bg');}catch(e){}};img.src=bg;}
  const nick=localStorage.getItem('t8-nick')||localStorage.getItem('tetris-nick');
  if(nick){const a=$('menu-nick'),b=$('player-nick');if(a)a.value=nick;if(b)b.value=nick;isAdmin=nick.trim()==='ADM1N';}
}catch(e){}}
function updateSpeedUI(){[['set-start-speed','val-start','start'],['set-speed-step','val-step','step'],['set-min-speed','val-min','min']].forEach(([sid,vid,key])=>{const s=$(sid),v=$(vid);if(s)s.value=speedSettings[key];if(v)v.textContent=speedSettings[key];});}
function speedChanged(){if(gameStarted&&!gameOver&&!isGuest()){dropInterval=recalcSpeed();updateUI();}saveSettings();}
on('set-start-speed','input',e=>{speedSettings.start=parseInt(e.target.value);const v=$('val-start');if(v)v.textContent=speedSettings.start;speedChanged();});
on('set-speed-step','input',e=>{speedSettings.step=parseInt(e.target.value);const v=$('val-step');if(v)v.textContent=speedSettings.step;speedChanged();});
on('set-min-speed','input',e=>{speedSettings.min=parseInt(e.target.value);const v=$('val-min');if(v)v.textContent=speedSettings.min;speedChanged();});
on('set-shake-intensity','input',e=>{shakeIntensity=parseInt(e.target.value);const v=$('val-shake');if(v)v.textContent=shakeIntensity;saveSettings();});
[['tgl-grid','grid'],['tgl-ghost','ghost'],['tgl-shake','shake'],['tgl-scan','scan']].forEach(([id,key])=>{on(id,'change',e=>{flags[key]=e.target.checked;applyFlags();saveSettings();draw();});});
on('set-ui-opacity','input',e=>{const v=parseInt(e.target.value);const n=$('val-ui-opacity');if(n)n.textContent=v;applyUiOpacity(v);saveSettings();});
on('use-bg-in-board','change',e=>{useBgInBoard=e.target.checked;saveSettings();draw();});
on('bg-upload','change',e=>{const file=e.target.files[0];if(!file)return;const r=new FileReader();r.onload=ev=>{const img=new Image();img.onload=()=>{backgroundImage=img;applyBackgroundToUI(img.src);updateBgStatus();saveSettings();draw();toast('ФОТО ЗАГРУЖЕНО','good');};img.src=ev.target.result;};r.readAsDataURL(file);e.target.value='';});
on('bg-reset','click',()=>{backgroundImage=null;applyBackgroundToUI(null);updateBgStatus();saveSettings();draw();});
on('settings-reset','click',()=>{
  if(!confirm('Сбросить все настройки?'))return;
  PIECE_COLORS={...DEFAULT_PIECE_COLORS};UI_COLORS={...DEFAULT_UI};speedSettings={...DEFAULT_SPEED};
  uiOpacity=75;useBgInBoard=true;flags={grid:true,ghost:true,shake:true,scan:true};shakeIntensity=100;backgroundImage=null;tripMode=false;
  const so=$('set-ui-opacity');if(so)so.value=75;const vo=$('val-ui-opacity');if(vo)vo.textContent=75;
  const ub=$('use-bg-in-board');if(ub)ub.checked=true;
  const ss=$('set-shake-intensity');if(ss)ss.value=100;const vs=$('val-shake');if(vs)vs.textContent=100;
  applyBackgroundToUI(null);applyUIColors();applyFlags();applyTrip();updateBgStatus();
  buildColorsPanel();buildUIColorsPanel();buildThemePresets();updateSpeedUI();saveSettings();
  if(gameStarted&&!isGuest())reset();
  toast('НАСТРОЙКИ СБРОШЕНЫ');
});
function buildThemePresets(){const box=$('theme-presets');if(!box)return;box.innerHTML='';THEME_PRESETS.forEach(([name,a,a2])=>{const b=document.createElement('button');b.className='theme-swatch'+(UI_COLORS.accent.toLowerCase()===a?' active':'');b.innerHTML=`<i style="background:${a}"></i>${name}`;b.addEventListener('click',()=>{UI_COLORS.accent=a;UI_COLORS.accent2=a2;tripMode=(name==='TRIP');applyTrip();applyUIColors();buildUIColorsPanel();buildThemePresets();saveSettings();if(tripMode)toast('TRIP-РЕЖИМ: ВСЁ ПЕРЕЛИВАЕТСЯ','good');});box.appendChild(b);});}
function buildUIColorsPanel(){const box=$('ui-colors-panel');if(!box)return;box.innerHTML='';Object.keys(UI_LABELS).forEach(key=>{const item=document.createElement('div');item.className='color-item';const inp=document.createElement('input');inp.type='color';inp.value=UI_COLORS[key];inp.addEventListener('input',()=>{UI_COLORS[key]=inp.value;applyUIColors();buildThemePresets();saveSettings();});const lab=document.createElement('span');lab.textContent=UI_LABELS[key];item.appendChild(inp);item.appendChild(lab);box.appendChild(item);});}
function buildColorsPanel(){
  const box=$('colors-panel');if(!box)return;box.innerHTML='';
  Object.keys(DEFAULT_PIECE_COLORS).filter(k=>k!=='RGB').forEach(type=>{
    const item=document.createElement('div');item.className='color-item';
    const preview=document.createElement('span');preview.className='piece-preview-wrap';preview.innerHTML=pieceSVG(type,PIECE_COLORS[type]);
    const inp=document.createElement('input');inp.type='color';inp.value=PIECE_COLORS[type];
    inp.addEventListener('input',()=>{PIECE_COLORS[type]=inp.value;preview.innerHTML=pieceSVG(type,PIECE_COLORS[type]);tileCache.clear();saveSettings();draw();drawNext();refreshBossSprite();});
    const lab=document.createElement('span');lab.textContent=type==='BOSS'?'BOSS ★':type;
    item.appendChild(preview);item.appendChild(inp);item.appendChild(lab);box.appendChild(item);
  });
}

/* ================= MODALS ================= */
function openSettings(){
  if(gameStarted&&!isGuest()&&!gameOver){settingsFromGame=true;settingsPrevPaused=isPaused;if(!isPaused){isPaused=true;updatePauseBtn();sendState(true);}}
  else settingsFromGame=false;
  show('settings-modal',true);
}
function closeSettings(){show('settings-modal',false);if(settingsFromGame){isPaused=settingsPrevPaused;updatePauseBtn();sendState(true);settingsFromGame=false;draw();}}
on('btn-settings','click',openSettings);
on('settings-toggle','click',openSettings);
on('settings-close','click',closeSettings);
function openLeaders(){show('leaders-modal',true);fetchLeaderboard();}
function closeLeaders(){show('leaders-modal',false);}
on('btn-leaders','click',openLeaders);
on('side-leaders','click',openLeaders);
on('leaders-close','click',closeLeaders);
function openMp(){show('mp-modal',true);updateLobbyUI();}
function closeMp(){if(channel)leaveRoom();show('mp-modal',false);}
on('mp-close','click',closeMp);
on('btn-multiplayer','click',()=>{const n=$('menu-nick');const nick=n?n.value.trim():'';if(nick){const p=$('player-nick');if(p)p.value=nick;try{localStorage.setItem('t8-nick',nick);}catch(e){}checkAdmin(nick);}openMp();});
on('mp-tab-local','click',()=>{const a=$('mp-tab-local'),b=$('mp-tab-online');if(a)a.classList.add('active');if(b)b.classList.remove('active');show('mp-pane-local',true);show('mp-pane-online',false);});
on('mp-tab-online','click',()=>{const a=$('mp-tab-online'),b=$('mp-tab-local');if(a)a.classList.add('active');if(b)b.classList.remove('active');show('mp-pane-online',true);show('mp-pane-local',false);if(!db)setMpStatus('ОНЛАЙН НЕДОСТУПЕН: НЕТ ПОДКЛЮЧЕНИЯ К СЕРВЕРУ. ИГРАЙ ЛОКАЛЬНО.','bad');});
on('local-mode-coop','click',()=>{selectedLocalMode='coop';const a=$('local-mode-coop'),b=$('local-mode-battle');if(a)a.classList.add('active');if(b)b.classList.remove('active');});
on('local-mode-battle','click',()=>{selectedLocalMode='battle';const a=$('local-mode-battle'),b=$('local-mode-coop');if(a)a.classList.add('active');if(b)b.classList.remove('active');});
on('online-mode-coop','click',()=>{if(myRole==='guest')return;selectedOnlineMode='coop';updateLobbyUI();});
on('online-mode-battle','click',()=>{if(myRole==='guest')return;selectedOnlineMode='battle';updateLobbyUI();});

/* ---------- lobby players stepper ---------- */
function updateLpUI(){
  const v=$('lp-val');if(v)v.textContent=lobbyPlayers;
  const c=$('lp-cols');if(c)c.textContent=coopColsFor(lobbyPlayers);
  const row=$('mp-players-row');if(row)row.style.display=(selectedOnlineMode==='coop')?'flex':'none';
  const minus=$('lp-minus'),plus=$('lp-plus');
  if(minus)minus.disabled=(myRole==='guest')||lobbyPlayers<=2;
  if(plus)plus.disabled=(myRole==='guest')||lobbyPlayers>=MAX_LOBBY;
}
on('lp-minus','click',()=>{if(myRole==='guest')return;lobbyPlayers=Math.max(2,lobbyPlayers-1);hostApplyLobby();});
on('lp-plus','click',()=>{if(myRole==='guest')return;lobbyPlayers=Math.min(MAX_LOBBY,lobbyPlayers+1);hostApplyLobby();});
function hostApplyLobby(){
  seatCount=lobbyPlayers;
  guestsConnected=Array.from({length:seatCount-1},(_,i)=>!!guestsConnected[i]);
  guestIds=guestIds.slice(0,seatCount-1);guestNicks=guestNicks.slice(0,seatCount-1);
  matchNicks=Array.from({length:seatCount},(_,i)=>matchNicks[i]||('Игрок '+(i+1)));
  broadcastCfg();
  updateLpUI();updateLobbyUI();
}
function broadcastCfg(){
  if(channel&&myRole==='host'){try{channel.send({type:'broadcast',event:'cfg',payload:{n:seatCount}});}catch(e){}}
}

/* ================= NICKS / ADMIN / EGG ================= */
function syncNick(src){const v=src.value;['player-nick','menu-nick'].forEach(id=>{const el=$(id);if(el&&el!==src&&el.value!==v)el.value=v;});try{localStorage.setItem('t8-nick',v.trim());}catch(e){}checkAdmin(v.trim());if(channel){try{channel.track({id:myId,role:myRole,nick:getNick(),ts:Date.now()});}catch(e){}}syncMatchNicks();sendState(true);}
on('player-nick','input',e=>syncNick(e.target));
on('menu-nick','input',e=>syncNick(e.target));
on('menu-nick','keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=$('btn-play');if(b)b.click();}});
function syncMatchNicks(){
  if(!isOnline())return;
  if(isGuest()){matchNicks[mySeat]=getNick();}
  else{matchNicks[0]=getNick();for(let i=1;i<seatCount;i++)matchNicks[i]=guestNicks[i-1]||('Игрок '+(i+1));}
  updateBattleHud();
}
function checkAdmin(nick){isAdmin=nick==='ADM1N';updateModeUI();}
on('easter-egg-trigger','click',e=>{e.currentTarget.blur();if(isEasterEggOpen){isEasterEggOpen=false;leaderboardClicks=0;heartClicks=0;show('credits-panel',false);show('final-credit',false);fitMenu();return;}if(leaderboardClicks<13)leaderboardClicks++;if(leaderboardClicks===13){isEasterEggOpen=true;show('credits-panel',true);fitMenu();}});
on('heart-trigger','click',()=>{if(!isEasterEggOpen)return;if(heartClicks<6)heartClicks++;if(heartClicks===6){show('final-credit',true);fitMenu();}});
on('admin-clear','click',()=>{if(!isAdmin||isGuest()||isBattle()||!boards.length)return;boards[0]=createBoard(boards[0][0].length);boardDirty=true;score+=100;updateUI();draw();sendState(true);});
on('admin-squares','click',()=>{if(!isAdmin||isGuest())return;cheatSquaresActive=!cheatSquaresActive;const b=$('admin-squares');if(b)b.textContent=cheatSquaresActive?'ВЫКЛЮЧИТЬ ЧИТЫ':'ФИГУРА 2x5';});
on('admin-apply-score','click',async()=>{if(!isAdmin)return;if(!db)return toast('ЛИДЕРБОРД НЕДОСТУПЕН ОФФЛАЙН','bad');const t=$('admin-target-nick'),s=$('admin-set-score');const target=t?t.value.trim():'',value=parseInt(s?s.value:'');if(!target||isNaN(value))return toast('ВВЕДИ НИК И ОЧКИ','bad');try{const{data}=await db.from('leaderboard').select('score').eq('name',target).maybeSingle();if(data)await db.from('leaderboard').update({score:value}).eq('name',target);else await db.from('leaderboard').insert({name:target,score:value});fetchLeaderboard();toast(`ОЧКИ ${value} ВЫДАНЫ: ${target}`,'good');}catch(e){toast('ОШИБКА СВЯЗИ С БАЗОЙ','bad');}});
on('admin-apply-nick','click',async()=>{if(!isAdmin)return;if(!db)return toast('ЛИДЕРБОРД НЕДОСТУПЕН ОФФЛАЙН','bad');const t=$('admin-target-nick'),n=$('admin-new-nick');const target=t?t.value.trim():'',nn=n?n.value.trim():'';if(!target||!nn)return toast('ВВЕДИ СТАРЫЙ И НОВЫЙ НИК','bad');try{await db.from('leaderboard').update({name:nn}).eq('name',target);fetchLeaderboard();toast(`НИК ${target} → ${nn}`,'good');}catch(e){toast('ОШИБКА СВЯЗИ С БАЗОЙ','bad');}});

/* ================= LEADERBOARD ================= */
function setLbMode(m){lbMode=m;[['lb-tab-single','single'],['lb-tab-coop','coop'],['lb-tab-battle','battle'],['mlb-tab-single','single'],['mlb-tab-coop','coop'],['mlb-tab-battle','battle']].forEach(([id,v])=>{const el=$(id);if(el)el.classList.toggle('active',m===v);});fetchLeaderboard();}
on('lb-tab-single','click',()=>setLbMode('single'));
on('lb-tab-coop','click',()=>setLbMode('coop'));
on('lb-tab-battle','click',()=>setLbMode('battle'));
on('mlb-tab-single','click',()=>setLbMode('single'));
on('mlb-tab-coop','click',()=>setLbMode('coop'));
on('mlb-tab-battle','click',()=>setLbMode('battle'));
function lbHTML(html){const a=$('leaderboard-list'),b=$('leaders-modal-list');if(a)a.innerHTML=html;if(b)b.innerHTML=html;}
function getLocal(k){try{return JSON.parse(localStorage.getItem('t8-best-'+k)||'null');}catch(e){return null;}}
function setLocal(k,o){try{localStorage.setItem('t8-best-'+k,JSON.stringify(o));}catch(e){}}
function renderLB(data,kind){
  if(!data||!data.length){lbHTML('<div class="leader-empty">ПОКА ПУСТО</div>');return;}
  let html='';
  data.forEach((e,i)=>{
    if(kind==='single')html+=`<div class="leader-item"><span class="leader-rank">${i+1}.</span><span class="leader-name">${escapeHTML(e.name)}</span><span class="leader-score">${Number(e.score)||0}</span></div>`;
    else if(kind==='coop')html+=`<div class="leader-item leader-item-stack"><span class="leader-rank">${i+1}.</span><div class="leader-stack"><div class="leader-line"><span class="leader-name">${escapeHTML(e.nick1)}</span><span class="leader-score">${Number(e.score)||0}</span></div><div class="leader-line"><span class="leader-name leader-name-sub">${escapeHTML(e.nick2)}</span><span class="leader-date">${formatDate(e.played_at)}</span></div></div></div>`;
    else html+=`<div class="leader-item"><span class="leader-rank">${i+1}.</span><span class="leader-name">${escapeHTML(e.nick)}</span><span class="leader-score">${winsText(e.wins)}</span></div>`;
  });
  lbHTML(html);
}
function renderLocalFallback(){const d=getLocal(lbMode);const n=$('lb-note');if(n)n.textContent='ОФФЛАЙН · ЛОКАЛЬНЫЕ РЕКОРДЫ';if(!d){lbHTML('<div class="leader-empty">ПОКА ПУСТО · СЫГРАЙ ПЕРВЫМ!</div>');return;}renderLB([d],lbMode);}
async function fetchLeaderboard(){
  lbHTML('<div class="leader-empty">ЗАГРУЗКА...</div>');
  const n=$('lb-note');if(n)n.textContent='';
  if(!db){renderLocalFallback();return;}
  try{
    if(lbMode==='single'){const{data,error}=await db.from('leaderboard').select('name, score').order('score',{ascending:false}).limit(20);if(error)throw error;renderLB(data,'single');}
    else if(lbMode==='coop'){const{data,error}=await db.from('coop_leaderboard').select('nick1, nick2, score, played_at').order('score',{ascending:false}).limit(20);if(error)throw error;renderLB(data,'coop');}
    else{const{data,error}=await db.from('battle_leaderboard').select('nick, wins').order('wins',{ascending:false}).limit(20);if(error)throw error;renderLB(data,'battle');}
  }catch(err){renderLocalFallback();}
}
async function addScoreToLeaderboard(finalScore){
  if(finalScore<=0)return;
  const name=getNick();
  const prev=getLocal('single');if(!prev||finalScore>prev.score)setLocal('single',{name,score:finalScore});
  if(!db)return;
  try{const{data}=await db.from('leaderboard').select('score').eq('name',name).maybeSingle();if(data){if(finalScore>data.score)await db.from('leaderboard').update({score:finalScore}).eq('name',name);}else await db.from('leaderboard').insert({name,score:finalScore});if(lbMode==='single')fetchLeaderboard();}catch(e){}
}
async function submitCoop(finalScore){
  if(seatCount>2)return;
  const n1=(matchNicks[0]||'').trim()||'Игрок 1',n2=(matchNicks[1]||'').trim()||'Игрок 2';
  const pair=[n1,n2].sort((a,b)=>a.localeCompare(b,'ru'));
  const prev=getLocal('coop');if(!prev||finalScore>prev.score)setLocal('coop',{nick1:pair[0],nick2:pair[1],score:finalScore,played_at:new Date().toISOString()});
  if(!db)return;
  try{const{data}=await db.from('coop_leaderboard').select('id, score').eq('nick1',pair[0]).eq('nick2',pair[1]).maybeSingle();if(data){if(finalScore>data.score)await db.from('coop_leaderboard').update({score:finalScore,played_at:new Date().toISOString()}).eq('id',data.id);}else await db.from('coop_leaderboard').insert({nick1:pair[0],nick2:pair[1],score:finalScore});if(lbMode==='coop')fetchLeaderboard();}catch(e){}
}
async function submitBattle(){
  if(battleWinner!==0&&battleWinner!==1)return;
  const nick=(matchNicks[battleWinner]||'').trim()||'Игрок';
  const prev=getLocal('battle');
  if(prev&&prev.nick===nick)setLocal('battle',{nick,wins:(Number(prev.wins)||0)+1});else if(!prev)setLocal('battle',{nick,wins:1});
  if(!db)return;
  try{const{data}=await db.from('battle_leaderboard').select('id, wins').eq('nick',nick).maybeSingle();if(data)await db.from('battle_leaderboard').update({wins:(Number(data.wins)||0)+1}).eq('id',data.id);else await db.from('battle_leaderboard').insert({nick,wins:1});if(lbMode==='battle')fetchLeaderboard();}catch(e){}
}

/* ================= LAYOUT ================= */
function applyLayout(){
  if(!canvas)return;
  if(isBattle()){boards=[createBoard(BATTLE_COLS),createBoard(BATTLE_COLS)];canvas.width=BATTLE_COLS*BLOCK*2+BATTLE_GAP;}
  else if(isCoop()){const cols=isOnline()?coopColsFor(seatCount):COOP_COLS;boards=[createBoard(cols)];canvas.width=cols*BLOCK;}
  else{boards=[createBoard(SINGLE_COLS)];canvas.width=SINGLE_COLS*BLOCK;}
  canvas.height=ROWS*BLOCK;boardDirty=true;fitBoard();
}
function fitMenu(){
  const stage=document.querySelector('.menu-stage');if(!stage)return;
  stage.style.transform='scale(1)';
  const w=stage.offsetWidth||1,h=stage.offsetHeight||1;
  const s=Math.min(1,(window.innerWidth-16)/w,(window.innerHeight-16)/h);
  stage.style.transform='scale('+s+')';
}
function fitBoard(){
  if(!canvas)return;
  const touch=window.matchMedia(TOUCH_MQ).matches;
  const aspect=canvas.width/canvas.height;
  let availW,availH;
  if(touch){
    let used=0;
    ['mode-chip','battle-hud','boss-hud','mobile-controls','side-panel'].forEach(id=>{const el=$(id);if(el&&el.offsetParent)used+=el.offsetHeight;});
    const pads=document.querySelector('.mp-pads');if(pads&&pads.offsetParent)used+=pads.offsetHeight;
    used+=56;
    availH=Math.max(170,window.innerHeight-used);
    availW=window.innerWidth-24;
  }else{
    const lb=$('lb-panel'),sb=$('side-panel'),center=$('game-center');
    const lbW=(lb&&lb.offsetParent)?lb.offsetWidth:200;
    const sbW=(sb&&sb.offsetParent)?sb.offsetWidth:180;
    availW=window.innerWidth-24-24-6-lbW-sbW-24-8;
    let other=0;
    if(center)[...center.children].forEach(el=>{if(el.id!=='game-area'&&el.offsetParent)other+=el.offsetHeight+8;});
    if(!other)other=44;
    availH=window.innerHeight-24-24-other-12;
  }
  availH=Math.max(150,availH);availW=Math.max(130,availW);
  const h=Math.min(availH,availW/aspect);
  const w=h*aspect;
  canvas.style.width=Math.floor(w)+'px';
  canvas.style.height=Math.floor(h)+'px';
}
window.addEventListener('resize',()=>{fitMenu();fitBoard();draw();});

/* ================= GAME CORE ================= */
function playerActive(i){
  if(i>=seatCount)return false;
  if(mode==='single')return i===0;
  if(mode==='coop-local'||mode==='battle-local')return true;
  if(mode==='coop-host'||mode==='battle-host')return i===0?true:!!guestsConnected[i-1];
  return true;
}
function canPlay(i){return playerActive(i)&&alive[i];}
function drawFromBag(bag,keys){if(!bag.length){const fresh=[...keys];for(let i=fresh.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[fresh[i],fresh[j]]=[fresh[j],fresh[i]];}bag.push(...fresh);}return bag.pop();}
function spawnX(i,width){
  const cols=boards[0]?boards[0][0].length:SINGLE_COLS;
  if(isCoop()){
    const zone=Math.floor(cols/seatCount);
    const base=i*zone;
    return Math.max(0,Math.min(cols-width,base+Math.floor((zone-width)/2)));
  }
  return Math.floor((SINGLE_COLS-width)/2);
}
function newPiece(i){
  let type,matrix;
  if(!isBattle()&&cheatSquaresActive){type='RGB';matrix=CHEAT_SHAPES.BLOCK_2x5.map(r=>[...r]);}
  else if(!isBattle()&&secretShapeActive){secretShapeActive=false;type='O';matrix=CHEAT_SHAPES.SECRET.map(r=>[...r]);}
  else if(!isBattle()&&isBossActive){type='BOSS';matrix=BOSS_SHAPES[drawFromBag(bossBag,Object.keys(BOSS_SHAPES))].map(r=>[...r]);}
  else{const key=drawFromBag(pieceBag,Object.keys(SHAPES));type=key;matrix=SHAPES[key].map(r=>[...r]);}
  return{type,matrix,x:spawnX(i,matrix[0].length),y:0,owner:i};
}
function rotate(m){const n=m.length,w=m[0].length,res=Array.from({length:w},()=>Array(n).fill(0));for(let y=0;y<n;y++)for(let x=0;x<w;x++)res[x][n-1-y]=m[y][x];return res;}
function cellBlocked(px,py,owner){const b=boardFor(owner);if(!b)return true;const w=b[0].length;if(px<0||px>=w||py>=ROWS)return true;if(py>=0&&b[py][px])return true;return false;}
function collide(p){for(let y=0;y<p.matrix.length;y++)for(let x=0;x<p.matrix[y].length;x++){if(!p.matrix[y][x])continue;if(cellBlocked(p.x+x,p.y+y,p.owner))return true;}return false;}
function ghostY(i){const p=pieces[i];let y=p.y;const probe={type:p.type,matrix:p.matrix,x:p.x,y,owner:i};while(true){probe.y=y+1;if(collide(probe))break;y++;}return y;}
function merge(target,p){p.matrix.forEach((row,y)=>row.forEach((v,x)=>{const py=p.y+y,px=p.x+x;if(v&&py>=0&&py<ROWS&&px>=0&&px<target[0].length)target[py][px]=p.type;}));boardDirty=true;}
function overlapsBoardCells(p){const b=boardFor(p.owner);if(!b)return false;for(let y=0;y<p.matrix.length;y++)for(let x=0;x<p.matrix[y].length;x++){if(!p.matrix[y][x])continue;const py=p.y+y,px=p.x+x;if(py>=0&&py<ROWS&&px>=0&&px<b[0].length&&b[py][px])return true;}return false;}
function settleOverlaps(){
  for(let pass=0;pass<2;pass++){
    let changed=false;
    for(let i=0;i<seats();i++){
      const p=pieces[i];if(!p||!canPlay(i)||!overlapsBoardCells(p))continue;
      const origY=p.y;let escaped=false;
      for(let up=1;up<=6;up++){p.y=origY-up;if(!overlapsBoardCells(p)){escaped=true;break;}}
      if(escaped)continue;
      p.y=origY;merge(boardFor(i),p);pieces[i]=null;clearLines(boardIndexOf(i),i);spawnPiece(i);changed=true;
    }
    if(!changed)break;
  }
}
function endGame(){
  if(gameOver)return;
  gameOver=true;addShake(6,320);
  if(!isGuest()&&!scoreSubmitted){scoreSubmitted=true;if(mode==='single')addScoreToLeaderboard(score);else if(isCoop())submitCoop(score);}
  sendState(true);updateModeUI();
}
function endBattle(forcedWinner){
  if(battleEnded)return;
  battleEnded=true;gameOver=true;
  battleWinner=(forcedWinner===0||forcedWinner===1)?forcedWinner:(scores[0]===scores[1]?-1:(scores[0]>scores[1]?0:1));
  addShake(6,320);
  if(!isGuest()&&!scoreSubmitted){scoreSubmitted=true;submitBattle();}
  updateBattleHud();sendState(true);updateModeUI();
}
function killPlayer(i){
  if(isGuest()){alive[i]=false;pieces[i]=null;drops[i]=null;next[i]=null;updateModeUI();drawNext();return;}
  if(isBattle()){endBattle(1-i);return;}
  if(!alive[i])return;
  alive[i]=false;pieces[i]=null;drops[i]=null;next[i]=null;addShake(6,300);
  const othersAlive=[...Array(seats()).keys()].some(j=>j!==i&&playerActive(j)&&alive[j]);
  if(othersAlive)toast(`ИГРОК ${i+1} ВЫБЫЛ! ИГРА ПРОДОЛЖАЕТСЯ`,'bad');else endGame();
  updateModeUI();drawNext();sendState(true);
}
function spawnPiece(i){
  if(!canPlay(i)){pieces[i]=null;next[i]=null;return;}
  const p=next[i]||newPiece(i);
  p.x=spawnX(i,p.matrix[0].length);p.y=0;p.owner=i;pieces[i]=p;next[i]=newPiece(i);
  if(collide(p)){pieces[i]=null;killPlayer(i);return;}
  drawNext();
}
function lockPiece(i){const p=pieces[i];if(!p)return;merge(boardFor(i),p);pieces[i]=null;settleOverlaps();clearLines(boardIndexOf(i),i);spawnPiece(i);}
function stepGravity(){
  const landed=[];
  for(let i=0;i<seats();i++){if(!canPlay(i)||!pieces[i])continue;const p=pieces[i];p.y++;if(collide(p)){p.y--;landed.push(i);}}
  if(!landed.length)return;
  landed.forEach(i=>{merge(boardFor(i),pieces[i]);pieces[i]=null;});
  settleOverlaps();
  landed.forEach(i=>{if(canPlay(i))clearLines(boardIndexOf(i),i);});
  landed.forEach(i=>spawnPiece(i));
}
function hardDrop(i){
  if(!canPlay(i)||drops[i]||!pieces[i])return;
  const p=pieces[i];const finalY=ghostY(i);
  if(p.type==='RGB'||finalY<=p.y){
    const landed={type:p.type,matrix:p.matrix,x:p.x,y:finalY,owner:i};
    createParticles(landed);addShake(5,170);
    merge(boardFor(i),landed);pieces[i]=null;
    sendFx({t:'land',p:{t:landed.type,m:landed.matrix,x:landed.x,y:landed.y},bi:boardIndexOf(i),o:i});
    settleOverlaps();clearLines(boardIndexOf(i),i);spawnPiece(i);dropCounter=0;return;
  }
  drops[i]={type:p.type,matrix:p.matrix,x:p.x,y:p.y,startY:p.y,animOffset:0,owner:i};
  pieces[i]=null;spawnPiece(i);dropCounter=0;
}
function finishDrop(i,d){
  const landed={type:d.type,matrix:d.matrix,x:d.x,y:d.y,owner:i};
  createParticles(landed);addShake(5,170);
  merge(boardFor(i),landed);drops[i]=null;
  sendFx({t:'land',p:{t:landed.type,m:landed.matrix,x:landed.x,y:landed.y},bi:boardIndexOf(i),o:i});
  settleOverlaps();clearLines(boardIndexOf(i),i);dropCounter=0;
}
function updateDrops(delta){
  for(let i=0;i<seats();i++){
    const d=drops[i];if(!d)continue;
    d.animOffset+=delta*DROP_SPEED;createTrailParticles(d);
    let landed=false;
    while(true){
      const probe={type:d.type,matrix:d.matrix,x:d.x,y:d.y+1,owner:i};
      if(collide(probe)){landed=true;break;}
      if(d.animOffset<1)break;
      d.y++;d.animOffset-=1;
    }
    if(landed){d.animOffset=0;finishDrop(i,d);}
  }
}
function advanceGuestDrops(delta){
  for(let i=0;i<seats();i++){
    const d=drops[i];if(!d)continue;
    d.animOffset+=delta*DROP_SPEED;createTrailParticles(d);
    while(d.animOffset>=1){
      const probe={type:d.type,matrix:d.matrix,x:d.x,y:d.y+1,owner:i};
      if(collide(probe)){d.animOffset=0;break;}
      d.y++;d.animOffset-=1;
    }
  }
}
function applyAction(i,action){
  if(!canPlay(i))return;
  if(action==='drop'){hardDrop(i);return;}
  const p=pieces[i];if(!p)return;
  if(action==='left'||action==='right'){const dx=action==='left'?-1:1;p.x+=dx;if(collide(p))p.x-=dx;}
  else if(action==='rotate'){const old=p.matrix,oldX=p.x;p.matrix=rotate(p.matrix);for(const kick of[0,-1,1,-2,2]){p.x=oldX+kick;if(!collide(p))return;}p.matrix=old;p.x=oldX;}
  else if(action==='down'){p.y++;if(collide(p)){p.y--;lockPiece(i);}else dropCounter=0;}
}
function anyModalOpen(){return isOpen('settings-modal')||isOpen('leaders-modal')||isOpen('mp-modal')||isOpen('restart-modal');}
function doInput(target,action){
  if(!gameStarted||gameOver||isPaused||isBossPaused||anyModalOpen()||isOpen('main-menu'))return;
  if(isGuest()){if(target!==mySeat)return;guestInputSeq++;sendInputMsg(mySeat,action,guestInputSeq);return;}
  applyAction(target,action);
  if(isOnline())sendState(true);
}

/* ================= BOSS ================= */
function updateBossUI(){
  const pct=Math.max(0,bossHP/BOSS_MAX_HP*100);
  const f=$('boss-hud-fill'),mf=$('boss-modal-fill');
  if(f)f.style.width=pct+'%';if(mf)mf.style.width=pct+'%';
  const txt=`${Math.max(0,bossHP)}/${BOSS_MAX_HP}`;
  const t=$('boss-hud-text'),mt=$('boss-modal-text');
  if(t)t.textContent=txt;if(mt)mt.textContent=txt.replace('/',' / ');
}
function syncBossModal(){
  const g=isGuest();
  show('boss-modal',isBossActive&&isBossPaused&&!isBattle());
  show('btn-start-boss',!g);show('boss-wait',g);
  show('boss-hud',isBossActive&&!isBattle());
}
function checkForBoss(){if(isBattle()||isGuest())return;if(!isBossActive&&!isBossPaused&&score>=bossScoreTarget)triggerBoss();}
function triggerBoss(){
  if(isGuest()||isBattle())return;
  isBossActive=true;isBossPaused=true;bossHP=BOSS_MAX_HP;
  updateBossUI();syncBossModal();addShake(7,350);sendFx({t:'boss'});sendState(true);
}
function startBossFight(){
  if(isGuest()||isBattle())return;
  bossHP=BOSS_MAX_HP;isBossActive=true;isBossPaused=false;bossBag=[];
  boards[0]=createBoard(boards[0][0].length);boardDirty=true;
  particles=[];trailParticles=[];lineFlashes=[];
  drops=newSeatArray(null);pieces=newSeatArray(null);next=newSeatArray(null);
  for(let i=0;i<seats();i++)if(canPlay(i)){next[i]=newPiece(i);spawnPiece(i);}
  dropInterval=recalcSpeed();dropCounter=0;
  updateBossUI();syncBossModal();updateUI();drawNext();draw();sendState(true);
}
function replaceBossPieces(){
  for(let i=0;i<seats();i++){
    if(drops[i]&&drops[i].type==='BOSS'){createParticles(drops[i]);drops[i]=null;}
    if(pieces[i]&&pieces[i].type==='BOSS')pieces[i]=newPiece(i);
    if(next[i]&&next[i].type==='BOSS')next[i]=newPiece(i);
  }
  drawNext();
}
on('btn-start-boss','click',startBossFight);

/* ================= FX ================= */
function createLineExplosion(rowIndex,rowTypes,bi){
  const offX=boardPixelOffset(bi);
  rowTypes.forEach((type,x)=>{
    if(!type)return;
    const color=type==='RGB'?rgbColor():(PIECE_COLORS[type]||PIECE_COLORS.BOSS);
    const cx=offX+x*BLOCK+BLOCK/2,cy=rowIndex*BLOCK+BLOCK/2;
    for(let i=0;i<4;i++)particles.push({x:cx+(Math.random()-.5)*BLOCK,y:cy+(Math.random()-.5)*BLOCK,vx:(Math.random()-.5)*8,vy:-Math.random()*5-1.5,size:BLOCK*(.3+Math.random()*.25),color,life:1});
  });
  lineFlashes.push({y:rowIndex,bi,life:1});
  if(particles.length>900)particles.splice(0,particles.length-900);
}
function clearLines(bi,trigger){
  const b=boards[bi];if(!b)return;
  let cleared=0;const rowsFx=[];
  for(let y=ROWS-1;y>=0;y--){
    if(b[y].every(c=>c)){
      const types=b[y].slice();
      createLineExplosion(y,types,bi);
      rowsFx.push({y,c:types.map(t=>CELL_CHARS[t]||'B').join('')});
      b.splice(y,1);b.unshift(Array(b[0].length).fill(null));cleared++;y++;
    }
  }
  if(!cleared)return;
  boardDirty=true;
  const gained=[0,100,300,500,800][cleared]*level;
  if(isBattle())scores[bi]+=gained;
  else{score+=gained;const owner=(trigger>=0&&trigger<seats())?trigger:0;playerScores[owner]+=gained;}
  lines+=cleared;
  addShake(2+cleared*1.5,200);
  sendFx({t:'clear',rows:rowsFx,s:2+cleared*1.5,bi});
  if(!isBattle()){
    if(isBossActive){
      bossHP-=cleared*15;updateBossUI();
      if(bossHP<=0){
        isBossActive=false;bossScoreTarget=score+BOSS_SCORE_AFTER_WIN;
        boards[0]=createBoard(boards[0][0].length);boardDirty=true;dropCounter=0;
        addShake(9,450);toast('BOSS ПОВЕРЖЕН!','good');sendFx({t:'win'});
        syncBossModal();replaceBossPieces();
      }
    }else checkForBoss();
  }
  const newLevel=Math.floor(lines/LINES_PER_LEVEL)+1;
  if(newLevel!==level)level=newLevel;
  dropInterval=recalcSpeed();updateUI();updateBattleHud();
}
function recalcSpeed(){
  const progress=(lines%LINES_PER_LEVEL)/LINES_PER_LEVEL;
  const target=Math.max(speedSettings.min,speedSettings.start-(level-1)*speedSettings.step);
  return Math.max(speedSettings.min,target*(1-progress*.25));
}
function addShake(power,dur=180){
  if(reducedMotion||!flags.shake||shakeIntensity<=0)return;
  const left=shakeTime>0?shakePower*(shakeTime/shakeDur):0;
  shakePower=Math.max(left,power);shakeDur=dur;shakeTime=dur;
}
function updateShake(delta){
  if(shakeTime<=0||!gameContainer)return;
  shakeTime-=delta;
  if(shakeTime<=0){shakeTime=0;gameContainer.style.transform='';return;}
  const k=shakeTime/shakeDur,p=shakePower*k*k*(shakeIntensity/100);
  const rx=Math.round((Math.random()*2-1)*p/2)*2,ry=Math.round((Math.random()*2-1)*p/2)*2;
  gameContainer.style.transform=`translate(${rx}px,${ry}px)`;
}
function createParticles(piece){
  const base=PIECE_COLORS[piece.type]||PIECE_COLORS.BOSS;
  const offX=boardPixelOffset(piece.owner);
  piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{
    if(!v)return;
    const cx=offX+(piece.x+x)*BLOCK+BLOCK/2,cy=(piece.y+y)*BLOCK+BLOCK/2;
    for(let i=0;i<3;i++)particles.push({x:cx+(Math.random()-.5)*BLOCK,y:cy+(Math.random()-.5)*BLOCK,vx:(Math.random()-.5)*4,vy:-Math.random()*4-2,size:BLOCK*.4,color:piece.type==='RGB'?rgbColor():base,life:1});
  }));
}
function createTrailParticles(piece){
  const base=PIECE_COLORS[piece.type]||PIECE_COLORS.BOSS;
  const offX=boardPixelOffset(piece.owner);
  piece.matrix.forEach((row,y)=>row.forEach((v,x)=>{
    if(!v)return;
    trailParticles.push({x:offX+(piece.x+x)*BLOCK+Math.random()*BLOCK,y:(piece.y+y+(piece.animOffset||0))*BLOCK,vx:(Math.random()-.5)*1.5,vy:Math.random()*2+1,size:Math.random()*6+2,color:piece.type==='RGB'?rgbColor():base,life:1});
  }));
  if(trailParticles.length>500)trailParticles.splice(0,trailParticles.length-500);
}
function updateParticles(){
  for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.3;p.size-=.6;p.life-=.03;if(p.life<=0||p.size<=0)particles.splice(i,1);}
  for(let i=trailParticles.length-1;i>=0;i--){const p=trailParticles[i];p.x+=p.vx;p.y+=p.vy;p.life-=.05;if(p.life<=0)trailParticles.splice(i,1);}
  for(let i=lineFlashes.length-1;i>=0;i--){lineFlashes[i].life-=.07;if(lineFlashes[i].life<=0)lineFlashes.splice(i,1);}
}

/* ================= UI ================= */
function updateUI(){
  const s=$('score'),l=$('lines'),lv=$('level'),sp=$('speed');
  if(s)s.textContent=isBattle()?scores[0]+':'+scores[1]:score;
  if(l)l.textContent=lines;if(lv)lv.textContent=level;
  if(sp)sp.textContent=Math.round(speedSettings.start/(dropInterval||speedSettings.start)*100)+'%';
  const cw=$('charge-wrap'),cf=$('charge-fill');
  if(cw){
    if(isBattle()||isBossActive)cw.classList.add('hidden');
    else{cw.classList.remove('hidden');const prevT=bossScoreTarget===FIRST_BOSS_SCORE?0:bossScoreTarget-BOSS_SCORE_AFTER_WIN;const frac=Math.min(1,Math.max(0,(score-prevT)/(bossScoreTarget-prevT)));if(cf)cf.style.width=Math.round(frac*100)+'%';}
  }
}
function updatePauseBtn(){const b=$('pause-btn');if(b)b.textContent=isPaused?'ПРОДОЛЖИТЬ':'ПАУЗА';}
function updateBattleHud(){
  const set=(id,v)=>{const n=$(id);if(n)n.textContent=v;};
  set('bh-name-0',matchNicks[0]);set('bh-name-1',matchNicks[1]);
  set('bh-score-0',isBattle()?scores[0]:playerScores[0]);
  set('bh-score-1',isBattle()?scores[1]:playerScores[1]);
  const s0=$('bh-side-0'),s1=$('bh-side-1');
  if(s0)s0.classList.toggle('dead',isMulti()&&!alive[0]);
  if(s1)s1.classList.toggle('dead',isMulti()&&!alive[1]);
  const t=$('bh-timer');
  if(t){t.classList.toggle('hidden',!isBattle());if(isBattle())t.textContent=fmtTime(battleTime);}
}
function updateModeUI(){
  const multi=isMulti(),online=isOnline(),battle=isBattle();
  if(gameContainer)gameContainer.classList.toggle('mode-multi',multi);
  const own=online?mySeat:0;
  const nt=$('next-title-1');if(nt)nt.textContent=multi?('ИГРОК '+(own+1)):'NEXT';
  const second=seatCount>1?(own+1)%seatCount:-1;
  show('next-block-2',multi&&second>=0&&second!==own);
  const nt2=$('next-title-2');if(nt2&&second>=0)nt2.textContent='ИГРОК '+(second+1);
  show('mp-exit',online);
  show('mobile-controls',!multi);
  show('mp-pad-1',multi&&!(online&&isGuest()));
  show('mp-pad-2',multi&&seatCount>=2&&!(online&&!isGuest()));
  show('admin-panel',isAdmin&&!isGuest()&&!battle);
  const rb=$('restart'),pb=$('pause-btn');
  if(rb)rb.disabled=isGuest();if(pb)pb.disabled=isGuest();
  show('battle-hud',multi);show('boss-hud',isBossActive&&!battle);
  const names={'single':'ОДИНОЧНАЯ ИГРА','coop-local':'КООП · ЛОКАЛЬНО','battle-local':'1 НА 1 · ЛОКАЛЬНО','coop-host':'КООП · ОНЛАЙН · ХОСТ','coop-guest':'КООП · ОНЛАЙН · ГОСТЬ','battle-host':'1 НА 1 · ОНЛАЙН · ХОСТ','battle-guest':'1 НА 1 · ОНЛАЙН · ГОСТЬ'};
  const mt=$('mode-text');if(mt)mt.textContent=(names[mode]||'ОДИНОЧНАЯ ИГРА')+(mode==='coop-host'||mode==='coop-guest'?' · '+seatCount+' ИГР.':'');
  const mr=$('mode-room');if(mr){mr.classList.toggle('hidden',!online);mr.textContent=online?roomCode:'';}
  const md=$('mode-dot');if(md)md.className='dot '+(online?(netLost||!partnerConnected?'bad':'good'):'local');
  updateUI();updateBattleHud();drawNext();fitBoard();
}
function togglePause(){
  if(!gameStarted||gameOver||isGuest()||anyModalOpen()||isOpen('main-menu'))return;
  isPaused=!isPaused;updatePauseBtn();sendState(true);draw();
}
on('pause-btn','click',e=>{togglePause();e.currentTarget.blur();});
on('restart','click',e=>{
  e.currentTarget.blur();
  if(!gameStarted||isGuest())return;
  if(isOnline()&&!isGuest()){requestRestart();return;}
  reset();if(isOnline())broadcastStart();
});
on('menu-btn','click',e=>{e.currentTarget.blur();exitToMenu();});

/* ---------- restart by mutual consent ---------- */
function requestRestart(){
  if(pendingRestart)return;
  const connected=guestIds.filter((id,i)=>id&&guestsConnected[i]);
  if(!connected.length){reset();broadcastStart();return;}
  pendingRestart=new Set();
  try{channel.send({type:'broadcast',event:'restart-request',payload:{from:myId}});}catch(e){}
  toast('ЗАПРОС: НАЧАТЬ ЗАНОВО? ОТПРАВЛЕН ИГРОКАМ');
}
function answerRestart(ok){
  show('restart-modal',false);
  try{channel.send({type:'broadcast',event:'restart-answer',payload:{from:myId,ok:ok}});}catch(e){}
}
on('restart-yes','click',e=>{e.currentTarget.blur();answerRestart(true);});
on('restart-no','click',e=>{e.currentTarget.blur();answerRestart(false);});

/* ================= RENDER ================= */
const tileCache=new Map();
function blockTile(color,size){
  const key=color+'|'+size;
  const hit=tileCache.get(key);
  if(hit)return hit;
  if(tileCache.size>700)tileCache.clear();
  const t=document.createElement('canvas');t.width=size;t.height=size;
  const c=t.getContext('2d');
  const u=Math.max(1,Math.round(size/15));
  c.fillStyle=color;c.fillRect(0,0,size,size);
  c.fillStyle='rgba(255,255,255,.5)';c.fillRect(1,1,size-2,u);c.fillRect(1,1,u,size-2);
  c.fillStyle='rgba(0,0,0,.4)';c.fillRect(1,size-1-u,size-2,u);c.fillRect(size-1-u,1,u,size-2);
  c.strokeStyle='#000';c.lineWidth=1;c.strokeRect(.5,.5,size-1,size-1);
  tileCache.set(key,t);
  return t;
}
function drawBlock(c,x,y,color,size=BLOCK){
  c.drawImage(blockTile(color,size),Math.round(x*size),Math.round(y*size));
}
function pieceColor(p){return p.type==='RGB'?rgbColor():(PIECE_COLORS[p.type]||PIECE_COLORS.BOSS);}
function drawGhostBlock(c,px,py,color){
  c.save();c.globalAlpha=.45;c.strokeStyle=color;c.lineWidth=2;c.strokeRect(px+2,py+2,BLOCK-4,BLOCK-4);
  c.globalAlpha=.12;c.fillStyle=color;c.fillRect(px+2,py+2,BLOCK-4,BLOCK-4);c.restore();
}
function drawOwnerOutline(px,py,color){ctx.save();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(px+3.5,py+3.5,BLOCK-7,BLOCK-7);ctx.restore();}
function drawBoardFrame(bi,offX){
  const w=boards[bi][0].length*BLOCK,h=ROWS*BLOCK;
  if(flags.grid){
    ctx.strokeStyle='#241028';ctx.lineWidth=1;
    for(let x=0;x<=boards[bi][0].length;x++){ctx.beginPath();ctx.moveTo(offX+x*BLOCK+.5,0);ctx.lineTo(offX+x*BLOCK+.5,h);ctx.stroke();}
    for(let y=0;y<=ROWS;y++){ctx.beginPath();ctx.moveTo(offX,y*BLOCK+.5);ctx.lineTo(offX+w,y*BLOCK+.5);ctx.stroke();}
  }
  ctx.save();ctx.strokeStyle=isBattle()?ownerColor(bi):UI_COLORS.accent;ctx.globalAlpha=.6;ctx.lineWidth=2;ctx.strokeRect(offX+1,1,w-2,h-2);ctx.restore();
}
function draw(){
  if(!ctx||!boards.length)return;
  ctx.imageSmoothingEnabled=false;
  if(backgroundImage&&useBgInBoard){
    const ir=backgroundImage.width/backgroundImage.height,cr=canvas.width/canvas.height;
    let sx=0,sy=0,sw=backgroundImage.width,sh=backgroundImage.height;
    if(ir>cr){sw=backgroundImage.height*cr;sx=(backgroundImage.width-sw)/2;}
    else{sh=backgroundImage.width/cr;sy=(backgroundImage.height-sh)/2;}
    ctx.drawImage(backgroundImage,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    ctx.fillStyle='rgba(13,2,18,0.68)';ctx.fillRect(0,0,canvas.width,canvas.height);
  }else{ctx.fillStyle=UI_COLORS.bg;ctx.fillRect(0,0,canvas.width,canvas.height);}
  const boardCount=isBattle()?2:1;
  for(let bi=0;bi<boardCount;bi++){
    drawBoardFrame(bi,boardPixelOffset(bi));
    const offX=boardPixelOffset(bi);
    boards[bi].forEach((row,y)=>row.forEach((type,x)=>{
      if(!type)return;
      const color=type==='RGB'?rgbColor():(PIECE_COLORS[type]||PIECE_COLORS.BOSS);
      ctx.save();ctx.translate(offX,0);drawBlock(ctx,x,y,color);ctx.restore();
    }));
  }
  if(isBattle()){
    const midX=BATTLE_COLS*BLOCK+BATTLE_GAP/2;
    ctx.save();ctx.strokeStyle='rgba(255,255,255,0.2)';ctx.setLineDash([6,8]);ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(midX,0);ctx.lineTo(midX,canvas.height);ctx.stroke();ctx.restore();
  }
  if(isBossActive&&!isBattle()){ctx.strokeStyle=PIECE_COLORS.BOSS;ctx.lineWidth=4;ctx.strokeRect(2,2,canvas.width-4,canvas.height-4);}
  lineFlashes.forEach(f=>{
    const offX=boardPixelOffset(f.bi),w=boards[f.bi][0].length*BLOCK;
    ctx.save();ctx.globalAlpha=f.life*.7;ctx.fillStyle='#fff';ctx.fillRect(offX,f.y*BLOCK,w,BLOCK);
    ctx.globalAlpha=f.life;ctx.fillStyle=UI_COLORS.accent;
    ctx.fillRect(offX,f.y*BLOCK,w,3);ctx.fillRect(offX,f.y*BLOCK+BLOCK-3,w,3);ctx.restore();
  });
  for(let i=0;i<seats();i++){
    const d=drops[i];if(!d)continue;
    const offX=boardPixelOffset(i),color=pieceColor(d);
    d.matrix.forEach((row,y)=>row.forEach((v,x)=>{
      if(!v)return;
      const curY=d.y+y+(d.animOffset||0),fromY=d.startY+y;
      if(curY>fromY){
        ctx.save();ctx.globalAlpha=.35;
        const grad=ctx.createLinearGradient(0,fromY*BLOCK,0,curY*BLOCK);
        grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(1,color);
        ctx.fillStyle=grad;
        ctx.fillRect(offX+(d.x+x)*BLOCK,fromY*BLOCK,BLOCK,(curY-fromY)*BLOCK);
        ctx.restore();
      }
      ctx.save();ctx.globalAlpha=.9;ctx.translate(offX,0);drawBlock(ctx,d.x+x,curY,color);ctx.restore();
      if(isMulti())drawOwnerOutline(offX+(d.x+x)*BLOCK,curY*BLOCK,ownerColor(i));
    }));
  }
  if(!gameOver){
    for(let i=0;i<seats();i++){
      const p=pieces[i];if(!p)continue;
      const offX=boardPixelOffset(i),owner=ownerColor(i),color=pieceColor(p);
      if(flags.ghost){
        const gy=ghostY(i);
        if(gy>p.y)p.matrix.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawGhostBlock(ctx,offX+(p.x+x)*BLOCK,(gy+y)*BLOCK,mode==='single'?color:owner);}));
      }
      p.matrix.forEach((row,y)=>row.forEach((v,x)=>{
        if(!v)return;
        ctx.save();ctx.translate(offX,0);drawBlock(ctx,p.x+x,p.y+y,color);ctx.restore();
        if(isMulti())drawOwnerOutline(offX+(p.x+x)*BLOCK,(p.y+y)*BLOCK,owner);
      }));
    }
  }
  particles.forEach(p=>{
    ctx.save();ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;
    const half=p.size/2;
    ctx.fillRect(p.x-half,p.y-half,p.size,p.size);
    if(p.size>4){ctx.strokeStyle='rgba(0,0,0,0.3)';ctx.lineWidth=1;ctx.strokeRect(p.x-half,p.y-half,p.size,p.size);}
    ctx.restore();
  });
  trailParticles.forEach(p=>{
    ctx.save();ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.color;
    ctx.fillRect(p.x-p.size/2,p.y-p.size/2,p.size,p.size);ctx.restore();
  });
  ctx.textAlign='center';const F='"Press Start 2P",monospace';
  if(gameOver){
    ctx.fillStyle='rgba(13,2,18,0.86)';ctx.fillRect(0,0,canvas.width,canvas.height);
    if(isBattle()){
      const name=battleWinner===-1?'НИЧЬЯ':'ПОБЕДА: '+matchNicks[battleWinner];
      ctx.fillStyle=battleWinner===-1?UI_COLORS.text:ownerColor(battleWinner);
      ctx.font=(name.length>14?12:18)+'px '+F;
      ctx.fillText(name,canvas.width/2,canvas.height/2-30);
      ctx.fillStyle=UI_COLORS.text;ctx.font='16px '+F;
      ctx.fillText(scores[0]+' : '+scores[1],canvas.width/2,canvas.height/2+8);
      ctx.fillStyle='#8a6f8f';ctx.font='8px '+F;
      ctx.fillText(isGuest()?'ХОСТ МОЖЕТ НАЧАТЬ ЗАНОВО':'НАЖМИ «ЗАНОВО»',canvas.width/2,canvas.height/2+44);
    }else{
      ctx.fillStyle=UI_COLORS.accent;ctx.font='22px '+F;
      ctx.fillText('GAME OVER',canvas.width/2,canvas.height/2-24);
      ctx.fillStyle=UI_COLORS.text;ctx.font='12px '+F;
      ctx.fillText('СЧЁТ: '+score,canvas.width/2,canvas.height/2+10);
      let yy=canvas.height/2+34;
      if(isCoop()){
        ctx.font='8px '+F;
        for(let i=0;i<seats();i++){
          ctx.fillStyle=ownerColor(i);
          ctx.fillText((matchNicks[i]||('ИГРОК '+(i+1)))+': '+(playerScores[i]||0),canvas.width/2,yy);
          yy+=14;
        }
      }
      ctx.fillStyle='#8a6f8f';ctx.font='8px '+F;
      ctx.fillText(isGuest()?'ХОСТ МОЖЕТ НАЧАТЬ ЗАНОВО':'НАЖМИ «ЗАНОВО»',canvas.width/2,yy+8);
    }
  }else if(isGuest()&&netLost){
    ctx.fillStyle='rgba(13,2,18,0.86)';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle='#ffb000';ctx.font='13px '+F;
    ctx.fillText('СВЯЗЬ С ХОСТОМ',canvas.width/2,canvas.height/2-14);
    ctx.fillText('ПОТЕРЯНА',canvas.width/2,canvas.height/2+8);
    ctx.fillStyle='#8a6f8f';ctx.font='8px '+F;
    ctx.fillText('ПРОВЕРЬ ИНТЕРНЕТ',canvas.width/2,canvas.height/2+38);
  }else if(isPaused&&!anyModalOpen()){
    ctx.fillStyle='rgba(13,2,18,0.86)';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle=UI_COLORS.accent;ctx.font='24px '+F;
    ctx.fillText('ПАУЗА',canvas.width/2,canvas.height/2);
    ctx.fillStyle='#8a6f8f';ctx.font='8px '+F;
    const hint=(isOnline()&&!isGuest()&&!partnerConnected)?'ИГРОКИ ОТКЛЮЧИЛИСЬ':'P / ESC — ПРОДОЛЖИТЬ';
    ctx.fillText(hint,canvas.width/2,canvas.height/2+32);
  }
}
function drawNextOne(cnv,c,piece,owner){
  if(!cnv||!c)return;
  c.imageSmoothingEnabled=false;
  c.fillStyle=UI_COLORS.bg;c.fillRect(0,0,cnv.width,cnv.height);
  if(isMulti()){c.save();c.globalAlpha=.7;c.strokeStyle=owner;c.lineWidth=2;c.strokeRect(1,1,cnv.width-2,cnv.height-2);c.restore();}
  if(!piece)return;
  const m=piece.matrix,size=Math.min(24,Math.floor((cnv.width-12)/m[0].length),Math.floor((cnv.height-12)/m.length));
  const offX=Math.floor((cnv.width-m[0].length*size)/2),offY=Math.floor((cnv.height-m.length*size)/2);
  c.save();c.translate(offX,offY);
  const color=piece.type==='RGB'?rgbColor():(PIECE_COLORS[piece.type]||PIECE_COLORS.BOSS);
  m.forEach((row,y)=>row.forEach((v,x)=>{if(v)drawBlock(c,x,y,color,size);}));
  c.restore();
}
function drawNext(){
  const own=isOnline()?mySeat:0;
  drawNextOne(nextCanvas,nctx,next[own],ownerColor(own));
  if(isMulti()&&seatCount>1){
    const second=(own+1)%seatCount;
    drawNextOne(nextCanvas2,nctx2,next[second],ownerColor(second));
  }
}

/* ================= LOOP ================= */
function reset(){
  score=0;scores=[0,0];playerScores=newSeatArray(0);alive=newSeatArray(true);
  lines=0;level=1;
  dropInterval=speedSettings.start;dropCounter=0;battleTime=BATTLE_TIME;
  gameOver=false;scoreSubmitted=false;
  particles=[];trailParticles=[];lineFlashes=[];
  pieces=newSeatArray(null);drops=newSeatArray(null);next=newSeatArray(null);
  pieceBag=[];bossBag=[];secretShapeActive=false;secretCodeBuffer='';
  bossScoreTarget=FIRST_BOSS_SCORE;bossHP=BOSS_MAX_HP;
  isBossActive=false;isBossPaused=false;isPaused=false;
  battleEnded=false;battleWinner=-1;
  guestInputSeq=0;lastSeqBySeat={};stateSeq=0;lastStateSeq=0;boardDirty=true;
  shakeTime=0;if(gameContainer)gameContainer.style.transform='';
  applyLayout();
  for(let i=0;i<seats();i++)if(canPlay(i)){next[i]=newPiece(i);spawnPiece(i);}
  updateUI();updatePauseBtn();updateBossUI();syncBossModal();updateModeUI();updateBattleHud();draw();startLoop();
}
function startLoop(){if(rafId)cancelAnimationFrame(rafId);lastTime=performance.now();rafId=requestAnimationFrame(update);}
function update(time=0){
  if(!gameStarted){rafId=null;return;}
  const delta=Math.min(Math.max(time-lastTime,0),100);lastTime=time;
  updateShake(delta);updateParticles();
  if(isGuest()){
    if(performance.now()-lastStateAt>4000&&!netLost){netLost=true;updateModeUI();}
    advanceGuestDrops(delta);hue=(hue+2)%360;draw();
    rafId=requestAnimationFrame(update);return;
  }
  if(isOnline())sendState(false);
  if(gameOver||isPaused||isBossPaused){draw();rafId=requestAnimationFrame(update);return;}
  if(isBattle()){
    battleTime-=delta;
    if(battleTime<=0){battleTime=0;updateBattleHud();endBattle();}
    else if(Math.floor(battleTime/1000)!==Math.floor((battleTime+delta)/1000))updateBattleHud();
  }
  hue=(hue+2)%360;updateDrops(delta);dropCounter+=delta;
  if(dropCounter>dropInterval){dropCounter=0;stepGravity();}
  draw();rafId=requestAnimationFrame(update);
}
function startMode(newMode){
  mode=newMode;
  seatCount=(newMode==='coop-host')?lobbyPlayers:2;
  if(newMode!=='coop-host'&&newMode!=='coop-guest'){mySeat=0;}
  matchNicks=Array.from({length:seatCount},(_,i)=>matchNicks[i]||('Игрок '+(i+1)));
  show('main-menu',false);
  show('game-container',true);
  show('mp-modal',false);show('settings-modal',false);show('leaders-modal',false);show('restart-modal',false);
  settingsFromGame=false;gameStarted=true;netLost=false;pendingRestart=null;
  applyLayout();
  setLbMode(isBattle()?'battle':(isCoop()?'coop':'single'));
  reset();
}
function exitToMenu(){
  gameStarted=false;
  if(rafId)cancelAnimationFrame(rafId);rafId=null;
  leaveRoom();
  mode='single';seatCount=2;mySeat=0;cfgKnown=false;pendingRestart=null;
  applyLayout();
  pieces=[null,null];drops=[null,null];next=[null,null];
  alive=[true,true];playerScores=[0,0];
  particles=[];trailParticles=[];lineFlashes=[];
  gameOver=false;isPaused=false;isBossActive=false;isBossPaused=false;
  shakeTime=0;if(gameContainer)gameContainer.style.transform='';
  show('game-container',false);show('restart-modal',false);
  syncBossModal();updatePauseBtn();updateModeUI();setLbMode('single');
  show('main-menu',true);fitMenu();draw();
}

/* ================= START ================= */
on('btn-play','click',()=>{
  const n=$('menu-nick');const nick=n?n.value.trim()||'Игрок':'Игрок';
  const p=$('player-nick');if(p)p.value=nick;
  try{localStorage.setItem('t8-nick',nick);}catch(e){}
  checkAdmin(nick);matchNicks=[nick,'Игрок 2'];
  startMode('single');toast('ИГРА НАЧАЛАСЬ!','good');
});
on('mp-start-local','click',()=>{
  if(channel)leaveRoom();
  const a=$('local-nick-1'),b=$('local-nick-2');
  const n1=a?a.value.trim()||'Игрок 1':'Игрок 1',n2=b?b.value.trim()||'Игрок 2':'Игрок 2';
  matchNicks=[n1,n2];
  startMode(selectedLocalMode==='battle'?'battle-local':'coop-local');
  toast(selectedLocalMode==='battle'?'БИТВА 1 НА 1 НАЧАЛАСЬ!':'КООП НАЧАЛСЯ!','good');
});

/* ================= ONLINE ================= */
function setMpStatus(text,kind){const n=$('mp-status');if(n){n.textContent=text;n.className='mp-status'+(kind?' '+kind:'');}}
function makeCode(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let out='';for(let i=0;i<4;i++)out+=A[Math.floor(Math.random()*A.length)];return out;}
function rosterRow(role,name,color,connected){return `<div class="roster-row${connected?'':' waiting'}" style="border-left-color:${color}"><span class="roster-role">${escapeHTML(role)}</span><span class="roster-name">${escapeHTML(name)}</span><span class="roster-state">${connected?'В СЕТИ':'ОЖИДАНИЕ...'}</span></div>`;}
function updateLobbyUI(){
  const c=$('mp-code');if(c)c.textContent=roomCode||'----';
  show('mp-online-setup',!roomCode);show('mp-room',!!roomCode);
  const canPick=myRole!=='guest';
  const oc=$('online-mode-coop'),ob=$('online-mode-battle');
  if(oc){oc.disabled=!canPick;oc.classList.toggle('active',selectedOnlineMode==='coop');}
  if(ob){ob.disabled=!canPick;ob.classList.toggle('active',selectedOnlineMode==='battle');}
  updateLpUI();
  const r=$('mp-roster');if(!r)return;
  if(!roomCode){r.innerHTML='';const st=$('mp-start-online');if(st){st.disabled=true;st.textContent='ЖДЁМ ИГРОКОВ...';}return;}
  const isHost=myRole==='host';
  let html='';
  if(isHost){
    html+=rosterRow('ХОСТ · S1',getNick()+' (ВЫ)',ownerColor(0),true);
    for(let s=1;s<seatCount;s++){
      const conn=!!guestsConnected[s-1];
      html+=rosterRow('S'+(s+1),conn?(guestNicks[s-1]||'Игрок'):'СЛОТ '+(s+1),ownerColor(s),conn);
    }
  }else{
    html+=rosterRow('ХОСТ · S1',partnerNick||'ХОСТ',ownerColor(0),partnerConnected);
    const guests=presenceGuests();
    for(let s=1;s<seatCount;s++){
      const g=guests[s-1];
      const isMe=!!g&&g.id===myId;
      const name=isMe?getNick()+' (ВЫ)':(g?(g.nick||'Игрок'):'СЛОТ '+(s+1));
      html+=rosterRow('S'+(s+1),name,ownerColor(s),!!g);
    }
  }
  r.innerHTML=html;
  const st=$('mp-start-online');
  if(st){st.disabled=!(isHost&&partnerConnected);st.textContent=isHost?(partnerConnected?'▶ НАЧАТЬ ИГРУ':'ЖДЁМ ИГРОКОВ...'):'ЖДЁМ СТАРТА ХОСТА...';}
}
/* Место гостя считается по presence, но отказ «лобби заполнено» возможен
   ТОЛЬКО после того, как хост прислал реальный размер лобби (cfg/start).
   Иначе третий игрок отваливался, пока у гостя ещё стояло значение 2. */
function recomputeMySeat(){
  if(!channel||myRole!=='guest')return;
  const guests=presenceGuests();
  const idx=guests.findIndex(m=>m.id===myId);
  if(idx>=0)mySeat=idx+1;
  if(cfgKnown&&mySeat>=seatCount){setMpStatus('ЛОББИ ЗАПОЛНЕНО','bad');leaveRoom();}
}
function joinChannel(){
  return new Promise(resolve=>{
    try{
      channel=db.realtime.channel('ttrizz-'+roomCode,{config:{broadcast:{self:false},presence:{key:myId}}});
      channel.on('presence',{event:'sync'},handlePresenceSync);
      channel.on('broadcast',{event:'state'},({payload})=>{if(myRole==='guest')applyNetState(payload);});
      channel.on('broadcast',{event:'fx'},({payload})=>{if(myRole==='guest')applyNetFx(payload);});
      channel.on('broadcast',{event:'cfg'},({payload})=>{
        if(myRole!=='guest'||!payload||!payload.n)return;
        seatCount=payload.n;lobbyPlayers=payload.n;cfgKnown=true;
        guestsConnected=Array.from({length:seatCount-1},(_,i)=>!!guestsConnected[i]);
        updateLpUI();recomputeMySeat();updateLobbyUI();updateModeUI();
      });
      channel.on('broadcast',{event:'cfg-req'},()=>{if(myRole==='host')broadcastCfg();});
      channel.on('broadcast',{event:'input'},({payload})=>{
        if(!payload||payload.from===myId)return;
        if(isGuest())return;
        if(!gameStarted||gameOver||isPaused||isBossPaused)return;
        const seat=payload.i|0;
        if(seat<1||seat>=seatCount)return;
        if(guestIds[seat-1]!==payload.from)return;
        if(typeof payload.seq==='number'&&payload.seq>0){
          if(payload.seq<=(lastSeqBySeat[seat]||0))return;
          lastSeqBySeat[seat]=payload.seq;
        }
        applyAction(seat,payload.a);sendState(true);
      });
      channel.on('broadcast',{event:'start'},({payload})=>{if(myRole==='guest')startAsGuest(payload);});
      channel.on('broadcast',{event:'restart-request'},({payload})=>{
        if(myRole==='guest'&&payload&&gameStarted)show('restart-modal',true);
      });
      channel.on('broadcast',{event:'restart-answer'},({payload})=>{
        if(myRole!=='host'||!payload||!pendingRestart)return;
        if(!payload.ok){pendingRestart=null;toast('ИГРОК ОТКАЗАЛСЯ НАЧИНАТЬ ЗАНОВО','bad');return;}
        pendingRestart.add(payload.from);
        const need=guestIds.filter((id,i)=>id&&guestsConnected[i]);
        if(need.every(id=>pendingRestart.has(id))){
          pendingRestart=null;
          toast('ВСЕ СОГЛАСНЫ — НАЧИНАЕМ ЗАНОВО!','good');
          reset();broadcastStart();
        }
      });
      channel.on('broadcast',{event:'full'},({payload})=>{if(myRole==='guest'&&payload&&payload.to===myId){setMpStatus('ЛОББИ УЖЕ ЗАНЯТО','bad');leaveRoom();}});
      channel.on('broadcast',{event:'bye'},({payload})=>{if(payload&&payload.from!==myId)handlePartnerLeft(payload.from);});
      channel.subscribe(status=>{
        if(status==='SUBSCRIBED'){
          channel.track({id:myId,role:myRole,nick:getNick(),ts:Date.now()});
          if(myRole==='host'){broadcastCfg();}
          else{try{channel.send({type:'broadcast',event:'cfg-req',payload:{from:myId}});}catch(e){}}
          setMpStatus(myRole==='host'?'ЛОББИ СОЗДАНО. ОТПРАВЬ КОД ДРУГУ.':'ПОДКЛЮЧЕНО. ЖДЁМ СТАРТА ХОСТА.','good');
          updateLobbyUI();resolve(true);
        }else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'){
          setMpStatus('НЕ УДАЛОСЬ ПОДКЛЮЧИТЬСЯ. ПРОВЕРЬ ИНТЕРНЕТ.','bad');leaveRoom();resolve(false);
        }
      });
    }catch(e){setMpStatus('ОШИБКА СОЕДИНЕНИЯ','bad');resolve(false);}
  });
}
function handlePresenceSync(){
  if(!channel)return;
  const metas=Object.values(channel.presenceState()).flat();
  const guests=metas.filter(m=>m.role==='guest').sort((a,b)=>a.ts-b.ts);
  const hosts=metas.filter(m=>m.role==='host').sort((a,b)=>a.ts-b.ts);
  if(myRole==='host'){
    guests.forEach((g,idx)=>{if(idx>=seatCount-1){try{channel.send({type:'broadcast',event:'full',payload:{to:g.id}});}catch(e){}}});
    const accepted=guests.slice(0,seatCount-1);
    guestIds=accepted.map(g=>g.id);
    guestNicks=accepted.map(g=>g.nick||'');
    guestsConnected=accepted.map(()=>true);
    while(guestsConnected.length<seatCount-1)guestsConnected.push(false);
    const was=partnerConnected;
    partnerConnected=accepted.length>0;
    partnerNick=guestNicks[0]||'';
    syncMatchNicks();
    broadcastCfg();
    if(gameStarted&&isOnline()&&!isGuest()){
      if(was&&!partnerConnected){for(let i=1;i<seats();i++){pieces[i]=null;drops[i]=null;next[i]=null;}isPaused=true;updatePauseBtn();toast('ИГРОКИ ОТКЛЮЧИЛИСЬ','bad');}
      if(!was&&partnerConnected){
        toast('ИГРОК ПОДКЛЮЧИЛСЯ','good');
        for(let i=1;i<seats();i++)if(guestsConnected[i-1])alive[i]=true;
        boardDirty=true;
        for(let i=1;i<seats();i++)if(guestsConnected[i-1]&&!pieces[i])spawnPiece(i);
        isPaused=false;updatePauseBtn();
      }
      sendState(true);
    }
  }else{
    const host=hosts[0]||null;
    const was=partnerConnected;
    partnerConnected=!!host;partnerNick=host?host.nick:'';
    recomputeMySeat();
    syncMatchNicks();
    if(gameStarted&&isGuest()&&was&&!partnerConnected){netLost=true;toast('ХОСТ ОТКЛЮЧИЛСЯ','bad');}
  }
  updateLobbyUI();updateModeUI();
}
function handlePartnerLeft(leftId){
  if(leftId){
    const idx=guestIds.indexOf(leftId);
    if(idx>=0){guestIds[idx]=null;guestNicks[idx]='';guestsConnected[idx]=false;}
  }
  partnerConnected=guestIds.some((id,i)=>id&&guestsConnected[i]);
  partnerNick=guestNicks.find(n=>n)||'';
  if(!leftId){partnerConnected=false;partnerNick='';}
  if(isOnline()&&!isGuest()&&gameStarted){
    for(let i=1;i<seats();i++){if(!guestsConnected[i-1]){pieces[i]=null;drops[i]=null;next[i]=null;}}
    if(!partnerConnected){isPaused=true;updatePauseBtn();}
    sendState(true);
  }
  if(isGuest()&&!partnerConnected)netLost=true;
  toast('ИГРОК ВЫШЕЛ ИЗ ЛОББИ','bad');updateLobbyUI();updateModeUI();
}
function leaveRoom(){
  if(channel){
    try{channel.send({type:'broadcast',event:'bye',payload:{from:myId}});}catch(e){}
    try{channel.unsubscribe();}catch(e){}
    try{db.realtime.removeChannel(channel);}catch(e){}
    channel=null;
  }
  partnerConnected=false;partnerNick='';roomCode='';myRole=null;netLost=false;lastStateSeq=0;
  guestIds=[];guestNicks=[];guestsConnected=[];mySeat=0;cfgKnown=false;pendingRestart=null;
  show('restart-modal',false);
  updateLobbyUI();
}
on('mp-create','click',async()=>{if(!db)return setMpStatus('ОНЛАЙН НЕДОСТУПЕН: СЕРВЕР НЕ ПОДКЛЮЧЁН','bad');if(channel)leaveRoom();myRole='host';mySeat=0;cfgKnown=true;seatCount=selectedOnlineMode==='coop'?lobbyPlayers:2;roomCode=makeCode();setMpStatus('СОЗДАЁМ ЛОББИ...','warn');updateLobbyUI();await joinChannel();});
on('mp-join','click',async()=>{if(!db)return setMpStatus('ОНЛАЙН НЕДОСТУПЕН: СЕРВЕР НЕ ПОДКЛЮЧЁН','bad');const inp=$('mp-code-input');const code=inp?inp.value.trim().toUpperCase():'';if(code.length!==4)return setMpStatus('ВВЕДИ 4 СИМВОЛА КОДА','warn');if(channel)leaveRoom();myRole='guest';cfgKnown=false;roomCode=code;setMpStatus('ПОДКЛЮЧАЕМСЯ...','warn');updateLobbyUI();await joinChannel();});
on('mp-code-input','input',e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'');});
on('mp-code-input','keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=$('mp-join');if(b)b.click();}});
async function copyText(text,okMsg){
  try{await navigator.clipboard.writeText(text);toast(okMsg,'good');}
  catch(e){
    const ta=document.createElement('textarea');ta.value=text;ta.style.position='fixed';ta.style.opacity='0';
    document.body.appendChild(ta);ta.select();
    try{document.execCommand('copy');toast(okMsg,'good');}catch(err){toast('НЕ УДАЛОСЬ СКОПИРОВАТЬ','bad');}
    ta.remove();
  }
}
on('mp-copy-code','click',()=>copyText(roomCode,'КОД СКОПИРОВАН'));
on('mp-copy-link','click',()=>copyText(location.href.split('#')[0]+'#room='+roomCode,'ССЫЛКА СКОПИРОВАНА'));
on('mp-leave','click',()=>{leaveRoom();setMpStatus('ТЫ ВЫШЕЛ ИЗ ЛОББИ','warn');});
on('mp-exit','click',()=>{exitToMenu();toast('ТЫ ВЫШЕЛ ИЗ ЛОББИ','warn');});
on('mp-start-online','click',()=>{
  if(myRole!=='host'||!partnerConnected)return;
  seatCount=selectedOnlineMode==='coop'?lobbyPlayers:2;
  matchNicks=Array.from({length:seatCount},(_,i)=>i===0?getNick():(guestNicks[i-1]||('Игрок '+(i+1))));
  startMode(selectedOnlineMode==='battle'?'battle-host':'coop-host');
  broadcastStart();toast('МАТЧ НАЧАЛСЯ!','good');
});
function broadcastStart(){
  if(!channel||!isOnline()||isGuest())return;
  boardDirty=true;stateSeq++;
  try{channel.send({type:'broadcast',event:'start',payload:buildNetState(true)});}catch(e){}
  boardDirty=false;
}
function startAsGuest(payload){
  mode=roleModeFromState(payload.md);
  if(payload.seats)seatCount=payload.seats;
  lobbyPlayers=seatCount;cfgKnown=true;
  lastStateSeq=-1;stateSeq=0;
  matchNicks=Array.from({length:seatCount},(_,i)=>'Игрок '+(i+1));
  recomputeMySeat();
  if(payload.mn)matchNicks=payload.mn;
  applyLayout();
  show('main-menu',false);show('game-container',true);show('mp-modal',false);show('restart-modal',false);
  gameStarted=true;netLost=false;scoreSubmitted=false;pendingRestart=null;
  particles=[];trailParticles=[];lineFlashes=[];
  alive=newSeatArray(true);playerScores=newSeatArray(0);guestInputSeq=0;
  applyNetState(payload);syncMatchNicks();
  setLbMode(isBattle()?'battle':'coop');
  updateLpUI();updateModeUI();startLoop();
  toast('МАТЧ НАЧАЛСЯ! ТЫ — ИГРОК '+(mySeat+1),'good');
}
function buildNetState(includeBoard){
  const st={
    sq:stateSeq,md:mode,seats:seatCount,
    p:pieces.map(p=>p?{t:p.type,m:p.matrix,x:p.x,y:p.y}:null),
    d:drops.map(d=>d?{t:d.type,m:d.matrix,x:d.x,y:d.y,s:d.startY,o:d.animOffset}:null),
    n:next.map(n=>n?{t:n.type,m:n.matrix}:null),
    al:alive.map(a=>a?1:0),
    ps:playerScores,
    sc:score,scs:scores,ln:lines,lv:level,
    di:Math.round(dropInterval||speedSettings.start),
    bt:Math.round(battleTime),
    be:battleEnded?1:0,bw:battleWinner,
    bh:bossHP,ba:isBossActive?1:0,bp:isBossPaused?1:0,btarget:bossScoreTarget,
    go:gameOver?1:0,pa:isPaused?1:0,h:hue,mn:matchNicks,ips:lastSeqBySeat
  };
  if(includeBoard)st.b=boards.map(b=>b.map(r=>r.map(t=>t?(CELL_CHARS[t]||'B'):'.').join('')));
  return st;
}
function sendState(force){
  if(!isOnline()||isGuest()||!channel)return;
  const now=performance.now();
  if(!force&&now-lastNetSend<20)return;
  lastNetSend=now;stateSeq++;
  const includeBoard=boardDirty;
  const payload=buildNetState(includeBoard);
  try{channel.send({type:'broadcast',event:'state',payload});if(includeBoard)boardDirty=false;}catch(e){}
}
function sendFx(payload){if(!isOnline()||isGuest()||!channel)return;try{channel.send({type:'broadcast',event:'fx',payload});}catch(e){}}
function sendInputMsg(i,a,seq){if(!channel)return;try{channel.send({type:'broadcast',event:'input',payload:{from:myId,i,a,seq:seq||0}});}catch(e){}}
function applyNetState(s){
  if(!s||!s.p)return;
  if(typeof s.sq==='number'){if(s.sq<=lastStateSeq)return;lastStateSeq=s.sq;}
  const newMode=roleModeFromState(s.md);
  const newSeats=s.seats||s.p.length||2;
  if(newSeats!==seatCount){seatCount=newSeats;lobbyPlayers=newSeats;cfgKnown=true;updateLpUI();}
  const wantCols=isCoop()?(isOnline()?coopColsFor(seatCount):COOP_COLS):(isBattle()?BATTLE_COLS:SINGLE_COLS);
  if(newMode!==mode){mode=newMode;applyLayout();}
  else if(!boards.length||boards[0][0].length!==wantCols){applyLayout();}
  if(s.b)boards=s.b.map(rows=>rows.map(r=>r.split('').map(ch=>CHAR_CELLS[ch]||null)));
  pieces=s.p.map((o,idx)=>o?{type:o.t,matrix:o.m,x:o.x,y:o.y,owner:idx}:null);
  drops=s.d.map((o,idx)=>o?{type:o.t,matrix:o.m,x:o.x,y:o.y,startY:o.s,animOffset:o.o,owner:idx}:null);
  next=s.n.map(o=>o?{type:o.t,matrix:o.m,x:0,y:0}:null);
  alive=s.al?s.al.map(v=>!!v):newSeatArray(true);
  playerScores=(s.ps&&s.ps.length===seatCount)?s.ps.slice():newSeatArray(0);
  score=s.sc;scores=s.scs||[0,0];lines=s.ln;level=s.lv;dropInterval=s.di;
  if(typeof s.bt==='number')battleTime=s.bt;
  hue=s.h;
  battleEnded=!!s.be;battleWinner=s.bw;
  bossHP=s.bh;bossScoreTarget=s.btarget;
  isBossActive=!!s.ba;isBossPaused=!!s.bp;isPaused=!!s.pa;
  if(s.mn)matchNicks=s.mn;
  const wasOver=gameOver;gameOver=!!s.go;
  if(gameOver&&!wasOver&&!scoreSubmitted)scoreSubmitted=true;
  if(!gameOver)scoreSubmitted=false;
  lastStateAt=performance.now();
  if(netLost){netLost=false;updateModeUI();}
  updateUI();updateBossUI();syncBossModal();updatePauseBtn();updateBattleHud();drawNext();
}
function applyNetFx(f){
  if(!f)return;
  if(f.t==='clear'){(f.rows||[]).forEach(r=>createLineExplosion(r.y,r.c.split('').map(ch=>CHAR_CELLS[ch]||null),f.bi||0));addShake(f.s||4,200);}
  else if(f.t==='land'){createParticles({type:f.p.t,matrix:f.p.m,x:f.p.x,y:f.p.y,owner:f.o||0});addShake(5,170);}
  else if(f.t==='boss')addShake(7,350);
  else if(f.t==='win')addShake(9,450);
}

/* ================= INPUT ================= */
document.addEventListener('keydown',e=>{
  const ae=document.activeElement;
  if(ae&&(ae.tagName==='INPUT'||ae.tagName==='TEXTAREA'))return;
  if(anyModalOpen()){
    if(e.code==='Escape'){e.preventDefault();if(isOpen('settings-modal'))closeSettings();else if(isOpen('leaders-modal'))closeLeaders();else if(isOpen('mp-modal'))closeMp();else if(isOpen('restart-modal'))answerRestart(false);}
    return;
  }
  if(isOpen('main-menu'))return;
  if(!gameStarted)return;
  if(e.code==='KeyP'||e.code==='Escape'){e.preventDefault();togglePause();return;}
  if(gameOver)return;
  if(e.code==='Digit6'||e.code==='Digit7'){
    secretCodeBuffer+=e.code==='Digit6'?'6':'7';
    if(secretCodeBuffer.includes('67')){secretShapeActive=true;secretCodeBuffer='';toast('СЕКРЕТНАЯ ФИГУРА АКТИВИРОВАНА');}
    if(secretCodeBuffer.length>5)secretCodeBuffer='';
  }else secretCodeBuffer='';
  let target=-1,action=null;
  if(mode==='single'){action=P1_MAP[e.code]||P2_MAP[e.code]||SINGLE_EXTRA_DROP[e.code]||null;target=0;}
  else if(mode==='coop-local'||mode==='battle-local'){
    if(P1_MAP[e.code]){target=0;action=P1_MAP[e.code];}
    else if(P2_MAP[e.code]){target=1;action=P2_MAP[e.code];}
  }
  else if(isGuest()){action=P1_MAP[e.code]||P2_MAP[e.code]||null;target=mySeat;}
  else if(isOnline()){action=P1_MAP[e.code]||P2_MAP[e.code]||null;target=0;}
  if(!action)return;
  e.preventDefault();
  if(e.repeat&&action==='drop')return;
  doInput(target,action);
});
function bindPad(id,getPlayer,action,repeatable){
  const el=$(id);if(!el)return;
  let delayTimer=null,repeatTimer=null;
  const fire=()=>{const p=getPlayer();if(p<0)return;doInput(p,action);};
  const stop=()=>{clearTimeout(delayTimer);clearInterval(repeatTimer);delayTimer=null;repeatTimer=null;};
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.blur();fire();if(repeatable)delayTimer=setTimeout(()=>{repeatTimer=setInterval(fire,80);},200);});
  ['pointerup','pointercancel','pointerleave'].forEach(ev=>el.addEventListener(ev,stop));
  el.addEventListener('contextmenu',e=>e.preventDefault());
}
const singleTarget=()=>0,padOneTarget=()=>(isOnline()&&isGuest())?-1:0,padTwoTarget=()=>(isOnline()&&!isGuest())?-1:1;
bindPad('mob-left',singleTarget,'left',true);bindPad('mob-right',singleTarget,'right',true);bindPad('mob-down',singleTarget,'down',true);bindPad('mob-rotate',singleTarget,'rotate',false);bindPad('mob-drop',singleTarget,'drop',false);
bindPad('m1-left',padOneTarget,'left',true);bindPad('m1-right',padOneTarget,'right',true);bindPad('m1-down',padOneTarget,'down',true);bindPad('m1-rotate',padOneTarget,'rotate',false);bindPad('m1-drop',padOneTarget,'drop',false);
bindPad('m2-left',padTwoTarget,'left',true);bindPad('m2-right',padTwoTarget,'right',true);bindPad('m2-down',padTwoTarget,'down',true);bindPad('m2-rotate',padTwoTarget,'rotate',false);bindPad('m2-drop',padTwoTarget,'drop',false);

/* ================= INIT ================= */
const BOSS_SPRITE=["#..........#","##........##",".##......##.",".##########.","############","##oo####oo##","##oo####oo##","############",".###oooo###.",".##########.","..#.#..#.#.."];
function bossSpriteSVG(px){
  let r='';
  BOSS_SPRITE.forEach((row,y)=>{for(let x=0;x<row.length;x++){const c=row[x];if(c==='#')r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${PIECE_COLORS.BOSS}"/>`;else if(c==='o')r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="var(--text)"/>`;}});
  return `<svg width="${12*px}" height="${11*px}" viewBox="0 0 12 11" shape-rendering="crispEdges">${r}</svg>`;
}
function refreshBossSprite(){const bs=$('boss-sprite');if(bs)bs.innerHTML=bossSpriteSVG(8);}
try{
  loadSettings();
  applyUIColors();
  applyFlags();
  applyTrip();
  buildThemePresets();
  buildUIColorsPanel();
  buildColorsPanel();
  refreshBossSprite();
  updateSpeedUI();
  const so=$('set-ui-opacity');if(so)so.value=uiOpacity;
  const vo=$('val-ui-opacity');if(vo)vo.textContent=uiOpacity;
  const ub=$('use-bg-in-board');if(ub)ub.checked=useBgInBoard;
  const ss=$('set-shake-intensity');if(ss)ss.value=shakeIntensity;
  const vs=$('val-shake');if(vs)vs.textContent=shakeIntensity;
  updateBgStatus();
  updateLpUI();
  applyLayout();
  updatePauseBtn();
  updateModeUI();
  updateLobbyUI();
  syncBossModal();
  fitBoard();
  fitMenu();
  draw();
  setLbMode('single');
  if(!db)setMpStatus('ОНЛАЙН НЕДОСТУПЕН: SUPABASE НЕ ЗАГРУЗИЛСЯ. ЛОКАЛЬНЫЙ МУЛЬТИПЛЕЕР РАБОТАЕТ.','bad');
  const hashMatch=location.hash.match(/room=([A-Za-z0-9]{4})/);
  if(hashMatch){openMp();const t=$('mp-tab-online');if(t)t.click();const inp=$('mp-code-input');if(inp)inp.value=hashMatch[1].toUpperCase();setMpStatus('КОД ИЗ ССЫЛКИ ПОДСТАВЛЕН — НАЖМИ «ВОЙТИ»','warn');}
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{fitMenu();fitBoard();draw();drawNext();});
}catch(e){console.error(e);}