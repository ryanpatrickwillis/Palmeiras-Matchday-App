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
const save=()=>{try{localStorage.setItem('palmeiras-matchday-v1',JSON.stringify(data))}catch(e){alert('Could not save data. Please check iPhone storage settings.')}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const person=id=>data.roster.find(p=>String(p.id)===String(id)),pname=id=>m?.playerNames?.[String(id)]||person(id)?.name||'Unknown';
const historyName=(fixture,id)=>fixture?.playerNames?.[String(id)]||data.roster.find(p=>String(p.id)===String(id))?.name||'Unknown';
const mmss=s=>{s=Math.max(0,Math.floor(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const periodCount=()=>m.format,periodLength=()=>2400/periodCount();
function showModal(title,html){$('modal-title').textContent=title;$('modal-body').innerHTML=html;$('modal').classList.remove('hidden')}
function closeModal(){$('modal').classList.add('hidden')}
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
$('kickoff').onclick=()=>{if(starters.length!==4||!startingKeeperId||starters.includes(startingKeeperId)){renderStarting();return alert('Choose one goalkeeper and exactly four outfield starters.');}m={opponent:$('opponent').value.trim()||'Opposition',date:$('match-date').value||today(),kickoff:$('kickoff-time').value||'',format,period:1,periodElapsed:0,periodEnded:false,totalElapsed:0,running:false,lastTick:null,seconds:Object.fromEntries(data.roster.map(p=>[p.id,0])),playerNames:Object.fromEntries(data.roster.map(p=>[String(p.id),p.name])),matchId:'palmeiras-'+Date.now()+'-'+Math.random().toString(36).slice(2,8),keeperId:startingKeeperId,active:[startingKeeperId,...starters],score:0,against:0,events:[],status:'live',potm:null};$('setup').classList.add('hidden');$('live').classList.remove('hidden');renderLive();};
function flushClock(){if(!m?.running||!m.lastTick)return;let now=Date.now(),delta=Math.max(0,(now-m.lastTick)/1000);m.periodElapsed+=delta;m.totalElapsed+=delta;m.active.forEach(id=>m.seconds[id]=(m.seconds[id]||0)+delta);m.lastTick=now;
  // The coach controls every period whistle. Never auto-stop or clamp the clock:
  // period time may run over, while total elapsed and each player's time keep accumulating.
}
function renderLive(){if(!m)return;flushClock();$('score-opponent').textContent=m.opponent.toUpperCase();$('score-for').textContent=m.score;$('score-against').textContent=m.against;$('clock').textContent=mmss(m.periodElapsed);$('period-label').textContent=m.format===2?(m.period===1?'FIRST HALF':'SECOND HALF'):['','FIRST QUARTER','SECOND QUARTER','THIRD QUARTER','FOURTH QUARTER'][m.period];$('match-state').textContent=m.status==='ended'?'FULL TIME':m.running?'LIVE':'PAUSED';$('clock-btn').textContent=m.running?'Ⅱ PAUSE':'▶ START CLOCK';$('clock-btn').disabled=m.status==='ended';$('next-period').classList.toggle('hidden',m.running||m.status==='ended'||!m.periodEnded);$('end-period').classList.toggle('hidden',m.status==='ended'||!!m.periodEnded);$('end-period').textContent=m.format===2?(m.period===1?'END FIRST HALF':'END FULL TIME'):['','END Q1','END HALF TIME','END Q3','END FULL TIME'][m.period];$('on-pitch').innerHTML=m.active.map(id=>`<div class="player on">${id===m.keeperId?'🧤 ':''}${esc(pname(id))}</div>`).join('');$('live-playing-time').innerHTML=data.roster.map(p=>`<div class="row event"><span>${p.id===m.keeperId?'🧤 ':''}${esc(p.name)}${m.active.includes(p.id)?' <span class="goldtext">• ON PITCH</span>':''}</span><b>${mmss(m.seconds[p.id]||0)}</b></div>`).join('');$('events').innerHTML=m.events.length?m.events.slice().reverse().map(e=>`<div class="event"><b>${esc(e.label)}</b><div class="muted">${mmss(e.time)} • ${esc(e.detail||'')}</div></div>`).join(''):'No events yet.';$('finish-box').classList.toggle('hidden',m.status!=='ended');if(m.status==='ended'){$('potm').innerHTML=data.roster.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}}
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
$('complete').onclick=async()=>{if(!m||m.status==='completed')return;try{m.potm=$('potm').value||data.roster[0]?.id||null;m.status='completed';m.running=false;clearInterval(interval);interval=null;data.history.unshift(JSON.parse(JSON.stringify(m)));$('live').classList.add('hidden');$('postmatch').classList.remove('hidden');$('final-score').textContent=m.score+' – '+m.against;$('final-opponent').textContent='vs '+m.opponent+' • '+m.date;$('final-potm').textContent=pname(m.potm);try{await drawPoster();storeHistoryGraphic(0)}catch(err){console.error('Poster render failed',err);drawPosterFallback();storeHistoryGraphic(0)}save();renderHistory()}catch(err){console.error('Complete match failed',err);save();alert('The match was saved if possible, but the summary screen failed. Your match is still in History. Please reload the app.')}};
async function drawPoster(){
  const c=$('poster'),x=c.getContext('2d'),W=1080;
  const goalEvents=(m.events||[]).filter(e=>e.type==='for'),stats=new Map();
  goalEvents.forEach(e=>{
    if(e.scorer){const k=String(e.scorer);if(!stats.has(k))stats.set(k,{id:k,name:pname(k),goals:0,assists:0});stats.get(k).goals++}
    if(e.assister){const k=String(e.assister);if(!stats.has(k))stats.set(k,{id:k,name:pname(k),goals:0,assists:0});stats.get(k).assists++}
  });
  const entries=[...stats.values()].sort((a,b)=>b.goals-a.goals||b.assists-a.assists||a.name.localeCompare(b.name));
  const ownFor=goalEvents.filter(e=>e.ownGoal).length;
  const ownAgainst=(m.events||[]).filter(e=>e.type==='against'&&/OWN GOAL/i.test((e.label||'')+' '+(e.detail||''))).length;
  const ownRows=[];
  if(ownFor)ownRows.push({label:'OPPOSITION OWN GOALS',count:ownFor,kind:'for'});
  if(ownAgainst)ownRows.push({label:'PALMEIRAS OWN GOALS CONCEDED',count:ownAgainst,kind:'against'});
  const rowH=72,headerH=112,contribRows=entries.length+ownRows.length;
  const contribH=Math.max(230,headerH+Math.max(1,contribRows)*rowH+34);
  const headerY=34,scoreY=300,scoreH=310,potmY=640,potmH=150,contribY=820;
  const H=contribY+contribH+54;c.width=W;c.height=H;
  const rr=(ctx,x0,y0,w,h,r,fill,stroke)=>{ctx.beginPath();ctx.moveTo(x0+r,y0);ctx.arcTo(x0+w,y0,x0+w,y0+h,r);ctx.arcTo(x0+w,y0+h,x0,y0+h,r);ctx.arcTo(x0,y0+h,x0,y0,r);ctx.arcTo(x0,y0,x0+w,y0,r);ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=2;ctx.stroke()}};
  const fit=(text,max,font,size,min=18)=>{let n=size;do{x.font=`900 ${n}px ${font}`;if(x.measureText(text).width<=max)break;n-=2}while(n>min);return n};
  const bg=x.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#15151b');bg.addColorStop(1,'#08080c');x.fillStyle=bg;x.fillRect(0,0,W,H);
  x.save();x.globalAlpha=.16;for(let y=0;y<H;y+=140){x.fillStyle=(y/140)%2?'#a51225':'#292930';x.fillRect(0,y,W,70)}x.restore();
  // Pitch-line detailing sits behind the report cards.
  x.save();x.strokeStyle='rgba(255,255,255,.13)';x.lineWidth=4;x.strokeRect(36,scoreY-18,W-72,H-scoreY-18-24);x.beginPath();x.moveTo(36,Math.round((scoreY+H)/2));x.lineTo(W-36,Math.round((scoreY+H)/2));x.stroke();x.beginPath();x.arc(W/2,Math.round((scoreY+H)/2),125,0,Math.PI*2);x.stroke();x.restore();
  // Club header with badge space on the left.
  rr(x,36,headerY,W-72,220,28,'#101015','#8e2632');
  x.fillStyle='#ed293d';x.textAlign='left';x.font='900 28px Arial';x.fillText('MICKLEOVER FC  •  JUNIORS',300,headerY+62);
  x.fillStyle='#fff';x.font='1000 76px Arial';x.fillText('PALMEIRAS',300,headerY+145);
  x.fillStyle='#ff4657';x.font='900 26px Arial';x.fillText('MATCHDAY  •  FULL TIME',302,headerY+188);
  x.fillStyle='#c4c4cd';x.textAlign='right';x.font='700 22px Arial';x.fillText((m.date||'')+(m.kickoff?'  •  KO '+m.kickoff:''),W-72,headerY+190);
  // Score panel.
  rr(x,58,scoreY,W-116,scoreH,30,'rgba(10,10,15,.96)','#d12a3c');
  x.textAlign='center';x.fillStyle='#ff4657';x.font='900 25px Arial';x.fillText('FULL TIME',W/2,scoreY+52);
  x.textAlign='left';const leftName='PALMEIRAS',rightName=String(m.opponent||'OPPOSITION').toUpperCase();
  x.fillStyle='#fff';x.font=`900 ${fit(leftName,390,'Arial',42)}px Arial`;x.fillText(leftName,112,scoreY+118);
  x.textAlign='right';x.fillStyle='#d0d0d8';x.font=`900 ${fit(rightName,390,'Arial',36)}px Arial`;x.fillText(rightName,W-112,scoreY+118);
  x.textAlign='center';x.fillStyle='#ff4657';x.font='1000 156px Arial';x.fillText(String(m.score),350,scoreY+270);
  x.fillStyle='#fff';x.font='900 72px Arial';x.fillText('–',540,scoreY+252);
  x.fillStyle='#ff4657';x.font='1000 156px Arial';x.fillText(String(m.against),730,scoreY+270);
  // Player of the Match sits immediately beneath the score, in the same export.
  rr(x,58,potmY,W-116,potmH,26,'#e3263d','#ff6877');
  x.textAlign='center';x.fillStyle='#160b0e';x.font='900 27px Arial';x.fillText('🏆  PLAYER OF THE MATCH',W/2,potmY+54);
  const potmName=String(pname(m.potm)||'').toUpperCase();x.fillStyle='#111116';x.font=`1000 ${fit(potmName,850,'Arial',58,28)}px Arial`;x.fillText(potmName,W/2,potmY+119);
  // Contributions section expands vertically to fit every player and own-goal entry.
  rr(x,58,contribY,W-116,contribH,28,'rgba(12,12,17,.97)','#71303a');
  x.textAlign='left';x.fillStyle='#ff5364';x.font='900 38px Arial';x.fillText('MATCH CONTRIBUTIONS',96,contribY+68);
  x.textAlign='right';x.fillStyle='#aeb0bb';x.font='700 20px Arial';x.fillText('GOALS  /  ASSISTS',W-96,contribY+66);
  let rowIndex=0;
  const drawRow=(name,goalText,assistText,tag)=>{
    const y=contribY+headerH+rowIndex*rowH;rowIndex++;
    rr(x,88,y,W-176,58,13,'rgba(255,255,255,.075)','rgba(255,255,255,.12)');
    x.textAlign='left';x.fillStyle=tag?'#ffbd68':'#fff';x.font=`800 ${fit(name,440,'Arial',30,20)}px Arial`;x.fillText(name,112,y+38);
    x.textAlign='right';let right='';if(goalText)right+=goalText;if(assistText)right+=(right?'     ':'')+assistText;
    x.fillStyle=tag?'#ffbd68':'#ff5364';x.font='900 26px Arial';x.fillText(right,W-112,y+38);
  };
  if(!entries.length&&!ownRows.length){drawRow('No Palmeiras contributions recorded','','','')}
  entries.forEach(v=>drawRow(v.name,v.goals?`⚽ ${v.goals} ${v.goals===1?'GOAL':'GOALS'}`:'',v.assists?`✦ ${v.assists} ${v.assists===1?'ASSIST':'ASSISTS'}`:'',''));
  ownRows.forEach(v=>drawRow(v.label,`${v.count} ${v.count===1?'GOAL':'GOALS'}`,'','own'));
  // Draw the Palmeiras badge last so it is guaranteed to be present before saving.
  await new Promise(resolve=>{const badge=new Image();badge.onload=()=>{x.save();x.beginPath();x.arc(170,headerY+110,94,0,Math.PI*2);x.clip();x.drawImage(badge,76,headerY+16,188,188);x.restore();resolve()};badge.onerror=resolve;badge.src='palmeiras-badge.jpg';if(badge.complete&&badge.naturalWidth)badge.onload()});
}
function storeHistoryGraphic(index){const fixture=data.history[index];if(!fixture)return false;try{fixture.graphicData=$('poster').toDataURL('image/jpeg',0.76);fixture.graphicUpdatedAt=new Date().toISOString();return true}catch(err){console.warn('Could not store match graphic',err);return false}}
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
  const date=$('match-date');
  if(date&&!date.value){const now=new Date();date.value=[now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');}
  if('serviceWorker'in navigator&&location.protocol.startsWith('http'))window.addEventListener('load',()=>navigator.serviceWorker.register('./sw.js').catch(err=>console.warn('Offline cache unavailable',err)));
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initApp,{once:true});else initApp();
})();