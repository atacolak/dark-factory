const travel={
  '01':[.635,.8],'02':[.59,.78],'03':[.52,.75],'04':[.55,.79],
  '10':[.21,.48],'20':[.21,.48],'30':[.24,.56],'40':[.21,.61],
  '42':[.61,.78],'13':[.25,.775],'14':[.25,.775]
};
// Transport is an illustration over the recorded clock. A single fan-out
// uses the longest branch first, at fixed speed and separate release times.
// Derive the order from the original recipients, so it survives a seek.
const trackLength=points=>points.slice(1).reduce((n,b,i)=>n+floorDistance(points[i],b),0);
function travelTimes(p){
  const e=p.e;
  const post=taskPosts.get(e);
  const sent=e.k==='OPEN'&&post?Math.max(e.time,sec(post.at)):e.time;
  const stop=e.k==='OPEN'?Math.min(...cycle().jobs.filter(j=>j.start===e).map(j=>j.end.time)):
    log[e.i+1]?.time??e.time+1;
  const paths=routes(e).map(r=>({r,length:trackLength(railEnds({from:p.from,to:r,points:trackPoints(p.from,r)}))})).sort((a,b)=>b.length-a.length);
  const rank=Math.max(0,paths.findIndex(item=>item.r===p.to));
  const longest=paths[0]?.length||1;
  const span=Math.max(.1,stop-sent);
  // Keep a short approach and a clear dwell even on a long-running check.
  const time=Math.min(span*(e.k==='OPEN'?.91:.82),e.k==='OPEN'?68:360);
  const interval=longest/(1-Math.min(.41,(paths.length-1)*.135));
  const gap=paths.length>1?(interval-longest)/(paths.length-1):0;
  p.start=sent+time*(rank*gap/interval);
  p.arrival=p.start+time*((paths[rank]?.length||longest)/interval);
  p.travelLength=paths[rank]?.length||longest;
}
// Chamfered, stackable case in the same perspective as the belt.
// The lid and latch survive a reply. Its shell reflects the current record.
// Clip in the plane of the actual door before projecting. A screen-space
// mask makes a case float on the door when viewed from the front.
function outsideGate(pts,[a,b,c]){
  const out=[],side=([x,y])=>a*x+b*y+c;
  let q=pts.at(-1),u=side(q);
  for(const r of pts){
    const v=side(r);
    if((v>=0)!==(u>=0))out.push(q.map((x,i)=>x+(r[i]-x)*u/(u-v)));
    if(v>=0)out.push(r);
    q=r;u=v;
  }
  return out;
}
function shapeParcel(p,base,gate){
  const ink='var(--ink)',paper='var(--paper)',accent='var(--accent)';
  const warm=!p.reply||['BUILD','FAIL','FIX'].includes(p.e.k);
  const shell=warm?accent:'var(--rim)';
  const h=p.reply&&p.e.k!=='BUILD'?10.5:13;
  const sx=nearX(base),sy=nearY(base),lens=localLens(base);
  const k=lensScale(base[1]);
  const point=([x,y,z])=>{
    const [u,v]=lens(x*sx-y*sy,x*sx+y*sy,z);
    return [u/k,v/k];
  };
  const cut=gate&&[(gate.dx+gate.dy)*sx,(gate.dy-gate.dx)*sy,gate.distance-10];
  const polygon=pts=>{
    const visible=cut?outsideGate(pts,cut):pts;
    return visible.length>2?chain(visible.map(point))+'Z':'';
  };
  const face=(pts,color,stroke='none',width=.55)=>{
    const d=polygon(pts);
    if(p.faces){p.faces[part++].setAttribute('d',d);return ''}
    return `<path d="${d}" fill="${color}" stroke="${stroke}" stroke-width="${width}"/>`;
  };
  const ring=(r,z)=>{
    const a=r-1.15;
    return [[-a,-r,z],[a,-r,z],[r,-a,z],[r,a,z],[a,r,z],[-a,r,z],[-r,a,z],[-r,-a,z]];
  };
  function layer(r,z,top,front,side){
    const a=ring(r,z),b=ring(r,top);
    return [2,3,4].map(i=>face([a[i],a[i+1],b[i+1],b[i]],i===4?front:side,ink,.45)).join('');
  }
  const label=(x,y,w,d,color)=>face([[x,y,h],[x+w,y,h],[x+w,y+d,h],[x,y+d,h]],color);
  const latch=(x,z,w,d,color)=>face([[x,6.3,z],[x+w,6.3,z],[x+w,6.3,z+d],[x,6.3,z+d]],color);
  const model=p.art||p.node.querySelector('g[stroke]');
  let part=0;
  const html=layer(6.6,0,2.2,ink,ink)+face(ring(6.6,2.2),'var(--shade)',ink)
    +layer(6.3,2.2,h-2.2,shell,`color-mix(in srgb,${shell} 67%,${ink})`)
    +[-4.45,4].map(x=>latch(x,2.6,.45,h-5.3,ink)).join('')
    +latch(-2.6,h/2-.95,5.2,2,'var(--shade)')+latch(-2,h/2-.55,2.9,.9,ink)
    +layer(6.6,h-2.2,h,'var(--fog)','var(--shade)')+face(ring(6.6,h),paper,ink,.65)
    +label(-4.2,-3.1,8.4,6.2,'var(--fog)')+label(-3.55,-2.5,4.6,.55,ink)
    +[-3.5,-2.56,-1.25,-.35].map((x,i)=>label(x,-.7,i===1 ? .8 : .46,3,ink)).join('')
    +label(1.3,-.55,2.35,2.35,warm?accent:ink);
  if(!p.faces){
    model.setAttribute('stroke-linejoin','round');model.innerHTML=html;
    p.faces=model.children;
    const shadow=p.node.querySelector(':scope > path');
    p.art=model;p.shadow=shadow;p.hit=p.node.querySelector('circle');
  }
  p.shadow.setAttribute('d',polygon(ring(7.8,0)));
  // The lid and foot have the widest outline. Compute their extents in
  // the same projection as the faces, without forcing an SVG layout.
  const hull=[...ring(6.6,0),...ring(6.6,h)].map(point);
  const xs=hull.map(a=>a[0]),ys=hull.map(a=>a[1]);
  const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
  p.crate=[(l+r)/2,(t+b)/2,(r-l)/2,(b-t)/2];
}

function setTravel(p,i){
  [p.railStart,p.railEnd]=planName==='original'?(travel[''+p.from+p.to]||[.235,.765]):[.30,.70];
  p.intake=motionOK();
  p.reply=p.from===p.e.r&&cycle().jobs.some(j=>j.end===p.e&&j.r===p.from);
  p.copy=p.reply&&!p.job&&p.to!==0;
  p.delay=0;
  if(pairedPlan()){travelTimes(p);p.guide=railGeometry(railEnds(p))}
  else if(p.copy)p.delay=.16+.38*routes(p.e).filter(to=>to!==0).indexOf(p.to);
  if(p.local&&pairedPlan()){
    p.node.style.display=p.belt.style.display='none';
    for(const k of [2*i,2*i+1])$('ports').children[k]?.replaceChildren();
    return;
  }
  shapeParcel(p,aimPoint(p.points[0]));
  p.exit=railPort(p,2*i,false);
  p.entry=railPort(p,2*i+1,true);
  if(!p.entry&&!p.exit)return;
  const box=document.createElementNS(p.node.namespaceURI,'g');
  p.node.insertBefore(box,p.node.querySelector('circle'));
  box.append(p.shadow,p.art);
  p.box=box;
  if(!pairedPlan()&&p.exit&&!p.reply)p.sibling=transfers.slice(0,i).find(q=>q.exit&&q.e===p.e&&q.from===p.from&&
    Math.hypot(q.exit.x-p.exit.x,q.exit.y-p.exit.y)<6);
}

function installGates(){
  const gates=[];
  for(let r=0;r<roles.length;r++){
    for(const incoming of [false,true]){
      const points=[origins[r],...lead(r,incoming)];
      const [x,y]=ground(gatePoint({points},false));
      const g=document.createElementNS($('ports').namespaceURI,'g');
      const dock=mountIntake(r,g,points,floorDistance(...points),x,y,Number(incoming));
      gates.push(dock);
    }
  }
  return gates;
}
let fixedGates;

function railPort(p,k,incoming){
  const port=$('ports').children[k];
  if(!port)return; // Layout editing hides the ports.
  const points=incoming?p.points.slice().reverse():p.points;
  // Transport times depend on ground distance, not the lens. A perspective
  // projection preserves straight lines but changes ratios along them.
  const gate=gatePoint({points},false),[e,f]=ground(gate);
  const edge=floorDistance(points[0],gate)/floorDistance(points[0],points[1]);
  if(!(edge>0&&edge<=1))return;
  const lengths=points.slice(1).map(([a,b],j)=>floorDistance([a,b],points[j]));
  const fraction=edge*lengths[0]/lengths.reduce((a,b)=>a+b,0);
  if(incoming)p.railEnd=1-fraction;
  else p.railStart=fraction;

  if(fixedGates){
    port.replaceChildren();
    return fixedGates[2*(incoming?p.to:p.from)+Number(incoming)];
  }
  if(!p.intake)return;
  const length=floorDistance(points[0],points[1]);
  if(length*(1-edge)<10)return; // A custom bend may be too close to the port.
  if(!incoming)p.railStart+=10*fraction/(length*edge);
  // Separate clips let two packages use one physical door.
  const prior=transfers.slice(0,Math.floor(k/2)).flatMap(q=>[q.entry,q.exit])
    .find(d=>d&&Math.hypot(d.x-e,d.y-f)<.01);
  if(prior){
    port.replaceChildren();
    const clip=prior.clip.cloneNode(true);
    clip.id='mouth-'+k;
    port.append(clip);
    return {...prior,clip,shared:true};
  }
  return mountIntake(incoming?p.to:p.from,port,points,length,e,f,k);
}

// Draw the intake along the last rail. Its lip hides the crate, but the
// original package button stays on the floor and can still be inspected.
function mountIntake(role,port,points,length,x,y,k){
  const [[a,b],[c,d]]=points;
  const dx=(c-a)/length,dy=(d-b)/(.48*length);
  const mouth=aimPoint(gatePoint({points},false)),lens=localLens(mouth);
  const pt=(s,w,z)=>lens(dx*s-dy*w,dy*s+dx*w,z);
  const [ax,ay]=pt(1,0,0),near=cameraSide(mouth,-dy,dx)>=0?19:-19,front=cameraSide(mouth,dx,dy)>0;
  const face=(pts,color)=>`<path d="${chain(pts)}Z" fill="${color}"/>`;
  const l=pt(10,-near,22),r=pt(10,near,22),base=pt(10,near,0);
  const wall=front?10:-19;
  port.setAttribute('transform',`translate(${x},${y})`);
  port.innerHTML=`<g stroke="var(--ink)" stroke-width="1.3">
    ${face([pt(wall,-near,0),pt(wall,-near,22),pt(wall,near,22),pt(wall,near,0)],front?'var(--ink)':'var(--fog)')}
    ${face([base,r,pt(-19,near,22),pt(-19,near,0)],'var(--shade)')}
    ${face([l,r,pt(-19,near,22),pt(-19,-near,22)],'var(--paper)')}
    ${[5,-4,-13].map(s=>`<path class="roller" d="${chain([pt(s,-near*.82,22),pt(s,near*.82,22)])}" stroke-width="4"/>`).join('')}
  </g>`;
  const station=document.querySelector(`.machine[data-seat="${role}"]`),housing=port.firstElementChild;
  if(pairedPlan()){
    const dir=k===1?-1:1;
    const [cx,cy]=centers[role];
    housing.classList.add('gateHousing');
    housing.dataset.gate=dir===1?'out':'in';
    housing.setAttribute('pointer-events','none');
    housing.setAttribute('transform',`translate(${x-cx},${y-cy})`);
    if(front)station.firstElementChild.append(housing);
    else station.querySelector('.halo').after(housing);
    // A raised chevron points into or out of the machine even when paused.
    const v=(a,b)=>pt(a,b,23);
    housing.insertAdjacentHTML('beforeend',`<path d="${chain([v(-6-dir*5,-9),v(-6+dir*5,0),v(-6-dir*5,9)])}" fill="none" stroke="var(--ink)" stroke-width="4"/>`);
    return {x,y,ax,ay,dx,dy,shared:true,rollers:housing.querySelectorAll('.roller')};
  }else if(!front){
    // Behind the unit, above the platform outline.
    const [cx,cy]=centers[role];
    housing.classList.add('rearIntake');housing.dataset.transfer=Math.floor(k/2);
    housing.setAttribute('pointer-events','none');
    housing.setAttribute('transform',`translate(${x-cx},${y-cy})`);
    station.querySelector('.halo').after(housing);
  }
  const rim=front?[base,r,l]:[l,r,base];
  const extend=([u,v])=>[u+ax*200,v+ay*200];
  const clip=document.createElementNS(port.namespaceURI,'clipPath');
  clip.id='mouth-'+k;
  clip.innerHTML=`<path d="${chain([...rim,extend(rim[2]),extend(rim[0])])}Z"/>`;
  port.append(clip);
  return {clip,x,y,ax,ay,rollers:housing.querySelectorAll('.roller')};
}

function lightRollers(dock,t){
  dock?.rollers.forEach((el,i)=>{
    const lit=t>i/4&&t<i/4+.52;
    if(lit||!dock.shared)el.setAttribute('stroke',lit?'var(--accent)':'var(--sub)');
  });
}

const railPosition=(p,at)=>ground(segment(p.points,p.railStart+(p.railEnd-p.railStart)*at));

// The door's movement is schematic. A notice uses the existing display
// interval and never creates work or advances a reply.
// Trapezoidal belt speed. Ease through each gate, cruise along the rail.
function freight(t){
  const edge=.16;
  if(t<edge)return t*t/(2*edge*(1-edge));
  if(t>1-edge)return 1-freight(1-t);
  return (t-edge/2)/(1-edge);
}
function dockPose(p,pos){
  const incoming=p.entry&&(!p.exit||pos>=.5);
  const {clip,x,y,ax,ay}=incoming?p.entry:p.exit;
  let pull=0,u=0,v=0,t=pos;
  if(!pairedPlan()){
    const k=incoming?clamp((pos-.65)/.17,0,1):0;
    pull=k*k*(3-2*k);
    const slide=incoming?29*pull:9*Math.max(0,1-pos/.09);
    u=ax*slide;v=ay*slide;t+=pull*(1-pos);
  }
  const raw=aimPoint(segment(p.points,p.railStart+(p.railEnd-p.railStart)*t));
  const [px,py]=project(raw);
  return {clip,dx:px-x,dy:py-y,u,v,px,py,pull,raw};
}
function atDock(p,at){
  // A second addressee gets a smaller copy, on its own recorded route.
  // Separate it from the main reply as they clear their respective doors.
  const pos=pairedPlan()?freight(at):clamp((at-p.delay)/(1-p.delay),0,1);
  if(pos>0)lightRollers(p.exit,1-pos/.13);
  lightRollers(p.entry,(pos-(pairedPlan()?.89:.67))/.11);
  p.pos=pos;
  const loop=pairedPlan();
  const {clip,dx,dy,u,v,px,py,pull,raw}=dockPose(p,pos);
  if(!p.lastPose||p.lastPose[0]!==raw[0]||p.lastPose[1]!==raw[1]){
    const distance=Math.min(pos,1-pos)*p.travelLength;
    const door=loop&&distance<22&&(pos>=.5?p.entry:p.exit);
    shapeParcel(p,raw,door&&{dx:door.dx,dy:door.dy,distance});
    p.lastPose=raw;
  }
  const show=p.copy?clamp(pos/.04,0,1):1;
  p.slide=[u,v];p.pull=pull;
  p.node.style.pointerEvents=show?'':'none';
  const size=lensScale(raw[1])*(!pairedPlan()&&p.copy?.76:1);
  p.caseScale=size;
  p.box.setAttribute('transform',`translate(${-u},${-v}) scale(${size})`);
  if(clip){
    clip.setAttribute('transform',`translate(${(u-dx)/size},${(v-dy)/size})`);
    p.box.style.clipPath=Math.hypot(dx,dy)<58*size?`url(#${clip.id})`:'';
  }
  p.box.style.opacity=show*clamp((1-pull)*12,0,1);
  return [px,py];
}

// Glass is a dark band capped in paper with light mullions. Light only
// those panes, individual louvres and the existing instruments.
function warmUnit(m){
  const unit=m.querySelector('.unit'),role=+m.dataset.seat;
  unit.classList.add('motionHot');
  const lamp=(el,prop)=>{
    const base=el.getAttribute(prop);
    el.style[prop]=`color-mix(in srgb,var(--accent) calc(var(--load,0) * 100%),${base})`;
    el.classList.add('motionLamp');
  };
  if(role<2){
    for(const pane of unit.querySelectorAll(':scope > path[fill="var(--sub)"]')){
      const front=pane.previousElementSibling,cap=pane.nextElementSibling;
      if(front?.getAttribute('fill')==='var(--ink)'&&cap?.nextElementSibling?.getAttribute('stroke')==='var(--fog)'){
        lamp(front,'fill');lamp(pane,'fill');
      }
      if(role===1&&cap?.getAttribute('stroke')==='var(--fog)'){
        for(let slat=cap;slat?.getAttribute('stroke')==='var(--fog)';slat=slat.nextElementSibling)lamp(slat,'stroke');
      }
    }
    if(role===0){
      const beacon=unit.querySelector('circle[fill="currentColor"]');
      if(beacon)lamp(beacon,'fill');
    }
  }
  if(role===4)for(const el of unit.querySelectorAll('path[stroke="var(--paper)"]'))lamp(el,'stroke');
  return unit;
}

function setStroke(p,m){
  p.unit=warmUnit(m);
  const tubes=[...p.unit.querySelectorAll(':scope > g[transform]')];
  if(p.to===1){
    // Emit at the two projected chimney mouths, behind the roof when occluded.
    p.smoke=[];
    for(const cap of [tubes[2],tubes[5]]){
      if(!cap)continue;
      for(let i=0;i<5;i++){
        const puff=document.createElementNS(cap.namespaceURI,'circle');
        puff.setAttribute('class','motionSmoke');
        puff.setAttribute('fill','var(--accent)');puff.setAttribute('stroke','none');
        puff.setAttribute('pointer-events','none');
        cap.append(puff);p.smoke.push(puff);
      }
    }
  }
  if(p.to===2&&tubes.length===21){
    // Each cylinder has a barrel, four rings, head and cap.
    p.pistons=[0,1,2].map(i=>tubes.slice(i*7,i*7+7));
    if(nearX(aimPoint(origins[p.to]))<0)p.pistons.reverse();
    for(const parts of p.pistons)for(const part of parts)part.classList.add('motionPiston');
  }
}

// Sample a repeating movement from the player, including Story's holds.
// No animation timer or remembered frame to drift on pauses and seeks.
let storyOffset=0,coordinator;
function machineStroke(p,seconds,active){
  if(p.smoke&&p.steaming!==active){
    for(const el of p.smoke)el.style.visibility=active?'':'hidden';
    p.steaming=active;
  }
  if(!active){
    if(p.device)p.device.style.opacity=0;
    if(!p.moving)return;
    for(const group of p.pistons||[])for(const part of group){
      part.style.translate='';
      for(const el of part.children){el.style.scale='';el.style.fill=''}
    }
    p.moving=false;
    return;
  }
  p.moving=true;
  const phase=(seconds/2.4)%1;
  p.smoke?.forEach((puff,i)=>{
    const t=(seconds/1.85+i*.2+(i>=5 ? .11 : 0))%1;
    const x=t*(10+6*Math.sin(5*i+4*t)),y=-(1+t*38)*vertical();
    puff.setAttribute('cx',x);puff.setAttribute('cy',y);
    puff.setAttribute('r',2.6+t*6.5);
    puff.setAttribute('opacity',Math.min(1,10*t)*(1-t)**1.4*.85);
  });
  p.pistons?.forEach((parts,i)=>{
    const t=(phase+1-i*.2)%1;
    const pressure=Math.sin(Math.PI*t)**2;
    const depth=(8+i*3)*pressure,travel=depth*vertical();
    parts.forEach((part,k)=>{
      const y=travel*(k>4||k===0?1:(k-1)/4);
      part.style.translate=`0px ${y}px`;
      if(k===0)for(const wall of part.querySelectorAll('path'))wall.style.scale=`1 ${1-depth/(29+i*9)}`;
    });
    parts[6].lastElementChild.style.fill=`color-mix(in srgb,var(--accent) ${100*pressure}%,var(--paper))`;
  });
  if(p.device){
    p.device.style.transform=`translateY(${-10*Math.cos(2*Math.PI*phase)*vertical()}px)`;
    p.device.style.opacity=.9;
  }
}

// Find the blocked part of the existing projected route. Sampling the
// drawing fraction includes bends and the door pull without a second clock.
function jumpAcross(a,others){
  const p=a.p;
  const traffic=others.filter(b=>b.p.from!==p.from);
  if(!traffic.length)return;
  // Sample B's actual turn and gate geometry. Only the old plan is fully
  // inside at .82. On the shared loop intake does not begin until .955.
  p.steps??=Array.from({length:pairedPlan()?101:83},(_,i)=>{
    const {px,py,u,v}=dockPose(p,i/100);
    return [px-u,py-v];
  });
  const [cx,cy]=p.crate;
  let lo,hi,top;
  for(let i=0;i<p.steps.length;i++){
    const [x,y]=p.steps[i];
    const hit=traffic.find(b=>Math.abs(x+cx*a.s-b.p.cx)<a.w+b.w+3&&Math.abs(y+cy*a.s-b.p.cy)<a.h+b.h+3);
    if(!hit)continue;
    if(lo==null||i-hi>5){
      if(hi!=null&&p.pos*100<=hi+1)break;
      lo=i;top=Infinity;
    }
    hi=i;top=Math.min(top,hit.p.cy-hit.h);
  }
  if(lo==null)return;
  const start=Math.max(0,(lo-1)/100),end=Math.min(1,(hi+1)/100);
  if(p.pos<=start||p.pos>=end)return;
  const mid=(start+end)/2,half=(end-start)/2;
  const t=clamp((p.pos-mid)/Math.min(half,.36/storyTime(log[idx])),-1,1);
  const pos=mid+half*clamp(t*1.5,-1,1);
  const {px,py,u,v}=dockPose(p,pos);
  const x=px-u+cx*a.s,y=py-v+cy*a.s;
  a.dx+=x-p.cx;a.dy+=y-p.cy;
  p.cx=x;p.cy=y;
  a.rise=Math.max(32,y+a.h+12-top)*(1-t*t);
}

// Keep parallel traffic in line on the shared part of the belt. A faster
// parcel crosses the gap in a short arc. Only its artwork leaves the belt.
function separateParcels(){
  const visible=[];
  for(const p of transfers){
    if(!p.visible){
      if(p.raised){
        p.art.removeAttribute('transform');p.shadow.removeAttribute('transform');
        p.shadow.setAttribute('opacity',.16);p.raised=false;
      }
      p.hit?.removeAttribute('transform');
      continue;
    }
    const [x,y,w,h]=p.crate,s=p.caseScale??1;
    const [u,v]=p.slide||[0,0];
    p.cx=p.xy[0]-u+x*s;p.cy=p.xy[1]-v+y*s;
    visible.push({p,w:w*s,h:h*s,s,dx:0,dy:0,rise:0});
  }
  visible.sort((a,b)=>Number(a.p.to===0)-Number(b.p.to===0)||a.p.e.i-b.p.e.i);
  for(const [i,a] of visible.entries()){
    const p=a.p;
    for(const b of visible.slice(i+1)){
      const q=b.p;
      if(p.from!==q.from||!p.exit||!q.exit)continue;
      const {ax,ay,x,y}=p.exit;
      if(Math.hypot(x-q.exit.x,y-q.exit.y)>6)continue;
      const length=Math.hypot(ax,ay),u=ax/length,v=ay/length;
      const dx=q.cx-p.cx,dy=q.cy-p.cy;
      const d=dx*u+dy*v;
      const span=Math.min((a.w+b.w+2)/Math.abs(u),(a.h+b.h+2)/Math.abs(v));
      if(Math.abs(d)>=span||Math.abs(dx*v-dy*u)>5)continue;
      const t=clamp(d/2,-1,1);
      const gap=span*(p.intake?clamp(t*1.5,-1,1):d<0?-1:1)-d;
      const room=Math.max(0,(q.cx-x)*u+(q.cy-y)*v);
      const trail=Math.max(0,-gap-room);
      const lead=gap+trail;
      a.dx+=trail*u;a.dy+=trail*v;
      b.dx+=lead*u;b.dy+=lead*v;
      if(p.intake)b.rise=(a.h+b.h+4+span*Math.abs(v))*(1-t*t);
    }
  }
  for(const a of visible){a.p.cx+=a.dx;a.p.cy+=a.dy}
  // A returning case clears the whole group in one hop. Compute the arc
  // from current projections, so repeat, pause and seek need no history.
  for(const [i,a] of visible.entries()){
    const p=a.p,earlier=visible.slice(0,i);
    if(!p.intake||!p.box){
      // Reduced motion uses flat spacing and never lifts the parcel.
      for(const b of earlier.sort((a,b)=>a.p.cx-b.p.cx)){
        if(Math.abs(p.cy-b.p.cy)>=a.h+b.h+2||Math.abs(p.cx-b.p.cx)>=a.w+b.w+2)continue;
        const slide=b.p.cx+a.w+b.w+2-p.cx;
        p.cx+=slide;a.dx+=slide;
      }
      continue;
    }
    if(!p.job)jumpAcross(a,earlier);
    // Also clear a parcel already in mid-hop or a bend in a rotated view.
    earlier.sort((a,b)=>(b.p.cy-b.rise)-(a.p.cy-a.rise));
    for(const b of earlier){
      if(Math.abs(p.cx-b.p.cx)>=a.w+b.w+1)continue;
      const overlap=p.cy-a.rise-(b.p.cy-b.rise);
      if(Math.abs(overlap)<a.h+b.h+1)a.rise+=a.h+b.h+1+overlap;
    }
  }
  for(const {p,w,h,s,dx,dy,rise} of visible){
    if(rise>4){
      p.box.style.clipPath='';
    }
    p.depthY=p.cy-p.crate[1]*s;
    p.cy-=rise;
    // p.xy is always the rail location. The case, its hit circle and the
    // shadow are drawn in different local coordinate systems.
    if(dx||dy||rise||p.raised){
      p.art.setAttribute('transform',`translate(${dx/s},${(dy-rise)/s})`);
      p.shadow.setAttribute('transform',`translate(${dx/s},${dy/s})`);
      p.shadow.setAttribute('opacity',.16/(1+rise/40));
      p.raised=!!(dx||dy||rise);
    }
    p.hit.setAttribute('transform',`translate(${p.cx-p.xy[0]},${p.cy-p.xy[1]-p.hit.cy.baseVal.value})`);
    p.anchor=[p.cx-w-3,p.cy-h-3,p.cx+w+3,p.cy+h+3];
  }
}

function moveTraffic(){
  if(mode!=='floor'||!$('factory'))return;
  const loop=pairedPlan(),animate=motionOK();
  if(transfers.some(p=>p.intake!=null&&p.intake!==animate)){
    showTraffic(log[idx],true);paintParcel();storyFocus();return;
  }
  const seconds=pace==='story'?storyOffset+progress*storyTime(log[idx]):(clock-first)/speed;
  const phaseOffset=animate?seconds*23%26:0;
  if(coordinator){
    const phase=seconds/2.4%1;
    const {signal,unit}=coordinator;
    unit.style.setProperty('--load',1);
    signal.style.transform=`scale(${.35+3.1*phase})`;
    signal.style.opacity=animate?Math.min(1,phase*12)*(1-phase):0;
  }
  if(fixedGates)for(const d of fixedGates)lightRollers(d,-1);
  for(const p of transfers){
    const at=loop?clamp((clock-p.start)/(p.arrival-p.start),0,1):p.job?completed(p.job):progress;
    const local=loop&&p.local;
    const before=loop&&clock<p.start;
    const inside=loop&&(local||at>=1);
    const stopped=loop&&(before||inside||editing);
    p.node.style.visibility=stopped?'hidden':'';
    p.node.setAttribute('tabindex',stopped?'-1':'0');
    p.belt.style.visibility=stopped?'hidden':'';
    if(loop&&!stopped){
      const width=p.belt.classList.contains('tracked')?10:7;
      if(p.dash!==phaseOffset||p.width!==width){
        p.belt.setAttribute('d',railMarks(p.guide,width,11,15,phaseOffset));
        p.dash=phaseOffset;p.width=width;
      }
    }else if(!loop)p.belt.style.strokeDashoffset=-phaseOffset;
    if(!local){
      const [x,y]=p.box?atDock(p,at):railPosition(p,at);
      if(p.sibling){
        const a=p.sibling.node.transform.baseVal[0].matrix;
        const apart=Math.hypot(a.e-x,a.f-y);
        p.node.style.opacity=clamp((apart-14)/12,0,1);
        if(apart<=14)p.node.style.pointerEvents='none';
      }
      p.xy=[x,y];
      p.visible=!stopped&&p.node.style.display!=='none'&&p.node.style.opacity!=='0'&&p.box?.style.opacity!=='0';
      p.node.setAttribute('transform',`translate(${x.toFixed(2)},${y.toFixed(2)})`);
    }
    if(p.unit){
      const start=local?p.e.time:p.arrival;
      const processing=loop?clock>=start:at>=.735;
      const level=loop?1:clamp((at-.735)/.075,0,1);
      p.unit.style.setProperty('--load',processing?level:0);
      if(animate)machineStroke(p,seconds,processing);
    }
    if(p.release)p.release.style.setProperty('--load',Math.max(0,1-progress/.16));
  }
  if(parcel&&$('packetTravel')){
    const trip=loop&&transfers.find(p=>!p.local&&p.e===parcel.e&&p.to===parcel.to&&clock<p.arrival);
    const target=$('packetTravel');
    target.hidden=!trip;
    if(trip){
      const label=clock<trip.start?'Dispatch in':'Arrives in';
      const time=elapsed((clock<trip.start?trip.start:trip.arrival)-clock);
      if(target.firstChild.textContent!==label)target.firstChild.textContent=label;
      if(target.lastChild.textContent!==time)target.lastChild.textContent=time;
    }
  }
  for(const row of all('[data-transit]')){
    const j=work.find(j=>j.end.i===+row.dataset.transit);
    if(j){
      const p=transfers.find(t=>t.job===j),travel=inTravel(j);
      const text=travel?(clock<p.start?'Queued':'Arrives in '+elapsed(p.arrival-clock)):'Processing';
      if(row.textContent!==text)row.textContent=text;
      row.closest('.wip')?.classList.toggle('receiving',travel);
    }
  }
  if(!editing){separateParcels();alignFloor()}
  motionAudio();
  if(!scrubbing)refreshActivity();

  for(const el of all('[data-remaining]')){
    const d=log[+el.dataset.remaining].time-clock;
    const text=d<=0?'now':elapsed(d);
    if(el.textContent!==text)el.textContent=text;
  }
  for(const el of all('[data-since]')){
    const text=elapsed(Math.floor(clock-log[+el.dataset.since].time));
    if(el.textContent!==text)el.textContent=text;
  }
  for(const el of all('[data-bar]')){
    const job=cycle().jobs.find(j=>j.end.i===+el.dataset.bar);
    if(job){
      const trip=inTravel(job)&&transfers.find(p=>p.job===job);
      el.style.transform='scaleX('+(trip?flightFraction(trip):completed(job))+')';
    }
  }
}
function reactToRecord(e){
  for(const old of all('.rearIntake,.motionSmoke,.gateHousing'))old.remove();
  for(const unit of all('.motionHot')){
    unit.style.removeProperty('--load');unit.classList.remove('motionHot');
    for(const el of unit.querySelectorAll('.motionLamp')){
      el.style.fill='';el.style.stroke='';el.classList.remove('motionLamp');
    }
    for(const part of unit.querySelectorAll('.motionPiston')){
      part.style.translate='';part.classList.remove('motionPiston');
      for(const el of part.children){el.style.scale='';el.style.fill=''}
    }
  }
  storyOffset=log.slice(0,idx).reduce((t,event)=>t+storyTime(event),0);
  coordinator=null;
  for(const line of $('belts').children)line.style.animation='none';
  fixedGates=pairedPlan()&&!editing?installGates():null;
  transfers.forEach(setTravel);
  for(const m of all('.machine')){
    const i=+m.dataset.seat,j=nextForStation(i),kind=j?operation(j).kind:i===0&&work.length?'coordinate':e.r===i?'report':'idle';
    m.dataset.process=kind;
    const owner=transfers.find(p=>(p.entry||p.local)&&p.to===i&&(i===0?p.reply:j&&p.job===j));
    // No simulated work for reminders, rebroadcasts or courtesy copies.
    const sent=transfers.find(p=>p.exit&&p.from===i&&p.reply&&p.e===e);
    if(owner)setStroke(owner,m);
    else if(sent)sent.release=warmUnit(m);
    const device=m.querySelector('.scan,.press,.signal');
    if(device){
      device.removeAttribute('style');
      for(const line of device.children)line.style.strokeWidth='';
      device.style.animation='none';
      device.style.opacity=0;
      if(i===0&&!editing&&(kind==='coordinate'||owner||e.r===0)){
        coordinator={signal:device,unit:owner?.unit||warmUnit(m)};
        device.style.color='var(--accent)';
        device.style.display='block';
      }else if(owner&&i>=3){
        owner.device=device;
        device.style.color='var(--accent)';
        if(i===4)device.style.filter='drop-shadow(0 1px 0 var(--ink))';
        for(const line of device.children)line.style.strokeWidth='3';
      }
    }
  }
}

// The preview's five short, deterministic sounds use no remote assets.
// No AudioContext until a user gesture, and no preference saved across loads.
function motionSounds(sr=48000){
  const bank={};
  let seed=4213;
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/2147483648-1};
  const sound=(name,duration,build)=>{
    const z=new Float32Array(Math.ceil(duration*sr));
    const tap=(at,f,vol,decay=.035,ring=0)=>{
      const i0=Math.round(sr*at);
      let a=0,b=0;
      for(let i=i0;i<z.length;i++){
        const t=(i-i0)/sr;
        const q=2*Math.PI*f*(t+.0016*(1-Math.exp(-t/.009))*(1-ring));
        const noise=rand();a+=.26*(noise-a);b+=.052*(noise-b);
        const pickup=1-Math.exp(-t/(.0016+ring*.0026));
        const env=Math.exp(-t/decay);
        const body=Math.sin(q)+(.58-ring*.32)*Math.sin(1.83*q)*env+.25*Math.sin(3.17*q)*env*env+.12*Math.sin(5.32*q)*env**3;
        z[i]+=vol*pickup*(body*env+(a-b)*(1.1-.7*ring)*Math.exp(-t/.012));
      }
    };
    const slide=(at,length,level)=>{
      let l=0,h=0;const j0=Math.round(sr*at);
      for(let i=j0;i<Math.min(z.length,j0+length*sr);i++){
        const t=(i-j0)/sr,u=t/length,noise=rand();
        l+=(noise-l)*.044;h+=(noise-h)*(.22-.12*u);
        z[i]+=level*(h-l)*Math.sin(Math.PI*u)**1.5*(.9+.1*Math.sin(Math.PI*2*28*t));
      }
    };
    build(tap,slide);
    const echo=Math.floor(.019*sr);
    for(let i=echo;i<z.length;i++)z[i]+=.055*z[i-echo];
    for(let i=0;i<Math.round(.018*sr);i++)z[z.length-1-i]*=i/(.018*sr);
    bank[name]=z;
  };
  sound('tick',.21,(tap)=>{tap(0,711,.045,.025,.4);tap(.045,932,.038,.031,.6)});
  sound('in',.38,(tap,slide)=>{slide(0,.21,.095);tap(.095,317,.078,.029);tap(.133,221,.035,.04)});
  sound('press',.59,(tap,slide)=>{slide(.002,.105,.073);tap(.057,139,.172,.066);tap(.102,269,.045,.038)});
  sound('out',.35,(tap,slide)=>{tap(.002,442,.072,.026);tap(.039,654,.044,.025);slide(0,.165,.060)});
  sound('FAIL',.76,(tap,slide)=>{slide(0,.14,.048);tap(.012,330,.097,.063,.65);tap(.142,196,.128,.085,.7);tap(.173,112,.044,.056)});
  sound('PASS',.96,(tap,slide)=>{slide(0,.145,.044);tap(.012,392,.083,.089,.9);tap(.137,587.33,.091,.131,.93);tap(.166,784,.022,.118,.94)});
  return bank;
}

const motionAudio=(()=>{
  let ctx,bank,enabled=false,pending=false,normal,paired,screen;
  let lastIndex=-1,lastTime=0,armed=false;
  const voices=new Set();
  const active=()=>onScreen&&!document.hidden&&(!desk||screen.classList.contains('front'));
  function silence(){
    for(const voice of voices)voice.stop();
    voices.clear();
  }
  function draw(){
    for(const button of [normal,paired]){
      if(!button)continue;
      button.title=enabled?'Turn sound off':'Turn sound on';
      button.setAttribute('aria-pressed',String(enabled));
      button.style.background=enabled?'var(--accent)':'var(--paper)';
      button.innerHTML=`<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <path d="M3 9h4l5-4v14l-5-4H3z"/><path d="${enabled?'M16 8q4 4 0 8M19 5q7 7 0 14':'M16 10l5 5m0-5-5 5'}"/></svg>`;
    }
  }
  async function toggle(){
    if(pending||!active())return;
    if(enabled){enabled=false;silence();draw();return}
    pending=true;
    try{
      ctx??=new AudioContext();
      await ctx.resume();
      if(!active()||ctx.state!=='running')return;
      if(!bank){
        bank={};
        for(const [name,samples] of Object.entries(motionSounds())){
          const buffer=ctx.createBuffer(1,samples.length,48000);
          buffer.copyToChannel(samples,0);bank[name]=buffer;
        }
      }
      lastIndex=idx;lastTime=clock;armed=!run&&progress===0;
      enabled=true;draw();
    }catch{toast('Sound unavailable in this browser.')}
    finally{pending=false}
  }
  function control(doc,id){
    const button=doc.createElement('button');
    button.type='button';button.id=id;button.setAttribute('aria-label','Sound');
    button.style.cssText='display:grid;place-items:center;flex:none;width:32px;height:32px;padding:0;border:1px solid var(--rim);color:var(--ink)';
    button.onclick=toggle;
    return button;
  }
  window.addEventListener('DOMContentLoaded',()=>{
    if(embedded)return;
    screen=inDesk?frameElement:$('app');
    normal=control(document,'motionSound');
    $('controls').append(normal);draw();
    // The comparison dialog replaces its own transport on each opening.
    // Only its active, clock-owning view may supply the button.
    const host=inDesk?parent.document:document,pair=host.getElementById('pair');
    const observer=new MutationObserver(()=>{
      if(!onScreen)return;
      const play=host.getElementById('pairPlay');
      if(!play)return;
      paired=control(host,'pairSound');
      play.after(paired);draw();
    });
    if(pair)observer.observe(pair,{childList:true});
    const stop=()=>{if(!run||!active())silence()};
    const state=new MutationObserver(stop);
    for(const el of [document.body,screen])state.observe(el,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',stop);
    window.addEventListener('pagehide',ev=>{
      silence();
      if(!ev.persisted){observer.disconnect();state.disconnect();ctx?.close()}
    });
  });
  function play(name){
    const voice=ctx.createBufferSource();
    voice.buffer=bank[name];voice.connect(ctx.destination);
    voice.onended=()=>voices.delete(voice);
    voices.add(voice);voice.start();
  }
  return ()=>{
    if(!enabled)return;
    const i=lastIndex,t=lastTime;
    lastIndex=idx;lastTime=clock;
    // Scrubbing pauses the real player. Redraws, mirrors and camera changes
    // never advance this clock. A direct link can start on an exact event.
    if(!run){armed=progress===0;return}
    if(!active()||!previous||clock<t||idx<i){armed=false;return}
    if(idx===i&&clock===t)return;
    const launch=idx!==i||armed;
    armed=false;
    const e=log[idx];
    if(pairedPlan()){
      if(launch&&['PASS','FAIL'].includes(e.k))return play(e.k);
      if(launch&&e.book?.checks.length&&e.book.checks.length>(ledgers().at(-2)?.book.checks.length||0))return play('tick');
      const crosses=at=>t<at&&clock>=at;
      for(const p of transfers){
        if(p.local||p.node.style.display==='none')continue;
        if(crosses(p.start)||launch&&p.start===e.time&&p.e===e)return play('out');
        if(crosses(p.arrival))return play(p.to===0&&p.reply?'tick':'in');
      }
      if(work.some(j=>j.r===1&&crosses(intakeTime(j)+.91*(j.end.time-intakeTime(j)))))play('press');
      return;
    }
    if(launch&&routes(e).length){
      if(e.k==='FAIL'||e.k==='PASS')return play(e.k);
      if(e.k!=='BUILD'||work.some(j=>j.start===e))return play('out');
    }
    for(const j of work){
      const span=j.end.time-j.start.time;
      const crosses=r=>t<j.start.time+r*span&&clock>=j.start.time+r*span;
      if(crosses(.74))return play('in');
      if(j.r===1&&crosses(.91))return play('press');
    }
  };
})();
