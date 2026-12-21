// Clip the two families of world grid lines to a band in camera space.
// That keeps the far side of the table out of the near clipping plane.
function drawGrid(){
  const {x,y,zoom,tilt}=camera;
  const [cx,cy]=toFloor(x,y),span=1220/zoom;
  const low=floorOffset(0,-535/zoom)[1],high=floorOffset(0,590/zoom)[1];
  const radius=(span+Math.abs(low)/tilt+Math.abs(high)/tilt)*1.5;
  let path='';
  for(const sign of [-1,1]){
    const [a,b]=plane(1,sign),[u,v]=plane(1,-sign);
    const phase=(cx-515-sign*(cy-281)/.48)/2;
    const count=Math.min(150,Math.ceil(radius/64));
    for(let i=-count;i<=count;i++){
      const offset=i*32-phase%32;
      const dx=u*offset,dy=v*offset;
      let start=-radius,end=radius;
      if(Math.abs(b)<1e-6){
        if(dy<low||dy>high)continue;
      }else{
        start=Math.max(start,((b>0?low:high)-dy)/b);
        end=Math.min(end,((b>0?high:low)-dy)/b);
        if(start>=end)continue;
      }
      const at=t=>project([x+dx+a*t,y+dy+b*t]);
      path+=chain([at(start),at(end)]);
    }
  }
  return `<path d="${path}" fill="none" stroke="var(--ink)" stroke-width=".68" opacity=".13" pointer-events="none"/>`;
}

// Perspective drawing. Positions describe the five roles, never a physical measurement.
function drawFloor() {
  const paper='var(--paper)',ink='var(--ink)',edge='var(--sub)',light='var(--fog)',shadow='var(--shade)';
  const bases=origins.map(aimPoint);
  let sx,sy,lens,base;
  const pt=(x,y,z=0)=>lens(x-y,x+y,z);
  centers=origins.map(ground);
  const path=(points,fill='none',width=1,color=ink,close=false)=>
    `<path d="${chain(points)}${close?'Z':''}" stroke="${color}" stroke-width="${width}" fill="${fill}"/>`;
  const face=(points,fill,w=1,c)=>path(points.map(p=>pt(...p)),fill,w,c,true);
  const line=(a,b,w,c)=>path([pt(...a),pt(...b)],'none',w,c);
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function box(x,y,z,u,v,h,top=paper,front=light,side=shadow,w=1.15){
    const a=x+u,b=y+v,k=z+h,l=sx>0?a:x,m=sy>0?b:y;
    return face([[x,m,z],[a,m,z],[a,m,k],[x,m,k]],front,w)
      +face([[l,y,z],[l,b,z],[l,b,k],[l,y,k]],side,w)
      +face([[x,y,k],[a,y,k],[a,b,k],[x,b,k]],top,w);
  }
  function tube(x,y,z,r,h,f=light){
    // Both caps and the tangent faces share one eye position. Keep the cap
    // centre as the local origin for the moving pistons and steam.
    const [u,v]=pt(x,y,z+h),a=x-y,b=x+y;
    const theta=Math.atan2(cameraSide(base,0,1)-b*.92,cameraSide(base,1,0)-a*.92);
    const rim=(angle,height)=>{
      const [px,py]=lens(a+r*Math.cos(angle),b+r*Math.sin(angle),height);
      return [px-u,py-v];
    };
    const points=Array.from({length:r>5?24:12},(_,i)=>theta-Math.PI/2+2*Math.PI*i/(r>5?24:12));
    const front=points.slice(0,points.length/2+1);
    const shell=front.map(t=>rim(t,z)).concat(front.slice().reverse().map(t=>rim(t,z+h)));
    return `<g transform="translate(${u},${v})">`
      +path(shell,f,1.2,ink,true)
      +path([rim(theta+.48,z),rim(theta+.48,z+h)],'none',r*.55,edge)
      +path(points.map(t=>rim(t,z+h)),paper,1.2,ink,true)+'</g>';
  }
  const neon='currentColor';
  const vent=(x,y,z,n,h)=>sy<0?'':many(n,i=>line([x+4*i,y,z],[x+4*i,y,z+h],2.1,ink));
  const glass=(x,y,z,u,v,h)=>box(x,y,z,u,v,h,paper,ink,edge)+
    many(Math.floor(u/10),i=>line([x+i*10+4,y+(sy>0?v:0),z+1],[x+i*10+4,y+(sy>0?v:0),z+h-1],1.5,light))+
    many(Math.floor(v/10),i=>line([x+(sx>0?u:0),y+i*10+4,z+1],[x+(sx>0?u:0),y+i*10+4,z+h-1],1.5,light));
  const deck=()=>box(-55,-49,-11,110,98,7,shadow,ink,edge)+box(-55,-49,-4,110,98,5,paper,light,shadow)
    +face([[-50,-44,1],[50,-44,1],[50,44,1],[-50,44,1]],'url(#hatch)',.7,edge)
    +[-50,50].map(x=>[-44,44].map(y=>tube(x,y,1,2.2,1.4)).join('')).join('');
  function tower(){
    return box(-32,-31,1,64,62,9)+box(-21,-20,10,42,40,44)
      +vent(-15,20,16,5,31)+(sy>0?box(10,20,12,8,2,24,paper,ink):'')
      +box(-35,-34,54,70,68,6)+glass(-30,-29,60,60,58,20)
      +box(-34,-32,80,68,64,5)+box(-24,-22,85,48,44,3,light)
      +tube(0,0,88,11,5)+tube(0,0,93,4,12)+line([0,0,105],[0,0,123],2)
      +`<circle cx="${pt(0,0,123)[0]}" cy="${pt(0,0,123)[1]}" r="4" fill="currentColor"/>`+(sy>0?box(25,32,55,7,2,4,neon,neon):'');
  }
  function mill(){
    const stacks=tube(-37,-27,0,8,83)+tube(-37,-27,79,9,6,neon)+tube(-37,-27,85,9,4)
      +tube(-17,-27,0,7,66)+tube(-17,-27,64,8,5,neon)+tube(-17,-27,69,8,3)
    ;let s=(sy>0?stacks:'')+box(-42,-17,1,86,54,34,paper,paper,shadow);
    for(let i=0;i<3;i++){
      const x=-42+(sx>0?i:2-i)*28.67,a=x+28.67,m=sy>0?37:-17;
      s+=face([[x,m,35],[a,m,35],[a,m,56]],light)
        +(sx>0?face([[a,-17,35],[a,37,35],[a,37,56],[a,-17,56]],edge)
        +many(6,j=>line([a,j*9-14,37],[a,j*9-14,54],1.5,light)):'')
        +face([[x,37,35],[x,-17,35],[a,-17,56],[a,37,56]],paper)
        +many(4,j=>line([x,j*12-10,35],[a,j*12-10,56],.6,shadow));
    }
    return s+(sy<0?stacks:'')+(sy>0?glass(-37,37,17,48,1,11)+box(18,37,2,21,1,26,paper,ink)
      +many(5,j=>line([19,38,7+j*4],[38,38,7+j*4],1,light)):'')
      +(sx>0?box(44,-10,2,1,29,21,paper,neon,edge)+many(5,j=>line([45,-8+j*5,3],[45,-8+j*5,22],1,light)):'');
  }
  function search(){
    return box(-43,-34,1,86,68,12)+box(-35,-28,13,70,55,13)
      +many(3,n=>{const i=sx>0?n:2-n;return tube(-28+i*27,-8,26,16,29+i*9)+many(4,j=>tube(-28+i*27,-8,27+j*(7+i*2.1),17,3,edge))
        +tube(-28+i*27,-8,55+i*9,17,4)+tube(-28+i*27,-8,59+i*9,9,3,neon)})
      +(sy>0?box(-30,19,26,61,12,10,paper,edge)+vent(-24,34,4,13,6)
      +many(7,j=>line([-24+j*8,31,28],[-24+j*8,31,34],3,j===5?neon:paper)):'');
  }
  function check(){
    let s=box(-41,-34,1,82,68,11)+box(-42,-20,12,84,40,5,edge);
    for(let i=0;i<13;i++)s+=line([-39+i*6.5,-19,18],[-39+i*6.5,19,18],3,light);
    s+=box(-20,sy>0?-32:22,12,34,10,52)+box(-5,-13,18,29,26,23,paper,paper,shadow)
      +box(-20,sy>0?22:-32,12,34,10,52)+vent(-15,32,19,5,15)
      +box(-22,-34,64,38,68,10)+box(-17,-30,74,28,60,6,paper,edge,ink)
      +(sy>0?line([-11,32,53],[-4,32,45],3,neon)+line([-4,32,45],[8,32,61],3,neon)
      +box(21,24,12,13,8,7,neon):'');
    return s;
  }
  function bench(){
    const tanks=tube(30,-16,10,11,32)+tube(30,-16,42,11,5,neon)+tube(30,-16,47,6,4)
      +tube(30,9,10,11,24)+tube(30,9,34,11,5,neon);
    return box(-44,-32,1,86,65,9)+(sx<0?tanks:'')+box(-41,-26,10,57,42,55,paper,light,shadow)
      +box(-39,-23,65,53,36,4)+vent(-31,16,14,10,7)
      +(sy>0?face([[-35,16,27],[10,16,27],[10,16,59],[-35,16,59]],ink)
      +many(4,i=>line([-34,16,31+i*8],[9,16,31+i*8],.55,edge))
      +path([[-33,42],[-24,42],[-20,47],[-16,36],[-11,54],[-6,32],[-2,43],[8,43]].map(([x,z])=>pt(x,16,z)),'none',2.25,'var(--paper)')
      : '')+(sx>0?tanks:'')
      +(sy>0?box(-33,18,10,50,13,8,paper,edge)+many(6,i=>tube(-27+i*7,25,18,2,1.5,i>3?neon:paper)):'');
  }
  // seat order: conductor, builder, optimizer, verifier, evaluator
  const labels=centers.map(([x,y],i)=>[x-[61,42,55,46,55][i],y+camera.tilt*99+14]);
  const machines=[tower,mill,search,check,bench];
  const device=[
    ()=>`<g transform="translate(${pt(0,0,123)})"><circle class="signal" r="10" stroke="currentColor" fill="none" stroke-width="2"/></g>`,
    ()=>`<g class="press">${[-37,-17].map((x,i)=>line([x,-27,i?76:94],[x,-27,i?82:100],5,neon)).join('')}</g>`,
    ()=>`<g class="scan">${line([-31,12,55],[31,12,55],4,neon)}</g>`,
    ()=>`<g class="scan">${line([-17,33,46],[13,33,46],3,neon)}</g>`,
    ()=>`<g class="scan">${line([-35,16,44],[10,16,44],2,neon)}</g>`
  ];
  const plant=centers.map((p,i)=>[...p,i]).sort((a,b)=>a[1]-b[1]).map(([x,y,i])=>{
    base=bases[i];sx=nearX(base);sy=nearY(base);lens=localLens(base,.92);
    return `<g class="machine" data-seat="${i}" data-pin="machine-${i}" role="button" tabindex="0" aria-label="Inspect ${DATA.roles[i].name}">
    <g transform="translate(${x},${y})"><path d="${chain([[-55,-55],[55,-55],[55,55],[-55,55]].map(([a,b])=>pt(a,b,-12)))}Z" fill="var(--shade)" opacity=".45"/>
    <path class="halo" d="${chain([[-60,-60],[60,-60],[60,60],[-60,60]].map(([a,b])=>pt(a,b,-4)))}Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="6 4"/>
    <g transform="scale(.92)">${deck()}<g class="unit" id="unit-${i}">${machines[i]()}${sy>0||i<2?device[i]():''}</g></g></g>

    ${editing?`<g class="caption" transform="translate(${labels[i].join(',')})">
      <rect x="-6" y="-6" width="193" height="32" fill="${paper}"/>
      <rect width="23" height="23" fill="currentColor"/><text x="11.5" y="16.5" text-anchor="middle" fill="${paper}" font-size="13" font-family="Mono">0${i+1}</text>
      <text x="31" y="19" font-family="Head">${roles[i].name}</text></g>`:''}</g>`;}).join('');
  return `<svg id="factory" viewBox="${cameraBox()}" data-angle="${cameraKey()}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round">
    <defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="5" height="5"><path d="M0 5L5 0" stroke="var(--rim)" stroke-width=".8"/></pattern>
    </defs>
    <rect x="-5000" y="-5000" width="10000" height="10000" fill="transparent"/>
    ${drawGrid()}
    <g id="tracks" fill="none">${beltNetwork()}</g>
    <g id="belts" fill="none" pointer-events="none"></g>
    ${plant}
    <g id="ports" pointer-events="none"></g><g id="packages"></g>${editHandles()}</svg>`;
}
const railEnds=p=>[gatePoint(p,false),...p.points.slice(1,-1),gatePoint(p,true)];
// Keep the screen-space notes above the geometry. Reproject the same buttons on
// every camera frame, so hovering or clicking never changes the label footprint.
function flightLabel(p){
  if(p.local)return 'Local work';
  if(p.e.k==='BUILD'&&p.job)return p.to===3?'Spec':'Load';
  return {OPEN:'Task',CONTRACT:'Terms',HANDOFF:'Policy',NUDGED:'Reminder'}[p.e.k]||outcome(p.e);
}
function flightSubject(p){
  if(p.e.k==='CONTRACT'||p.e.k==='OPEN')return ['Task','Service interface','Policy inputs','Spec checks','Scoring rules'][p.e.k==='OPEN'?p.to:p.from];
  if(p.e.k==='BUILD')return p.job?(p.to===3?'Check the build':'Test under load'):'Build for review';
  return {HANDOFF:'Upgrade policy',ACCEPT:'Spec approved',PASS:'Load test passed',FAIL:'Load test failed',FIX:'Repair the build',NUDGED:'Status update',CLOSE:'Stage '+p.e.s+' closed'}[p.e.k]||p.name;
}
function flightFraction(p){
  return clamp((clock-p.start)/Math.max(.001,p.arrival-p.start),0,1);
}
function incomingFor(i){
  if(pairedPlan())return transfers.find(p=>p.to===i&&!p.local&&clock>=p.start&&clock<p.arrival);
}
function showMeter(el,title,time,fraction){
  const {line,timer,bar}=el;
  if(line.textContent!==title)line.textContent=title;
  if(timer.textContent!==time)timer.textContent=time;
  if(bar)bar.style.transform='scaleX('+fraction+')';
}
function noteButton(parent,attr,number,content){
  const b=document.createElement('button');
  b.type='button';b.tabIndex=-1;b.dataset[attr]=number;
  b.className=attr==='seat'?'stationGlass':'parcelGlass';
  b.innerHTML=content+(attr==='seat'?'<span class="glassMeter"><i></i></span>':'');
  b.line=b.querySelector('.labelLine');b.timer=b.querySelector('time');b.bar=b.querySelector('.glassMeter i');
  parent.append(b);return b;
}
function initNotes(deck){
  if(!deck.stations)deck.stations=roles.map((r,i)=>noteButton(deck,'seat',i,
    `<b>${r.name}</b><time></time><span class="labelLine"></span>`));
  const key=transfers.map(t=>t.e.i+'.'+t.to).join('/');
  if(key!==deck.key){
    deck.key=key;
    for(const old of deck.querySelectorAll('.parcelGlass'))old.remove();
    deck.cases=transfers.map((p,i)=>{
      const id=p.node.dataset.work;
      const b=noteButton(deck,'cargo',i,`<span class="flightType">${id?'#'+id+' ':''}${flightLabel(p)}</span><time></time>
        <b>${esc(flightSubject(p))}</b><span class="labelLine"></span>`);
      b.classList.toggle('return',p.node.dataset.output==='true');
      b.setAttribute('aria-label',flightLabel(p)+' · '+flightSubject(p)+' · '+roles[p.from].name+' to '+roles[p.to].name);
      return b;
    });
  }
  transfers.forEach((p,i)=>{p.note=deck.cases[i]});
}
function stationMeters(svg,deck){
  const c=cycle(),e=log[idx];
  for(const node of svg.plants){
    const i=+node.dataset.seat,b=deck.stations[i],[status,job]=labels[i],trip=incomingFor(i);
    const waiting=job&&inTravel(job);
    if(job)node.classList.toggle('working',!waiting);
    if(i<=1)node.classList.toggle('alarm',lit(e)&&received(e,i)&&(i===0||known(c.fix)));
    let value=job?completed(job):0,due=job?elapsed(remaining(job)):'',title=job?jobCaption(job).split(' · ')[0]:status;
    if(i===0){
      const jobs=ledgerJobs(c),done=jobs.filter(j=>received(j.end)).length;
      if(jobs.length){value=done/jobs.length;due=done+'/'+jobs.length}
    }else if(!job&&c.jobs.some(j=>j.r===i&&known(j.end)))value=1;
    if(trip){
      title='Incoming';due=elapsed(trip.arrival-clock);value=flightFraction(trip);
    }else if(waiting){
      title='Queued';due='';value=0;
    }
    b.classList.toggle('incoming',!!trip);
    b.classList.toggle('selected',seat===i);
    b.classList.toggle('busy',!!trip||!!job||i===0&&!!work.length);
    showMeter(b,title,due,value);
  }
}
function layoutFrame(svg,deck){
  const frame=deck.getBoundingClientRect(),view=svg.getBoundingClientRect();
  const scale=Math.min(view.width*camera.zoom/1120,view.height*camera.zoom/floorHeight());
  if(!scale||!frame.width)return;
  const dx=view.left-frame.left+view.width/2-camera.x*scale;
  const dy=view.top-frame.top+view.height/2-(camera.y-(exploded?15:0))*scale;
  const bounds=[3,Math.max(3,view.top-frame.top),frame.width-3,Math.min(frame.height,view.bottom-frame.top)-3];
  const obstacles=[];
  for(const el of document.querySelectorAll('#art .camera,#art .plate-top,#detail:not([hidden])')){
    const box=el.getBoundingClientRect();
    if(!box.width||box.top>=frame.bottom||box.bottom<=frame.top)continue;
    const rect=[box.left-frame.left-5,box.top-frame.top-4,box.right-frame.left+5,box.bottom-frame.top+4];
    if(el.id==='detail'&&rect[2]>frame.width-40&&rect[0]>300)bounds[2]=Math.min(bounds[2],rect[0]-3);
    else obstacles.push(rect);
  }
  const point=(x,y)=>[x*scale+dx,y*scale+dy];
  const narrow=bounds[2]-bounds[0]<680||scale<.56,phone=frame.width<540;
  deck.classList.toggle('narrow',narrow);deck.classList.toggle('phone',phone);
  const actors=centers.map(([x,y],i)=>{
    const [u,v]=point(x,y);
    const base=aimPoint(origins[i]),k=lensScale(base[1]);
    const roof=project(base,(i===0?122:i===1?106:84)*.92);
    return [u,v,Math.max(0,y-roof[1])*scale,k*scale];
  });
  const width=phone?86:narrow?110:135,height=phone?35:narrow?41:46;
  // Keep a tap target clear in the centre of each building, even side-on.
  const taken=obstacles.slice();
  for(const [x,y,roof,size] of actors){
    const mid=y-roof*.32,pad=Math.min(19,24*size);
    if(x>=0&&x<bounds[2]&&mid>=bounds[1]&&mid<=bounds[3])taken.push([x-pad,mid-pad,x+pad,mid+pad]);
  }
  // Reserve the first case-length outside a gate, so the station timer
  // doesn't sit over the box at hand-off. This stays still while it travels.
  if(pairedPlan())for(const p of transfers){
    if(p.local)continue;
    for(const incoming of [false,true]){
      const [x,y]=ground(gatePoint(p,incoming)),[u,v]=point(x,y);
      const pad=Math.min(66,21*scale);
      if(u>=0&&u<bounds[2]&&v>=bounds[1]&&v<=bounds[3]+pad)
        taken.push([u-pad,v-pad*1.45,u+pad,v+pad*.35]);
    }
  }
  for(const [i,[x,y,roof,size]] of actors.entries()){
    const b=deck.stations[i];
    if(x+95*size<0||x-95*size>frame.width||y+50*size<bounds[1]||y-roof>bounds[3]){
      b.hidden=true;continue
    }
    // Anchor at the outside edge of the plant. Leave the centre of the loop to parcels.
    const above=y<point(camera.x,camera.y)[1];
    const atTop=y-roof-height-9;
    const top=above?atTop:y+97*size*camera.tilt+8;
    const side=above&&atTop<bounds[1]?x+(x>bounds[2]*.65?-width-62*size:62*size):x-width/2;
    const rect=noteSlot(side,top,width,height,bounds,taken,false);
    placeNote(b,rect);
    taken.push(rect);
  }
  return {scale,point,bounds,taken,phone,narrow,frame};
}
// Prefer a short vertical stem. Resolve a shared exit by sliding sideways or
// stacking upwards, never by reversing the side of the moving case.
function noteSlot(left,top,w,h,[l,t,r,b],taken,flying,old){
  const px=clamp(left,l,r-w),py=clamp(top,t,b-h);
  let best,score=Infinity;
  const xs=[px],ys=[py];
  if(flying){
    xs.push(clamp(left-w/2+8,l,r-w),clamp(left+w/2-8,l,r-w));
    ys.push(clamp(top+7,t,b-h));
  }
  for(const ob of taken){
    xs.push(clamp(ob[0]-w-4,l,r-w),clamp(ob[2]+4,l,r-w));
    ys.push(clamp(ob[1]-h-4,t,b-h));
    if(!flying||ob[3]+4<=py+7)ys.push(clamp(ob[3]+4,t,b-h));
  }
  if(old){xs.push(clamp(left+old[0],l,r-w));ys.push(clamp(top+old[1],t,b-h))}
  for(const y of ys){
    if(flying&&y>py+7)continue;
    for(const x of xs){
      const dist=Math.abs(x-px)+Math.abs(y-py)*(flying?1.12:1.5)
        +(flying?Math.max(0,Math.abs(x-left)-w*.46)*1.6:0);
      const inertia=old?Math.min(32,.8*(Math.abs(x-left-old[0])+Math.abs(y-top-old[1]))):0;
      let cost=dist+inertia;
      if(cost>=score)continue;
      for(const a of taken){
        const u=Math.min(x+w+3,a[2])-Math.max(x-3,a[0]),v=Math.min(y+h+3,a[3])-Math.max(y-3,a[1]);
        if(u>0&&v>0)cost+=150+u*v;
        if(cost>=score)break;
      }
      if(cost<score){score=cost;best=[x,y,x+w,y+h]}
      if(score===0)return best;
    }
  }
  return best;
}
function placeNote(b,rect){
  b.hidden=false;
  b.style.transform='translate3d('+rect[0].toFixed(2)+'px,'+rect[1].toFixed(2)+'px,0)';
}
function alignFloor(hit){
  const svg=$('factory'),deck=$('flightDeck');if(!svg||!deck||!centers||!labels.length||mode!=='floor'||editing)return;
  watchFloor();
  if(deck.trips!==transfers){initNotes(deck);deck.trips=transfers}
  const key=[svg.getAttribute('viewBox'),exploded,svg.floorSize,log[idx].s,seat<0&&!parcel].join('/');
  if(key!==svg.labelKey){
    svg.plants=[...svg.querySelectorAll('.machine')];
    svg.arrangement=layoutFrame(svg,deck);
    if(!svg.arrangement)return;
    svg.labelKey=key;
  }
  stationMeters(svg,deck);
  const {bounds,scale,point,taken,phone,narrow,frame}=svg.arrangement;
  const used=taken.slice(),show=[];
  // In Firefox pointerover can precede the corresponding :hover state.
  const hover=hit?.dataset?.cargo!=null?hit:deck.querySelector('.parcelGlass:hover:not([hidden])');
  const active=hover?transfers[+hover.dataset.cargo]:transfers.find(p=>p.visible&&p.node.matches(':hover,:focus-visible'));
  for(const p of transfers){
    const b=p.note;
    b.hidden=!p.visible;
    const lit=p.visible&&(active?active===p:p.node.classList.contains('tracked'));
    p.node.classList.toggle('pointed',!!lit);
    b.classList.toggle('pointed',!!lit);
    p.belt.classList.toggle('pointed',!!lit);
    p.belt.classList.toggle('subdued',!!active&&active!==p);
    if(!p.visible)continue;
    const next=svg.plants.find(m=>centers[+m.dataset.seat][1]>p.depthY+1)||$('ports');
    if(p.node.depth!==next){
      const focused=p.node===document.activeElement;
      svg.insertBefore(p.node,next);p.node.depth=next;
      if(focused)p.node.focus({preventScroll:true});
    }
    const [x,y]=point(p.cx,p.cy);
    if(x<-15||x>frame.width+15||y<bounds[1]-12||y>bounds[3]+12){b.hidden=true;continue}
    const half=Math.max(7,(p.anchor[3]-p.anchor[1])*scale/2);
    const side=Math.max(11,(p.anchor[2]-p.anchor[0])*scale/2);
    used.push([x-side,y-half,x+side,y+half]);show.push({p,x,y,half});
  }
  for(const [i,b] of deck.stations.entries()){
    b.classList.toggle('endpoint',!!active&&(active.from===i||active.to===i));
  }
  const w=phone?110:narrow?124:158,h=phone?40:narrow?45:52;
  // Set the most constrained notes first, with stable order at a shared exit.
  show.sort((a,b)=>a.y-b.y);
  for(const {p,x,y,half} of show){
    const b=p.note,left=x-w/2,top=y-half-h-12;
    const rect=noteSlot(left,top,w,h,bounds,used,true,b.offset);
    used.push(rect);
    b.offset=[rect[0]-left,rect[1]-top];
    placeNote(b,rect);
    const u=clamp(x,rect[0]+6,rect[2]-6),v=rect[3];
    const len=y-half>v?Math.hypot(x-u,y-half-v):0;
    b.style.setProperty('--stem-x',(u-rect[0])+'px');
    b.style.setProperty('--stem-h',Math.max(0,len-1)+'px');
    b.style.setProperty('--stem-angle',Math.atan2(u-x,y-half-v)+'rad');
    const timed=Number.isFinite(p.arrival);
    showMeter(b,roles[p.from].name+' → '+roles[p.to].name,timed?elapsed(p.arrival-clock):'');
  }
}
let watchedFloor;
const observeFloor=new ResizeObserver(()=>{
  const svg=$('factory');if(!svg||mode!=='floor'||editing)return;
  svg.floorSize=(svg.floorSize||0)+1;alignFloor();
});
function watchFloor(){
  const floor=$('factory');if(!floor||floor===watchedFloor)return;
  observeFloor.disconnect();observeFloor.observe(floor);watchedFloor=floor;
}
for(const event of ['pointerover','pointerout','focusin','focusout']){
  document.addEventListener(event,ev=>{
    const hit=ev.target.closest?.('.cargo,.parcelGlass');
    if(run||editing||!hit)return;
    if(event.endsWith('out'))requestAnimationFrame(()=>alignFloor());else alignFloor(hit);
  });
}
