(()=>{
'use strict';
const $=id=>document.getElementById(id),today=()=>new Date().toLocaleDateString('en-GB');
const DEFAULT=[['Lane',true],['George',false],['Ginge',false],['Louie',false],['Tommo',false],['Oz',false],['Rex',false]];
const defaultRoster=()=>DEFAULT.map((x,i)=>({id:'core-'+i,name:x[0],gk:x[1]}));
let data={roster:defaultRoster(),history:[]};
try{
  const raw=window.localStorage.getItem('palmeiras-matchday-v1');
  const old=raw?JSON.parse(raw):null;
  if(old&&Array.isArray(old.roster)){
    const valid=old.roster.filter(p=>p&&typeof p==='object'&&p.name);
    const byName=new Map(valid.map(p=>[String(p.name).trim().toLowerCase(),p]));
    const core=DEFAULT.map((d,i)=>{
      const found=byName.get(d[0].toLowerCase());
      return found?{...found,id:String(found.id||('core-'+i)),name:d[0],gk:d[1]}:{id:'core-'+i,name:d[0],gk:d[1]};
    });
    const extras=valid.filter(p=>!DEFAULT.some(d=>d[0].toLowerCase()===String(p.name).trim().toLowerCase()))
      .map((p,i)=>({...p,id:String(p.id||('extra-'+i)),gk:false}));
    data.roster=[...core,...extras];
  }
  data.history=old&&Array.isArray(old.history)?old.history:[];
}catch(err){data={roster:defaultRoster(),history:[]};}
const goalkeeperId=()=>m?.keeperId||startingKeeperId;
let format=2,startingKeeperId=data.roster.find(p=>p.name==='Lane')?.id||data.roster[0]?.id,starters=data.roster.filter(p=>p.id!==startingKeeperId).slice(0,4).map(p=>p.id),m=null,interval=null,modalAction=null;
const save=()=>{
  // If storage is full, drop the oldest saved previews (they can be rebuilt) and retry.
  for(;;){
    try{localStorage.setItem('palmeiras-matchday-v1',JSON.stringify(data));return}
    catch(e){
      const old=[...data.history].reverse().find(h=>h.graphicData);
      if(!old){alert('Could not save data. Please check iPhone storage settings.');return}
      delete old.graphicData;delete old.graphicUpdatedAt;
    }
  }
};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const person=id=>data.roster.find(p=>String(p.id)===String(id)),pname=id=>m?.playerNames?.[String(id)]||person(id)?.name||'Unknown';
const historyName=(fixture,id)=>fixture?.playerNames?.[String(id)]||data.roster.find(p=>String(p.id)===String(id))?.name||'Unknown';
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const periodCount=()=>m.format,periodLength=()=>2400/periodCount();
function showModal(title,html){$('modal-title').textContent=title;$('modal-body').innerHTML=html;$('modal').classList.remove('hidden')}
function closeModal(){document.activeElement?.blur();$('modal').classList.add('hidden')}
$('close-modal').onclick=closeModal;
function renderStarting(){
  const available=data.roster;
  if(!available.some(p=>p.id===startingKeeperId))startingKeeperId=available.find(p=>p.name==='Lane')?.id||available[0]?.id;
  starters=starters.filter(id=>available.some(p=>p.id===id)&&id!==startingKeeperId);
  $('starting-keeper').innerHTML=available.map(p=>`<button class="player ${startingKeeperId===p.id?'on':''}" data-keeper="${p.id}">${startingKeeperId===p.id?'🧤 ':''}${esc(p.name)}</button>`).join('');
  $('starting-keeper').querySelectorAll('[data-keeper]').forEach(b=>b.onclick=()=>{const next=b.dataset.keeper;if(next===startingKeeperId)return;const oldKeeper=startingKeeperId;startingKeeperId=next;starters=starters.filter(id=>id!==next);if(starters.length<4&&oldKeeper!==next)starters.push(oldKeeper);renderStarting()});
  const fielders=available.filter(p=>p.id!==startingKeeperId);
  $('starting').innerHTML=fielders.map(p=>`<button class="player ${starters.includes(p.id)?'on':''}" data-start="${p.id}">${esc(p.name)}</button>`).join('')||'<div class="tiny">Add players in Squad to complete your lineup.</div>';
  $('starting').querySelectorAll('[data-start]').forEach(b=>b.onclick=()=>{let id=b.dataset.start;if(starters.includes(id))starters=starters.filter(x=>x!==id);else if(starters.length<4)starters.push(id);renderStarting()});
}
document.querySelectorAll('.format').forEach(b=>b.onclick=()=>{format=+b.dataset.format;document.querySelectorAll('.format').forEach(x=>x.classList.toggle('primary',x===b))});
$('kickoff').onclick=()=>{document.activeElement?.blur();if(starters.length!==4||!startingKeeperId||starters.includes(startingKeeperId)){renderStarting();return alert('Choose one goalkeeper and exactly four outfield starters.');}m={opponent:$('opponent').value.trim()||'Opposition',date:$('match-date').value||today(),kickoff:$('kickoff-time').value||'',format,period:1,periodElapsed:0,periodEnded:false,totalElapsed:0,running:false,lastTick:null,seconds:Object.fromEntries(data.roster.map(p=>[p.id,0])),playerNames:Object.fromEntries(data.roster.map(p=>[String(p.id),p.name])),matchId:'palmeiras-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),keeperId:startingKeeperId,active:[startingKeeperId,...starters],score:0,against:0,events:[],status:'live',potm:null};$('setup').classList.add('hidden');$('live').classList.remove('hidden');renderLive();};
function flushClock(){if(!m?.running||!m.lastTick)return;let now=Date.now(),delta=Math.max(0,(now-m.lastTick)/1000);m.periodElapsed+=delta;m.totalElapsed+=delta;m.active.forEach(id=>m.seconds[id]=(m.seconds[id]||0)+delta);m.lastTick=now;
  // The coach controls every period whistle. Never auto-stop or clamp the clock:
  // period time may run over, while total elapsed and each player's time keep accumulating.
}
function renderLive(){if(!m)return;flushClock();saveLive();$('score-opponent').textContent=m.opponent.toUpperCase();$('score-for').textContent=m.score;$('score-against').textContent=m.against;$('clock').textContent=mmss(m.periodElapsed);$('period-label').textContent=m.format===2?(m.period===1?'FIRST HALF':'SECOND HALF'):['','FIRST QUARTER','SECOND QUARTER','THIRD QUARTER','FOURTH QUARTER'][m.period];$('match-state').textContent=m.status==='ended'?'FULL TIME':m.running?'LIVE':'PAUSED';$('clock-btn').textContent=m.running?'Ⅱ PAUSE':'▶ START CLOCK';$('clock-btn').disabled=m.status==='ended';$('next-period').classList.toggle('hidden',m.running||m.status==='ended'||!m.periodEnded);$('end-period').classList.toggle('hidden',m.status==='ended'||!!m.periodEnded);$('end-period').textContent=m.format===2?(m.period===1?'END FIRST HALF':'END FULL TIME'):['','END Q1','END HALF TIME','END Q3','END FULL TIME'][m.period];$('on-pitch').innerHTML=m.active.map(id=>`<div class="player on">${id===m.keeperId?'🧤 ':''}${esc(pname(id))}</div>`).join('');$('live-playing-time').innerHTML=data.roster.map(p=>`<div class="row event"><span>${p.id===m.keeperId?'🧤 ':''}${esc(p.name)}${m.active.includes(p.id)?' <span class="goldtext">• ON PITCH</span>':''}</span><b>${mmss(m.seconds[p.id]||0)}</b></div>`).join('');$('events').innerHTML=m.events.length?m.events.slice().reverse().map(e=>`<div class="event"><b>${esc(e.label)}</b><div class="muted">${mmss(e.time)} • ${esc(e.detail||'')}</div></div>`).join(''):'No events yet.';$('finish-box').classList.toggle('hidden',m.status!=='ended');if(m.status==='ended'){$('potm').innerHTML=data.roster.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}}
function startPause(){if(m.status==='ended')return;if(m.running){flushClock();m.running=false;m.lastTick=null;clearInterval(interval);interval=null}else{m.running=true;m.lastTick=Date.now();interval=setInterval(()=>{renderLive()},250)}renderLive()}
$('clock-btn').onclick=startPause;
$('end-period').onclick=()=>{if(!m||m.status==='ended'||m.periodEnded)return;flushClock();m.running=false;m.lastTick=null;clearInterval(interval);interval=null;m.periodEnded=true;if(m.period===periodCount())m.status='ended';renderLive()};
$('next-period').onclick=()=>{flushClock();const periodReady=!!m.periodEnded;if(m.period<periodCount()&&periodReady){m.period++;m.periodElapsed=0;m.periodEnded=false;m.running=false;m.lastTick=null;renderLive()}};
document.addEventListener('visibilitychange',()=>{if(m?.running){flushClock();renderLive()}});
function addEvent(e){m.events.push({...e,time:m.totalElapsed,period:m.period});renderLive()}
function goalModal(forUs){if(forUs){const fielders=[...m.active.filter(id=>id!==goalkeeperId()),goalkeeperId()];const buttons=fielders.map(id=>`<button class="player" data-scorer="${id}">${esc(pname(id))}</button>`).join('');showModal('PALMEIRAS GOAL',`<p class="tiny">Tap the scorer, or choose own goal.</p><div class="players"><button class="player" data-scorer="OWN">OWN GOAL</button>${buttons}</div><div id="assist-step" class="hidden" style="margin-top:18px"><div class="title">WHO PROVIDED THE ASSIST?</div><p class="tiny">Tap a player or None.</p><div class="players">${fielders.map(id=>`<button class="player" data-assist="${id}">${esc(pname(id))}</button>`).join('')}<button class="player" data-assist="NONE">NONE</button></div></div>`);$('modal-body').querySelectorAll('[data-scorer]').forEach(b=>b.onclick=()=>{modalAction={scorer:b.dataset.scorer,ownGoal:b.dataset.scorer==='OWN'};$('assist-step').classList.remove('hidden');$('modal-body').querySelectorAll('[data-scorer]').forEach(x=>x.disabled=true)});$('modal-body').querySelectorAll('[data-assist]').forEach(b=>b.onclick=()=>{if(!modalAction)return;let assister=b.dataset.assist==='NONE'?null:b.dataset.assist;m.score++;addEvent({type:'for',scorer:modalAction.ownGoal?null:modalAction.scorer,assister,ownGoal:modalAction.ownGoal,label:modalAction.ownGoal?'PALMEIRAS GOAL – OPPOSITION OWN GOAL':'PALMEIRAS GOAL – '+pname(modalAction.scorer),detail:assister?'Assist: '+pname(assister):'No assist'});modalAction=null;closeModal()})}else{showModal('OPPOSITION GOAL',`<p class="tiny">Record an opposition goal, or a Palmeiras own goal conceded.</p><label class="tiny">OPPOSITION SCORER (OPTIONAL)</label><input id="opp-scorer" class="field" placeholder="Opponent player name"><button id="opp-goal-confirm" class="btn red full">CONFIRM OPPOSITION GOAL</button><button id="palmeiras-og-confirm" class="btn full" style="margin-top:8px">PALMEIRAS OWN GOAL CONCEDED</button>`);$('opp-goal-confirm').onclick=()=>{let scorer=$('opp-scorer').value.trim();m.against++;addEvent({type:'against',label:'OPPOSITION GOAL'+(scorer?' – '+scorer:''),detail:'Opponent scorer recorded'});closeModal()};$('palmeiras-og-confirm').onclick=()=>{m.against++;addEvent({type:'against',label:'OPPOSITION GOAL – PALMEIRAS OWN GOAL',detail:'Own goal conceded'});closeModal()}}}
$('goal-for').onclick=()=>goalModal(true);$('goal-against').onclick=()=>goalModal(false);
$('subs').onclick=()=>{
  let count=2,offs=[],ons=[];
  const draw=()=>{
    const activePlayers=[...m.active];
    const bench=data.roster.filter(p=>!m.active.includes(p.id));
    const valid=offs.length===count&&ons.length===count;
    showModal('SUBSTITUTIONS',`
      <p class="tiny">Double substitution is selected by default. Choose the player(s) coming OFF, then the same number coming ON. If the goalkeeper comes off, the paired incoming player takes over in goal.</p>
      <div class="twocol" style="margin:10px 0 16px">
        <button class="btn ${count===1?'primary':''}" id="sub-single">SINGLE SUB</button>
        <button class="btn ${count===2?'primary':''}" id="sub-double" ${activePlayers.length<2||bench.length<2?'disabled':''}>DOUBLE SUB</button>
      </div>
      <b>COMING OFF (${offs.length}/${count})</b>
      <div class="players" style="margin:8px 0 15px">${activePlayers.map(id=>`<button class="player ${offs.includes(id)?'sel':''}" data-off="${id}">${id===m.keeperId?'🧤 ':''}${esc(pname(id))}</button>`).join('')}</div>
      <b>COMING ON (${ons.length}/${count})</b>
      <div class="players" style="margin:8px 0 15px">${bench.map(p=>`<button class="player ${ons.includes(p.id)?'sel':''}" data-on="${p.id}">${esc(p.name)}</button>`).join('')||'<span class="tiny">No available substitutes.</span>'}</div>
      <button id="confirm-sub" class="btn primary full" ${!valid?'disabled':''}>CONFIRM ${count===2?'DOUBLE':'SINGLE'} SUBSTITUTION</button>`);
    $('sub-single').onclick=()=>{count=1;offs=[];ons=[];draw()};
    $('sub-double').onclick=()=>{count=2;offs=[];ons=[];draw()};
    $('modal-body').querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.off;offs=offs.includes(id)?offs.filter(x=>x!==id):offs.length<count?[...offs,id]:offs;draw();
    });
    $('modal-body').querySelectorAll('[data-on]').forEach(b=>b.onclick=()=>{
      const id=b.dataset.on;ons=ons.includes(id)?ons.filter(x=>x!==id):ons.length<count?[...ons,id]:ons;draw();
    });
    $('confirm-sub').onclick=()=>{
      if(offs.length!==count||ons.length!==count||new Set(offs).size!==count||new Set(ons).size!==count)return;
      const before=[...m.active],oldKeeper=m.keeperId;
      const after=m.active.map(id=>{const i=offs.indexOf(id);return i<0?id:ons[i]});
      if(after.length!==5||new Set(after).size!==5)return alert('Invalid substitution selection. Please try again.');
      const keeperOffIndex=offs.indexOf(oldKeeper);
      if(keeperOffIndex>=0)m.keeperId=ons[keeperOffIndex];
      m.active=after;
      const pairs=offs.map((id,i)=>`${pname(id)} OFF, ${pname(ons[i])} ON${id===oldKeeper?' (GOALKEEPER CHANGE)':''}`);
      addEvent({type:'sub',count,label:`${count===2?'DOUBLE':'SINGLE'} SUBSTITUTION: ${pairs.join(' • ')}`,detail:pairs.join(' | '),before,after:[...after],beforeKeeper:oldKeeper,afterKeeper:m.keeperId,changes:offs.map((id,i)=>({off:id,on:ons[i]}))});
      closeModal();
    };
  };
  draw();
};
$('undo').onclick=()=>{if(!m.events.length)return;let e=m.events.pop();if(e.type==='for')m.score=Math.max(0,m.score-1);if(e.type==='against')m.against=Math.max(0,m.against-1);if(e.type==='sub'){m.active=e.before;m.keeperId=e.beforeKeeper||m.keeperId;}renderLive()};
$('complete').onclick=async()=>{if(!m||m.status==='completed')return;try{m.potm=$('potm').value||data.roster[0]?.id||null;m.status='completed';m.running=false;clearInterval(interval);interval=null;data.history.unshift(JSON.parse(JSON.stringify(m)));save();if(data.history[0]?.matchId===m.matchId)clearLive();$('live').classList.add('hidden');$('postmatch').classList.remove('hidden');$('final-score').textContent=m.score+' – '+m.against;$('final-opponent').textContent='vs '+m.opponent+' • '+m.date;$('final-potm').textContent=pname(m.potm);try{await drawPoster();storeHistoryGraphic(0)}catch(err){console.error('Poster render failed',err);await drawPosterFallback();storeHistoryGraphic(0)}save();renderHistory()}catch(err){console.error('Complete match failed',err);save();alert('The match was saved if possible, but the summary screen failed. Your match is still in History. Please reload the app.')}};
// ---- Full-time match graphic (Palmeiras v7) ----
const HEAD='"PalmeirasDisplay","Avenir Next Condensed","Arial Narrow",sans-serif';
const BODY='"Avenir Next Condensed","Roboto Condensed","Arial Narrow",Arial,sans-serif';
let assetsPromise=null;
// Load the badge and headline font once; the graphic still draws if either fails.
function loadAssets(){
  if(assetsPromise)return assetsPromise;
  const badge=new Promise(resolve=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(null);img.src='palmeiras-badge.jpg'});
  const font=window.FontFace?new FontFace('PalmeirasDisplay','url(anton.ttf)').load().then(f=>{document.fonts.add(f);return true}).catch(()=>false):Promise.resolve(false);
  return assetsPromise=Promise.all([badge,font]).then(([img,ok])=>{if(!img||!ok)assetsPromise=null;return img});
}
async function drawPoster(){
  const match=m,badge=await loadAssets();
  if(match!==m)return;
  const goals=match.events.filter(e=>e.type==='for'),stats=new Map();
  const stat=id=>{const k=String(id);if(!stats.has(k))stats.set(k,{id:k,name:pname(k),goals:0,assists:0});return stats.get(k)};
  goals.forEach(e=>{if(e.scorer)stat(e.scorer).goals++;if(e.assister)stat(e.assister).assists++});
  const entries=[...stats.values()].sort((a,b)=>b.goals-a.goals||b.assists-a.assists||a.name.localeCompare(b.name));

  // Height grows with the list, so every contributor is always shown.
  const W=1080,n=entries.length,rowH=n>8?70:80,listTop=1056;
  const listH=Math.max(n*rowH,120);
  const H=Math.max(1350,listTop+listH+110);
  const c=$('poster'),x=c.getContext('2d');
  c.width=W;c.height=H;

  const GOLD='#d9b45b',GOLD_LIGHT='#f7e3a1',GOLD_DARK='#9c7427',RED='#d5102f',WHITE='#fff',INK='#0b090b';
  const path=pts=>{x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.closePath()};
  const shape=(pts,fill,stroke,width=3)=>{path(pts);if(fill){x.fillStyle=fill;x.fill()}if(stroke){x.strokeStyle=stroke;x.lineWidth=width;x.stroke()}};
  const cut=(l,t,w,h,k)=>[[l+k,t],[l+w,t],[l+w,t+h-k],[l+w-k,t+h],[l,t+h],[l,t+k]];
  const gradient=(x0,y0,x1,y1,...cols)=>{const g=x.createLinearGradient(x0,y0,x1,y1);cols.forEach((col,i)=>g.addColorStop(i/(cols.length-1),col));return g};
  const goldFill=(x0,x1)=>gradient(x0,0,x1,0,GOLD_DARK,GOLD_LIGHT,GOLD);
  // Text that shrinks to fit, then truncates as a last resort.
  const text=(value,px,py,{size,max=900,min=18,font=HEAD,weight='400',color=WHITE,align='left',italic=false,space=0}={})=>{
    let t=String(value??''),s=size;
    x.save();
    const set=()=>{x.font=`${weight} ${s}px ${font}`;if('letterSpacing' in x)x.letterSpacing=space+'px'};
    set();
    while(s>min&&x.measureText(t).width>max){s-=2;set()}
    if(x.measureText(t).width>max){while(t.length>1&&x.measureText(t+'…').width>max)t=t.slice(0,-1);t+='…'}
    x.fillStyle=color;x.textAlign=align;x.textBaseline='alphabetic';
    x.translate(px,py);if(italic)x.transform(1,0,-0.16,1,0,0);
    x.fillText(t,0,0);x.restore();
  };

  // Background: kit stripes, floodlight glow and angled light streaks.
  x.fillStyle='#09080a';x.fillRect(0,0,W,H);
  x.fillStyle='#1b070c';for(let i=90;i<W;i+=180)x.fillRect(i,0,90,H);
  const glow=x.createRadialGradient(W/2,480,40,W/2,480,760);
  glow.addColorStop(0,'rgba(213,16,47,.45)');glow.addColorStop(1,'rgba(213,16,47,0)');
  x.fillStyle=glow;x.fillRect(0,0,W,H);
  [[760,26,.28],[808,8,.55],[-40,14,.3],[10,5,.55]].forEach(([sx,w,a])=>{x.globalAlpha=a;shape([[sx+300,0],[sx+300+w,0],[sx+w,330],[sx,330]],RED)});
  x.globalAlpha=1;
  // Gold piping frame.
  shape(cut(20,20,W-40,H-40,46),null,GOLD,4);
  shape(cut(32,32,W-64,H-64,40),null,'rgba(217,180,91,.4)',2);

  // Header.
  if(badge){
    x.save();x.shadowColor='rgba(217,180,91,.55)';x.shadowBlur=34;x.beginPath();x.arc(186,176,120,0,Math.PI*2);x.fillStyle=INK;x.fill();x.restore();
    x.save();x.beginPath();x.arc(186,176,120,0,Math.PI*2);x.clip();x.drawImage(badge,66,56,240,240);x.restore();
  }
  text('MICKLEOVER FC JUNIORS',344,100,{size:32,max:670,font:BODY,weight:'800',color:GOLD_LIGHT,space:4});
  text('PALMEIRAS',340,232,{size:138,max:660,italic:true,space:3});
  const rawDate=String(match.date||'');
  const date=/^\d{4}-\d{2}-\d{2}$/.test(rawDate)?new Date(rawDate+'T12:00:00').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}).replace(/,/g,'').toUpperCase():rawDate;
  text([date,match.kickoff?'KICK-OFF '+match.kickoff:''].filter(Boolean).join('   |   '),344,282,{size:28,max:670,font:BODY,weight:'700'});

  // Score panel.
  shape(cut(56,332,968,414,54),gradient(56,332,1024,746,'#ee1b3b',RED,'#6f0819'),GOLD,5);
  x.save();path(cut(56,332,968,414,54));x.clip();
  x.globalAlpha=.09;for(let i=0;i<1300;i+=64)shape([[i,332],[i+22,332],[i-150,746],[i-172,746]],WHITE);
  x.restore();
  shape(cut(70,346,940,386,46),null,GOLD_LIGHT,2);
  const result=match.score>match.against?'VICTORY':match.score<match.against?'DEFEAT':'DRAW';
  shape([[364,332],[740,332],[716,402],[340,402]],INK,GOLD,3);
  text('FULL TIME  •  '+result,540,380,{size:30,max:330,font:BODY,weight:'800',color:GOLD_LIGHT,align:'center',space:3});
  x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowOffsetX=9;x.shadowOffsetY=11;
  text(match.score,292,640,{size:236,max:320,align:'center',italic:true});
  text(match.against,788,640,{size:236,max:320,align:'center',italic:true});
  x.restore();
  text('-',540,605,{size:150,color:GOLD_LIGHT,align:'center',italic:true});
  x.fillStyle=GOLD;x.fillRect(110,664,860,2);
  text('PALMEIRAS',292,715,{size:42,max:390,align:'center',space:2});
  // Long opposition names wrap onto two lines.
  const opp=String(match.opponent||'OPPOSITION').toUpperCase(),words=opp.split(/\s+/);
  x.save();x.font=`30px ${HEAD}`;
  if(words.length>1&&x.measureText(opp).width>390){
    const widest=i=>Math.max(x.measureText(words.slice(0,i).join(' ')).width,x.measureText(words.slice(i).join(' ')).width);
    let at=1;for(let i=2;i<words.length;i++)if(widest(i)<widest(at))at=i;
    [words.slice(0,at),words.slice(at)].forEach((line,i)=>text(line.join(' '),788,693+i*32,{size:30,min:20,max:390,align:'center',space:1}));
  }else text(opp,788,715,{size:42,min:26,max:390,align:'center',space:1});
  x.restore();

  // Gold Player of the Match card.
  const py=772,potmName=String(match.potm?pname(match.potm):'—').toUpperCase();
  x.save();x.shadowColor='rgba(217,180,91,.45)';x.shadowBlur=30;
  shape(cut(56,py,968,204,42),gradient(56,py,1024,py+204,'#a57c2c','#f9e7a9','#d7b055','#f4dc92','#9c7427'));
  x.restore();
  x.save();path(cut(56,py,968,204,42));x.clip();
  x.globalAlpha=.28;shape([[640,py],[730,py],[610,py+204],[520,py+204]],WHITE);shape([[755,py],[780,py],[660,py+204],[635,py+204]],WHITE);
  x.restore();
  shape(cut(68,py+12,944,180,34),null,'rgba(11,9,11,.65)',2);
  text('★  PLAYER OF THE MATCH',106,py+62,{size:30,max:640,font:BODY,weight:'800',color:INK,space:4});
  text(potmName,104,py+165,{size:92,min:40,max:850,color:INK,italic:true,space:2});

  // Contributions: one row per scorer or assister.
  text('MATCH CONTRIBUTIONS',76,1034,{size:40,max:620,italic:true,space:2});
  text('GOALS',808,1032,{size:24,font:BODY,weight:'800',color:GOLD_LIGHT,align:'center',space:2});
  text('ASSISTS',944,1032,{size:24,font:BODY,weight:'800',color:GOLD_LIGHT,align:'center',space:2});
  x.fillStyle=goldFill(56,1024);x.fillRect(56,1048,968,4);
  entries.forEach((p,i)=>{
    const y=listTop+6+i*rowH,h=rowH-10,best=p.id===String(match.potm),base=y+h/2;
    shape(cut(56,y,968,h,18),best?gradient(56,0,1024,0,'rgba(217,180,91,.38)','rgba(20,16,19,.94)'):'rgba(20,16,19,.94)',best?GOLD:'rgba(217,180,91,.28)',2);
    shape([[76,y],[160,y],[142,y+h],[58,y+h]],best?goldFill(58,160):RED);
    text(i+1,109,base+13,{size:36,color:best?INK:WHITE,align:'center',italic:true});
    text(p.name.toUpperCase()+(best?'  ★':''),188,base+15,{size:42,min:26,max:540,space:1});
    [[p.goals,808,RED,WHITE],[p.assists,944,goldFill(892,996),INK]].forEach(([value,cx,fill,ink])=>{
      if(!value)return text('–',cx,base+11,{size:32,color:'#8f8a8d',align:'center'});
      shape([[cx-40,y+8],[cx+52,y+8],[cx+40,y+h-8],[cx-52,y+h-8]],fill);
      text(value,cx,base+15,{size:42,max:80,color:ink,align:'center'});
    });
  });
  if(!n)text(match.score?'No individual contributions recorded':'No Palmeiras goals recorded',540,listTop+72,{size:36,font:BODY,weight:'700',align:'center'});
  text('MICKLEOVER FC PALMEIRAS  •  MATCHDAY',540,H-58,{size:23,font:BODY,weight:'800',color:GOLD,align:'center',space:5});
}
// History keeps a smaller preview copy so local storage does not fill up.
function storeHistoryGraphic(index){
  const fixture=data.history[index];if(!fixture)return false;
  try{
    const source=$('poster'),small=document.createElement('canvas');
    small.width=720;small.height=Math.round(source.height*720/source.width);
    small.getContext('2d').drawImage(source,0,0,small.width,small.height);
    fixture.graphicData=small.toDataURL('image/jpeg',0.78);fixture.graphicUpdatedAt=new Date().toISOString();return true
  }catch(err){console.warn('Could not store match graphic',err);return false}
}
function drawPosterFallback(){return drawPoster()}
$('save').onclick=()=>{let a=document.createElement('a');a.download='Palmeiras-'+m.opponent.replace(/[^a-z0-9]+/gi,'-')+'-matchday.png';a.href=$('poster').toDataURL('image/png');a.click()};
$('share').onclick=()=>{$('poster').toBlob(async blob=>{let f=new File([blob],'Palmeiras-matchday.png',{type:'image/png'});if(navigator.share&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],title:'Mickleover FC Palmeiras'})}catch(e){}}else $('save').click()})};
$('back-history').onclick=()=>{document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view==='history'));['match','squad','history'].forEach(v=>$(v+'-view').classList.toggle('hidden',v!=='history'));renderHistory();window.scrollTo(0,0)};
$('new-match').onclick=()=>{m=null;$('opponent').value='';startingKeeperId=data.roster.find(p=>p.name==='Lane')?.id||data.roster[0]?.id;starters=data.roster.filter(p=>p.id!==startingKeeperId).slice(0,4).map(p=>p.id);$('postmatch').classList.add('hidden');$('setup').classList.remove('hidden');$('live').classList.add('hidden');document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view==='match'));['match','squad','history'].forEach(v=>$(v+'-view').classList.toggle('hidden',v!=='match'));renderStarting();window.scrollTo(0,0)};
$('add-player').onclick=()=>{let n=$('new-name').value.trim();if(!n)return;if(data.roster.some(p=>p.name.toLowerCase()===n.toLowerCase()))return alert('Player already exists.');data.roster.push({id:'p'+Date.now(),name:n,gk:false});$('new-name').value='';save();renderRoster();renderStarting()};
function renderRoster(){$('roster').innerHTML=data.roster.map(p=>`<div class="row event"><span>${p.id===startingKeeperId?'🧤 ':''}${esc(p.name)} <span class="tiny">${p.id===startingKeeperId?'SUGGESTED GOALKEEPER':'SQUAD PLAYER'}</span></span>${`<button class="tiny danger" data-remove="${p.id}">REMOVE</button>`}</div>`).join('');$('roster').querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(m?.status==='live'&&m.active.includes(b.dataset.remove))return alert('This player is on the pitch.');if(!confirm('Remove this player?'))return;data.roster=data.roster.filter(p=>p.id!==b.dataset.remove);starters=starters.filter(id=>id!==b.dataset.remove);save();renderRoster();renderStarting()})}
function renderHistory(){
  $('history').innerHTML=data.history.length?data.history.map((h,i)=>`
    <div class="event">
      <div class="row"><b>vs ${esc(h.opponent)}</b><b>${h.score} – ${h.against}</b></div>
      <div class="muted">${esc(h.date)} • POTM: ${esc(historyName(h,h.potm))} • ${h.format===2?'2 × 20':'4 × 10'}</div>
      <div class="muted">${(h.events||[]).filter(e=>e.type==='for').map(e=>esc(e.label)+(e.assister?' ('+esc(historyName(h,e.assister))+' assist)':'')).join(' · ')}</div>
      ${h.graphicData?`<img src="${h.graphicData}" alt="Saved Palmeiras match graphic" style="display:block;width:100%;max-height:210px;object-fit:contain;margin-top:12px;border:1px solid var(--line);border-radius:10px;background:#08080c">`:'<div class="muted" style="margin-top:8px">No saved graphic yet.</div>'}
      <div class="muted" style="margin-top:5px">${h.graphicData?'GRAPHIC SAVED IN MATCH HISTORY':'REBUILD TO CREATE GRAPHIC'}</div>
      <div style="display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;margin-top:10px">
        <button class="tiny primary" data-rebuild-history="${i}" style="border:1px solid var(--line);border-radius:9px;padding:8px 12px;min-height:38px;font-weight:900">REBUILD GRAPHIC</button>
        <button class="tiny danger" data-delete-history="${i}" style="border:1px solid var(--line);background:transparent;border-radius:9px;padding:8px 12px;min-height:38px;font-weight:900">DELETE MATCH</button>
      </div>
    </div>`).join(''):'No completed matches yet.';
  $('history').querySelectorAll('[data-rebuild-history]').forEach(b=>b.onclick=async()=>{
    if(m&&m.status!=='completed')return alert('Finish or discard the current match before rebuilding a graphic.');
    const index=Number(b.dataset.rebuildHistory),fixture=data.history[index];if(!fixture)return;
    m=JSON.parse(JSON.stringify(fixture));if(!m.playerNames)m.playerNames=Object.fromEntries(data.roster.map(p=>[String(p.id),p.name]));
    $('setup').classList.add('hidden');$('live').classList.add('hidden');$('postmatch').classList.remove('hidden');
    $('final-score').textContent=m.score+' – '+m.against;$('final-opponent').textContent='vs '+m.opponent+' • '+m.date;$('final-potm').textContent=pname(m.potm);
    document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x.dataset.view==='match'));
    ['match','squad','history'].forEach(v=>$(v+'-view').classList.toggle('hidden',v!=='match'));window.scrollTo(0,0);
    try{await drawPoster();storeHistoryGraphic(index);save();renderHistory()}catch(err){console.error('Historical graphic rebuild failed',err);alert('Could not rebuild this graphic. The original match data remains in History.')}
  });
  $('history').querySelectorAll('[data-delete-history]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.deleteHistory),fixture=data.history[i];if(!fixture)return;if(!confirm(`Delete the ${fixture.opponent} match (${fixture.score}–${fixture.against}) from history? This cannot be undone.`))return;data.history.splice(i,1);save();renderHistory()});
}
$('export').onclick=()=>{let rows=[['Date','Opponent','Palmeiras','Opponent score','POTM','Player','Minutes','Goals','Assists']];data.history.forEach(h=>data.roster.forEach(p=>rows.push([h.date,h.opponent,h.score,h.against,pname(h.potm),p.name,Math.round((h.seconds[p.id]||0)/60),h.events.filter(e=>e.type==='for'&&e.scorer===p.id).length,h.events.filter(e=>e.type==='for'&&e.assister===p.id).length])));let csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\n'),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Palmeiras-match-history.csv';a.click();URL.revokeObjectURL(a.href)};
// ---- Live match autosave: survives a crash, restart or closed app ----
const LIVE_KEY='palmeiras-matchday-live-v1';
function saveLive(){
  if(!m||m.status==='completed')return;
  try{localStorage.setItem(LIVE_KEY,JSON.stringify({match:m,savedAt:Date.now()}))}catch(e){console.warn('Could not autosave the match',e)}
}
function clearLive(){try{localStorage.removeItem(LIVE_KEY)}catch(e){}}
function restoreLive(){
  let saved=null;
  try{saved=JSON.parse(localStorage.getItem(LIVE_KEY))}catch(e){}
  if(!saved?.match?.matchId)return;
  if(data.history.some(h=>h.matchId===saved.match.matchId))return clearLive();
  m=saved.match;
  // A running clock keeps counting while the app is closed, unless the save is over 3 hours old.
  if(Date.now()-saved.savedAt>3*60*60*1000){m.running=false;m.lastTick=null}
  $('setup').classList.add('hidden');$('live').classList.remove('hidden');
  if(m.running)interval=setInterval(renderLive,250);
  renderLive();
}
window.addEventListener('pagehide',()=>{flushClock();saveLive()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){flushClock();saveLive()}});
const discard=document.createElement('button');
discard.className='btn full danger';discard.textContent='DISCARD MATCH';discard.style.marginBottom='13px';
discard.onclick=()=>{
  if(!confirm('Discard this match? The score and playing time will be lost.'))return;
  clearInterval(interval);interval=null;m=null;clearLive();
  $('live').classList.add('hidden');$('setup').classList.remove('hidden');renderStarting();window.scrollTo(0,0);
};
$('live').appendChild(discard);
function initNavigation(){
  document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{
    document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('active',x===b));
    ['match','squad','history'].forEach(v=>$(v+'-view').classList.toggle('hidden',v!==b.dataset.view));
    if(b.dataset.view==='squad')renderRoster();
    if(b.dataset.view==='history')renderHistory();
    window.scrollTo(0,0);
  });
}
function initApp(){
  initNavigation();
  renderStarting();
  renderRoster();
  renderHistory();
  restoreLive();
  const date=$('match-date');
  if(date&&!date.value){const now=new Date();date.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');}
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline cache unavailable',err)));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initApp,{once:true});else initApp();
})();