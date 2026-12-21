function startPlaying(replay){
  return (!location.hash||['repair','run','resume'].includes(replay))&&!embedded&&motionOK()&&!options.has('agents');
}
// The goal belongs to the stage. The event strip follows the replay clock.
const stagePrompts=[
  {question:'Which patches cut the most risk?',goal:'Build a service that picks the most effective security updates for today’s limited maintenance slots.'},
  {question:'Where does the fleet need attention?',goal:'Show risk across the fleet in a dashboard and group shared upgrades across four versioning systems.'},
  {question:'Which upgrades work together?',goal:'Resolve package dependencies and show which systems were at risk on any past day.'},
  {question:'What changes when reports arrive late?',goal:'Update risk estimates when scans arrive late, advisories change or planned upgrades never happen.'}
];
function storyTitle(e){
  const prompt=stagePrompts[e.s-1];
  setCopy($('scene'),prompt.question);
  setCopy($('goal'),prompt.goal);
}
// Reuse the player's station selection. Each camera turn also rebuilds the
// transfers and their SVG elements, even when the record hasn't changed.
function storyFocus(){
  const focus=editing?-1:seat;
  const connected=new Set([focus]);
  const belts=$('belts').children,ports=$('ports').children;
  if(focus>0)transfers.forEach(({from,to,node},i)=>{
    if(from===focus||to===focus){
      connected.add(from);connected.add(to);
      return;
    }
    // Keep the original transfer indices for motion and packet inspection.
    for(const part of [belts[i],ports[2*i],ports[2*i+1],node]){
      if(part)part.style.display='none';
    }
  });
  for(const dock of all('.rearIntake'))dock.style.display=transfers[+dock.dataset.transfer]?.node.style.display||'';
  const opening=log[idx]===cycles[0].open;
  const tasks=['','Interface','Inputs','Checks','Scoring'];
  for(const machine of all('#factory .machine')){
    const r=+machine.dataset.seat;
    machine.style.transition=motionOK()?'opacity .24s ease, color .24s ease':'none';
    machine.style.opacity='';
    machine.classList.toggle('muted',focus>0&&!connected.has(r));
    machine.classList.toggle('context',focus>=0&&focus!==r);
    if(opening&&labels[r][1]?.start===log[idx]){
      labels[r][0]=tasks[r];
      machine.setAttribute('aria-label','Inspect '+roles[r].name+' · '+tasks[r]);
    }
  }
  moveTraffic();
  if(seat<0||$('sequence').querySelector('[data-action="follow"]'))return;
  $('sequence').innerHTML='<button class="link" data-action="follow">← All stations</button>';
  // Show the return at its own record. The station panel keeps the next job.
  const e=log[idx],job=nextForStation(seat);
  if(e.k==='CONTRACT'&&e.r===seat&&(!job||!!taskPosts.get(e))){
    const i=transfers.findIndex(t=>t.e===e&&t.from===seat&&t.to===0&&!t.job);
    if(i>=0){
      $('waiting').innerHTML=`<button class="response" data-cargo="${i}"><span>${esc(actor(e))} → ${esc(roles[transfers[i].to].name)}</span>
        <code>${esc(e.k)} ${esc(e.t)} ↗</code></button>`;
      return;
    }
  }
  $('waiting').innerHTML=job?
    `<button class="response" data-go="${job.end.i}"><span>${esc(roles[job.from].name)} → ${esc(roles[seat].name)}</span>
      <code>Jump to reply · ${esc(job.end.t)} →</code></button>`:
    `<button class="response" data-action="trace">${esc(roles[seat].name)} · History</button>`;
}
window.addEventListener('DOMContentLoaded',()=>{
  const previousRender=hooks.render,main=$('main');
  let painted;
  function update(){
    if(mode!=='floor'||painted===transfers)return;
    painted=transfers;
    storyFocus();
  }
  hooks.render=()=>{previousRender?.();update()};
  // The default record jump clears the seat. Use the player's focused
  // jump for links in the floor, station panel and its trace instead.
  function stationClick(ev){
    if(mode!=='floor'||editing)return;
    if(seat<0)return;
    const jump=ev.target.closest('button[data-go]');
    if(jump?.dataset.packet||ev.target.closest('[data-decision]'))return;
    if(jump){
      ev.stopPropagation();
      const playing=!!run;
      keep();try{history.pushState(null,'',location.hash)}catch{}
      go(+jump.dataset.go,seat);
      // On a narrow screen the reply button can sit a full screen below the route.
      const art=$('art'),record=log[idx];
      if(art.getBoundingClientRect().top<0&&cycle().jobs.some(j=>j.r===seat&&(j.end===record||j.start===record))){
        art.scrollIntoView({block:'start'});
      }
      if(playing&&idx<log.length-1)togglePlay();
      return;
    }
    const station=ev.target.closest('.machine[data-seat]');
    if(!station||+station.dataset.seat!==seat)return;
    ev.stopPropagation();
    actions.follow();
  }
  main.addEventListener('click',stationClick);
  $('dialogbody').addEventListener('click',stationClick);
  update();
},{once:true});
function storyTime(e){
  const next=log[e.i+1];if(!next)return 0;
  const dt=next.time-e.time;
  if(!dt)return e.book?3.8:2.4;
  if(pairedPlan()){
    // Keep brief gate crossings legible at story speed. Real-time speeds
    // always use the original time axis, including tied records.
    if(e.k==='OPEN')return dt>30?17:4;
    // A ledger entry can follow OPEN before the four parcels leave.
    if(log[e.i-1]?.k==='OPEN'&&e.k==='COMMIT')return 12;
    if(e.k==='CONTRACT')return clamp(dt/54,7,13);
    if(routes(e).length)return clamp(dt/54,9.5,22);
  }
  if(e.k==='OPEN')return 12;
  return clamp(dt/54,['ACCEPT','FAIL','PASS','FIX','BUILD','OPEN','HANDOFF'].includes(e.k)?8:5,22);
}
function storyStep(dt){
  const e=log[idx],next=log[idx+1];
  if(!next)return;
  progress+=dt/storyTime(e);
  if(progress>=1){
    progress=0;idx++;clock=next.time;render();
  }else{clock=e.time+progress*(next.time-e.time);drawTime()}
}
function replayAt(i){
  go(i,i===0||log[i].k==='OPEN'?0:-1);togglePlay();
}


// Keep transient events in the handoff strip, away from the map.
let storyNoticeTimer;
function recordNotice(e){
  const spot=$('storyNotice');if(!spot||spot.dataset.record===String(idx))return;
  spot.dataset.record=idx;clearTimeout(storyNoticeTimer);
  const c=cycle(),s=stages[e.s-1],peak=e===failureEvent?failure.peak:e.h===s.sha?s.peak:null;
  const copy={
    OPEN:'Conductor → 4 stations',
    CONTRACT:actor(e)+' → Conductor',
    HANDOFF:'policy.py → Builder · '+e.h,
    BUILD:e.h+' → Verifier & Evaluator',
    FAIL:e.h+' · '+Number(peak).toLocaleString('en-US')+' ms',
    PASS:e.h+(peak?' · '+Number(peak).toFixed(2)+' ms under load':' · Load test passed'),
    FIX:'Conductor → Builder · '+e.h,
    ACCEPT:e.h+' · Verifier accepted the build',
    NUDGED:'Conductor → '+roles[routes(e)[0]??4].name,
    CLOSE:'Stage '+c.s+' · '+e.h
  }[e.k];
  const hide=()=>{
    if(!spot.isConnected||spot.dataset.record!==String(e.i))return;
    spot.hidden=true;
  };
  if(!copy){hide();return}
  spot.innerHTML=`<button class="openNotice" title="Inspect this event"><b>${e.k==='OPEN'?'ASSIGN':e.k}</b><span>${esc(copy)} ↗</span></button><button class="dismissNotice" aria-label="Dismiss event">×</button>`;
  spot.hidden=false;
  spot.querySelector('.dismissNotice').onclick=hide;
  spot.querySelector('.openNotice').onclick=()=>{
    const i=transfers.findIndex(p=>p.e===e&&p.from===e.r&&(seat<0||p.from===seat||p.to===seat)&&(!p.job||p.e.k!=='CONTRACT'));
    if(e.k==='OPEN'||i<0){
      if(seat!==e.r){dismissParcel();seat=e.r;render()}
      if(e.k==='OPEN')return;
    }
    const k=i>=0?i:transfers.findIndex(p=>p.e===e&&p.from===e.r&&!p.job);
    if(k>=0)cargoPanel(k);
    else if(taskPosts.has(e))readTaskPost(e,{e,to:0});
    else actions.trace();
  };
  if(!scrubbing&&motionOK())spot.animate([{opacity:.1,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:260,easing:'ease-out'});
  if(run)storyNoticeTimer=setTimeout(()=>{
    if(!run||spot.matches(':focus-within,:hover')||!spot.isConnected||spot.dataset.record!==String(e.i))return;
    if(!motionOK())return hide();
    spot.animate([{opacity:1},{opacity:0}],{duration:210}).onfinish=hide;
  },6000);
}
