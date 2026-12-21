// Isometric drawing. Positions describe the five roles, never a physical measurement.
function drawFloor() {
  const paper='var(--paper)',ink='var(--ink)',edge='var(--sub)',light='var(--fog)',shadow='var(--shade)';
  const pt=(x,y,z=0)=>plane(x-y,x+y,z);
  centers=origins.map(ground);
  const sx=nearX(),sy=nearY();
  const path=(points,fill='none',width=1,color=ink,close=false)=>
    `<path d="M${points.map(p=>p.join(',')).join('L')}${close?'Z':''}" stroke="${color}" stroke-width="${width}" fill="${fill}"/>`;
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
    h*=vertical();const [a,b]=pt(x,y,z),t=b-h;
    return `<g transform="translate(${a},${t})" stroke="${ink}" stroke-width="1.2">
      <path d="M-${r} 0v${h}a${r} ${r*camera.tilt} 0 0 0 ${2*r} 0V0" fill="${f}"/>
      <path d="M${r*.45} 0v${h}" stroke="${edge}" stroke-width="${r*.55}" opacity=".25"/>
      <ellipse rx="${r}" ry="${r*camera.tilt}" fill="${paper}"/></g>`;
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
      +`<circle cy="-${123*vertical()}" r="4" fill="currentColor"/>`+(sy>0?box(25,32,55,7,2,4,neon,neon):'');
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
    `<g transform="translate(0,${-123*vertical()})"><circle class="signal" r="10" stroke="currentColor" fill="none" stroke-width="2"/></g>`,
    `<g class="press">${[-37,-17].map((x,i)=>line([x,-27,i?76:94],[x,-27,i?82:100],5,neon)).join('')}</g>`,
    `<g class="scan">${line([-31,12,55],[31,12,55],4,neon)}</g>`,
    `<g class="scan">${line([-17,33,46],[13,33,46],3,neon)}</g>`,
    `<g class="scan">${line([-35,16,44],[10,16,44],2,neon)}</g>`
  ];
  const plant=centers.map((p,i)=>[...p,i]).sort((a,b)=>a[1]-b[1]).map(([x,y,i])=>`<g class="machine" data-seat="${i}" data-pin="machine-${i}" role="button" tabindex="0" aria-label="Inspect ${DATA.roles[i].name}">
    <g transform="translate(${x},${y})"><path d="${chain([[-55,-55],[55,-55],[55,55],[-55,55]].map(([a,b])=>pt(a,b,-12)))}Z" fill="var(--shade)" opacity=".45"/>
    <path class="halo" d="${chain([[-60,-60],[60,-60],[60,60],[-60,60]].map(([a,b])=>pt(a,b,-4)))}Z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-dasharray="6 4"/>
    <g transform="scale(.92)">${deck()}<g class="unit">${machines[i]()}${sy>0||i<2?device[i]:''}</g></g></g>

    <path class="leader" pointer-events="none" fill="none"/>
    <g class="caption" transform="translate(${labels[i].join(',')})">
      <rect x="-6" y="-6" width="193" height="75" fill="${paper}"/>
      <rect width="23" height="23" fill="currentColor"/><text x="11.5" y="16.5" text-anchor="middle" fill="${paper}" font-size="13" font-family="Mono">0${i+1}</text>
      <text x="31" y="19" font-family="Head">${DATA.roles[i].name}</text>
      <text id="state${i}" visibility="hidden"/><text class="mapStatus" y="45" font-family="Sans" font-size="18"/>
      <text class="due" x="181" y="18" text-anchor="end" font-family="Mono" font-size="15"/>
      <rect class="progressBase" y="56" height="4" width="181" fill="var(--shade)"/>
      <rect id="fill${i}" y="56" height="4" width="0" fill="var(--accent)"/>
    </g></g>`).join('');
  return `<svg id="factory" viewBox="${cameraBox()}" data-angle="${cameraKey()}" xmlns="http://www.w3.org/2000/svg" stroke-linejoin="round">
    <defs><pattern id="hatch" patternUnits="userSpaceOnUse" width="5" height="5"><path d="M0 5L5 0" stroke="var(--rim)" stroke-width=".8"/></pattern>
    <pattern id="iso" patternUnits="userSpaceOnUse" width="64" height="30.72" x="3" y="4.52">
      <path d="M0 0L64 30.72M64 0L0 30.72" stroke="var(--ink)" stroke-width=".7" opacity=".13"/>
      <circle cx="32" cy="15.36" r="1.05" fill="var(--ink)" opacity=".20"/></pattern></defs>
    <g transform="${cameraMatrix()}"><rect x="-4096" y="-4096" width="8192" height="8192" fill="url(#iso)"/></g>
    <g id="tracks" fill="none">${beltNetwork()}</g>
    <g id="belts" fill="none" pointer-events="none"></g>
    ${plant}
    <g id="ports" pointer-events="none"></g><g id="packages"></g>${editHandles()}</svg>`;
}
const railEnds=p=>[gatePoint(p,false),...p.points.slice(1,-1),gatePoint(p,true)];
const intersects=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const inside=(a,b)=>a[0]>=b[0]&&a[2]<=b[2]&&a[1]>=b[1]&&a[3]<=b[3];
// Clip against each projected centreline inflated by the belt width. Stations
// and moving parcel labels share this test at every yaw and tilt.
function crossing([l,t,r,b],segments){
  for(const [x,y,dx,dy] of segments){
    let low=0,high=1;
    if(!dx){if(x<l||x>r)continue}
    else{
      const a=(l-x)/dx,c=(r-x)/dx;
      low=Math.max(low,Math.min(a,c));high=Math.min(high,Math.max(a,c));
    }
    if(high<low)continue;
    if(!dy){if(y>=t&&y<=b)return true}
    else{
      const a=(t-y)/dy,c=(b-y)/dy;
      if(Math.max(low,Math.min(a,c))<=Math.min(high,Math.max(a,c)))return true;
    }
  }
  return false;
}
// Resolve both kinds of labels in the same plane. Retain the chosen side until
// a belt, a roof or a viewport edge forces a change, including across redraws.
const mapSlots=new Map();
function placeLabel(key,anchor,w,h,layout,used,previous,compact=false){
  const {bounds,onTrack,scale}=layout;
  const x=(anchor[0]+anchor[2])/2,y=(anchor[1]+anchor[3])/2;
  if(!intersects(anchor,bounds)||w>bounds[2]-bounds[0]||h>bounds[3]-bounds[1])return;
  const gap=6/scale,dx=(anchor[2]-anchor[0]+w)/2+gap,dy=(anchor[3]-anchor[1]+h)/2+gap;
  const outward=x<515?-1:1;
  const choices=[[0,1],[0,-1],[outward,0],[-outward,0]];
  for(const a of [outward,-outward])for(const b of [1,-1]){
    choices.push([a,b*.54],[a*.54,b],[a,b]);
  }
  const check=(u,v)=>{
    const l=clamp(u-w/2,bounds[0],bounds[2]-w),t=clamp(v-h/2,bounds[1],bounds[3]-h);
    const rect=[l,t,l+w,t+h];
    if(used.some(b=>intersects(b,rect))||onTrack(rect))return;
    return rect;
  };
  // Follow the previous projected offset during a continuous movement. Slide
  // around an obstruction before switching sides. A seek starts a fresh fit.
  let px,py;
  const step=previous?Math.hypot(x-previous.x,y-previous.y)*scale:Infinity;
  if(step<32&&Math.abs(w/previous.w-1)<.25){
    px=x+(previous.left+previous.w/2-previous.x)*w/previous.w;
    py=y+(previous.top-previous.y)*w/previous.w+h/2;
    // At the door the box slides under its housing. Hold the label on clear
    // ground while it fades instead of flipping it over the station roof.
    if(previous.landing){
      const parked=check(previous.left+w/2,previous.top+h/2);
      if(parked)return parked;
    }
    const extent=Math.hypot(x-px,y-py)/Math.max(dx,dy);
    if(extent<2.25){
      // Ease a stretched leader back towards the crate as the belt moves.
      if(extent>1.2&&step){
        const pull=Math.min(.12,step*.025);
        const closer=check(px+(x-px)*pull,py+(y-py)*pull);
        if(closer)return closer;
      }
      const box=check(px,py);
      if(box)return box;
      for(const distance of [4,9,17,27]){
        const a=distance/scale;
        const signX=x<px?-1:1,signY=y<py?-1:1;
        for(const [u,v] of [[0,signY],[signX,0],[0,-signY],[-signX,0],[signX,signY],[-signX,-signY],[-signX,signY],[signX,-signY]]){
          const box=check(px+u*a,py+v*a);
          if(box)return box;
        }
      }
    }
  }
  let best,side,score=Infinity;
  const old=mapSlots.get(key);
  for(const [a,b] of choices){
    const box=check(x+dx*a,y+dy*b);
    if(!box)continue;
    const dist=Math.hypot((box[0]+box[2])/2-x,(box[1]+box[3])/2-y)*scale;
    const cost=dist+(px!==undefined?Math.hypot(box[0]+w/2-px,box[1]+h/2-py)*scale:old?Math.hypot(a-old[0],b-old[1])*60:0);
    if(cost<score){score=cost;best=box;side=[a,b]}
  }
  if(best){mapSlots.set(key,side);return best}
  // Dense turns and long, straight runs can occupy every immediate side.
  // Search progressively wider rings, then let the caller use a compact label.
  const span=Math.hypot(bounds[2]-bounds[0],bounds[3]-bounds[1]);
  for(let d=Math.min(dx,dy);d<span;d+=17/scale){
    const steps=Math.ceil(d*scale*.28);
    for(let i=0;i<steps;i++){
      const a=i*2*Math.PI/steps;
      const box=check(x+d*Math.sin(a),y+d*Math.cos(a));
      if(box)return box;
    }
  }
  // A narrow gap along an edge can fall between the radial samples.
  if(compact){
    for(let v=bounds[1]+h/2;v<bounds[3]+4/scale;v+=5/scale){
      for(let u=bounds[0]+w/2;u<bounds[2]+4/scale;u+=5/scale){
        const box=check(u,v);
        if(box)return box;
      }
    }
  }
}
// A hairline only spans the empty gap between a label and its own object.
function stem(line,box,anchor,scale,ox=0,oy=0){
  const x=(anchor[0]+anchor[2])/2,y=(anchor[1]+anchor[3])/2;
  const u=clamp(x,box[0],box[2]),v=clamp(y,box[1],box[3]);
  const a=clamp(u,anchor[0],anchor[2]),b=clamp(v,anchor[1],anchor[3]);
  const d=Math.hypot(a-u,b-v)*scale;
  line.setAttribute('d',d>10?`M${a-ox},${b-oy}L${u-ox},${v-oy}`:'');
}
function stationMeters(svg){
  const c=cycle();
  for(const node of svg.plants){
    const i=+node.dataset.seat,cap=node.querySelector('.caption');
    const [status,job]=labels[i],incoming=job&&inTravel(job);
    if(job)node.classList.toggle('working',!incoming);
    let value=job?completed(job):0,due=job?elapsed(remaining(job)):'';
    if(i===0){
      const jobs=ledgerJobs(c);
      const answered=jobs.filter(j=>received(j.end)).length;
      if(jobs.length){value=answered/jobs.length;due=answered+'/'+jobs.length}
    }else if(!job&&c.jobs.some(j=>j.r===i&&known(j.end)))value=1;
    const hot=node.matches(':hover,:focus-visible,.selected');
    const text=hot&&job&&typeof jobCaption==='function'?jobCaption(job):status;
    const e=log[idx],returning=i<=1&&e.r!==i&&!received(e,i);
    const desc=cap.querySelector('.mapStatus'),val=incoming?'Incoming':returning?'Reply incoming':text.length>20?status:text;
    if(i<=1)node.classList.toggle('alarm',lit(e)&&!returning&&(i===0||known(c.fix)));
    if(desc.textContent!==val)desc.textContent=val;
    const timer=cap.querySelector('.due');
    if(timer.textContent!==due)timer.textContent=due;
    cap.classList.toggle('detail',hot);
    if(!job||incoming)$('fill'+i).setAttribute('width',incoming?0:181*value);
  }
}

function captionLayout(svg,machines){
  const {x,y,width,height}=svg.viewBox.baseVal;
  const w=svg.clientWidth,h=svg.clientHeight;
  if(!w||!h)return;
  const scale=Math.min(w/width,h/height);
  const padX=(width-w/scale)/2,padY=(height-h/scale)/2;
  const bounds=[x+padX+5/scale,y+padY+4/scale,x+width-padX-5/scale,y+height-padY-4/scale];
  const occupied=[],frame=svg.getBoundingClientRect();
  for(const el of document.querySelectorAll('#art .camera,#art .plate-top')){
    const bb=el.getBoundingClientRect();
    if(bb.bottom<=frame.top||bb.top>=frame.bottom)continue;
    occupied.push([x+padX+(bb.left-frame.left-5)/scale,y+padY+(bb.top-frame.top-4)/scale,
      x+padX+(bb.right-frame.left+5)/scale,y+padY+(bb.bottom-frame.top+4)/scale]);
  }
  const lines=pairedPlan()?loopSections():drawnPaths({bends}).map(k=>trackPoints(+k[0],+k[1]));
  const segments=lines.flatMap(pts=>{
    const line=pts.map(ground);
    return line.slice(1).map(([a,b],i)=>[...line[i],a-line[i][0],b-line[i][1]]);
  });
  const dx=pairedPlan()?21:10,dy=pairedPlan()?19*camera.tilt+3:10;
  const onTrack=([l,t,r,b])=>crossing([l-dx,t-dy,r+dx,b+dy],segments);
  const roofs=centers.map(([u,v],r)=>{
    const box=machines.find(m=>+m.dataset.seat===r).querySelector('.unit').getBBox();
    return [u-100,v+Math.min(box.y*.92-5-(exploded?37:0),-camera.tilt*100),u+100,v+camera.tilt*100+10];
  });
  const small=w<560;
  const layout={bounds,occupied,roofs,scale,onTrack,small};
  const used=occupied.concat(roofs);
  for(const node of machines){
    const r=+node.dataset.seat,cap=node.querySelector('.caption'),roof=roofs[r];
    let z=(small?.445:clamp(scale*.76,.58,.79))/scale;
    // On a phone at high magnification only strips of free ground may remain.
    let fit=small&&camera.zoom>1.55?null:placeLabel('s'+r,roof,193*z,75*z,layout,used);
    if(!fit&&intersects(roof,bounds)){
      z=0.43/scale;
      fit=placeLabel('s'+r,roof,144*z,47*z,layout,used,undefined,true);
      cap.classList.add('strip');
    }else cap.classList.remove('strip');
    cap._rect=fit||null;
    cap.style.display=fit?'':'none';
    if(!fit){node.querySelector('.leader').setAttribute('d','');continue}
    occupied.push(fit);used.push(fit);
    stem(node.querySelector('.leader'),fit,roof,scale);
    cap.setAttribute('transform',`translate(${fit[0]+6*z},${fit[1]+6*z}) scale(${z})`);
  }
  return layout;
}
function alignFloor(){
  const svg=$('factory');if(!svg||!centers||!labels.length||mode!=='floor')return;
  watchFloor();
  const key=[svg.getAttribute('viewBox'),exploded,svg.floorSize,log[idx].s].join('/');
  if(key!==svg.labelKey){
    svg.plants=[...svg.querySelectorAll('.machine')];
    svg.arrangement=captionLayout(svg,svg.plants);
    if(!svg.arrangement)return;
    svg.labelKey=key;
  }
  stationMeters(svg);
  const {occupied,roofs,scale,small}=svg.arrangement;
  const used=occupied.concat(roofs),show=[];
  for(const p of transfers){
    if(!p.visible){p.previous=null;continue}
    // Order by the point on the belt. A jump raises only the case, not its shadow.
    const next=svg.plants.find(m=>centers[+m.dataset.seat][1]>p.depthY+1)||$('ports');
    if(p.node.depth!==next){
      const active=p.node===document.activeElement;
      svg.insertBefore(p.node,next);p.node.depth=next;
      if(active)p.node.focus({preventScroll:true});
    }
    used.push(p.anchor);
    show.push(p);
  }
  show.sort((a,b)=>Number(b.node.classList.contains('tracked'))-Number(a.node.classList.contains('tracked')));
  for(const p of show){
    const [x,y]=p.xy,tag=p.tag;
    const detail=p.node.matches('.tracked,:hover,:focus-visible');
    const wide=p.labelWidth??=tag.querySelector(':scope > rect').width.baseVal.value;
    let z=(small?.68:clamp(scale*.99,.86,1.04))/scale;
    const id='p'+p.e.i+'-'+p.to;
    let fit=detail&&placeLabel(id,p.anchor,224*z,68*z,svg.arrangement,used,p.previous);
    const full=!!fit;
    if(!fit)fit=placeLabel(id,p.anchor,(wide+4)*z,23*z,svg.arrangement,used,p.previous);
    let short=false;
    if(!fit&&small&&intersects(p.anchor,svg.arrangement.bounds)){
      // Keep the action legible when there is no room for a ticket number.
      z=.65/scale;
      short=!!tag.querySelector(':scope > rect + rect');
      fit=placeLabel(id,p.anchor,(wide+4-(short?33:0))*z,23*z,svg.arrangement,used,p.previous,true);
    }
    tag.classList.toggle('short',short);
    if(short)tag.style.setProperty('--short-scale',(wide-33)/wide);
    tag._rect=fit||null;
    p.previous=fit&&{left:fit[0],top:fit[1],w:fit[2]-fit[0],landing:p.pull>.45,
      x:(p.anchor[0]+p.anchor[2])/2,y:(p.anchor[1]+p.anchor[3])/2};
    tag.style.visibility=fit?'':'hidden';
    if(!fit){if(p.guide)p.guide.setAttribute('d','');continue}
    used.push(fit);
    if(!p.guide){
      p.guide=document.createElementNS(svg.namespaceURI,'path');
      p.guide.setAttribute('class','leader');
      p.guide.setAttribute('pointer-events','none');
      p.node.insertBefore(p.guide,tag);
    }
    stem(p.guide,fit,p.anchor,scale,x,y);
    p.guide.style.opacity=tag.style.opacity?String(.45*Number(tag.style.opacity)):'';
    if(full&&!p.note){
      const name=p.job?operation(p.job).title:p.name;
      const route=roles[p.from].name+' → '+roles[p.to].name;
      const left=-wide/2-6;
      tag.insertAdjacentHTML('afterbegin',`<g class="previewNote" transform="translate(${left},5)">
        <rect width="222" height="66" class="transitCard"/>
        <text class="transitTitle" x="7" y="43">${esc(name)}</text>
        <text class="transitRoute" x="7" y="59">${esc(route)}</text>
        <text class="transitTime" x="214" y="20" text-anchor="end"></text>
      </g>`);
      p.note=tag.firstElementChild;
    }
    if(p.note){
      p.note.style.display=full?'':'none';
      const time=p.note.lastElementChild,val=p.job?elapsed(remaining(p.job))+' left':p.e.t;
      if(time.textContent!==val)time.textContent=val;
    }
    const offset=(wide-(short?33:0))/2+(full?7:2);
    tag.setAttribute('transform',`translate(${fit[0]-x+offset*z},${fit[1]-y-(full?4:9)*z}) scale(${z})`);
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
    if(!run&&!editing&&ev.target.closest?.('.machine,.cargo'))alignFloor();
  });
}
