// The saved x/y remain the centre of the shot in the original rotated
// floor plane. The lens moves along its viewing axis as the user zooms.
// World heights use the old artwork's vertical units at the home pitch.
const camera={x:515,y:281,zoom:1,yaw:0,tilt:.48};
const home={...camera};
const motionOK=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
const cosHome=Math.sqrt(1-.48**2);
const elevation=()=>Math.sqrt(1-camera.tilt**2);
const vertical=()=>elevation()/cosHome;
const focalLength=1940;
const eyeDistance=()=>focalLength/camera.zoom;
function plane(x,y){
  const a=camera.yaw*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [x*c-y*s,(x*s+y*c)*camera.tilt];
}
function aimPoint([x,y]){
  const p=plane(x-515,(y-281)/.48);
  return [515+p[0],281+p[1]];
}
function lensScale(y,z=0){
  const depth=(y-camera.y)*elevation()/camera.tilt+z*camera.tilt/cosHome;
  return 1/Math.max(.09,1-depth/eyeDistance());
}
function project([x,y],z=0){
  const k=lensScale(y,z);
  return [camera.x+(x-camera.x)*k,camera.y+(y-camera.y-z*vertical())*k];
}
function ground(world){return project(aimPoint(world))}
// Convert pointer offsets back to the floor before orbiting, dragging,
// editing a plan or dollying through the point under the cursor.
function floorOffset(x,y){
  const k=1/Math.max(.10,1+y*elevation()/(camera.tilt*eyeDistance()));
  return [x*k,y*k];
}
function unproject(x,y){
  const [u,v]=floorOffset(x-camera.x,y-camera.y);
  return [camera.x+u,camera.y+v];
}
function floorTarget({x,y,yaw,tilt}){
  const a=-yaw*Math.PI/180,cos=Math.cos(a),sin=Math.sin(a);
  const u=x-515,v=(y-281)/tilt;
  return [515+u*cos-v*sin,281+(u*sin+v*cos)*.48];
}
function toFloor(x,y){
  [x,y]=unproject(x,y);
  return floorTarget({x,y,yaw:camera.yaw,tilt:camera.tilt});
}
function cameraSide([x,y],dx,dy){
  const [a,b]=plane(dx,dy);
  return (camera.x-x)*a+((camera.y-y)/camera.tilt+eyeDistance()*elevation())*b/camera.tilt;
}
const nearX=(base=[camera.x,camera.y])=>cameraSide(base,1,1)>=0?1:-1;
const nearY=(base=[camera.x,camera.y])=>cameraSide(base,-1,1)>=0?1:-1;
// A local SVG group stays centred at its projected anchor. Project every
// vertex relative to that anchor, including the height above the belt.
function localLens(base,size=1){
  const k=lensScale(base[1]);
  return (a,b,h=0)=>{
    const [u,v]=plane(a*size,b*size);
    const f=lensScale(base[1]+v,h*size);
    return [((base[0]-camera.x)*(f-k)+u*f)/size,((base[1]-camera.y)*(f-k)+(v-h*size*vertical())*f)/size];
  };
}
function pinToFloor(point,x,y){
  const [a,b]=aimPoint(point),[u,v]=floorOffset(x,y);
  camera.x=a-u;camera.y=b-v;
}

const clampZoom=z=>clamp(z,.60,3.75);
// Interpolate the aim on the table, not across two rotated screen planes.
// Pull back between distant close-ups, with constant relative lens travel.
function flightTo(next){
  const from={...camera},to={...from,...next};
  const a=floorTarget(from),b='x' in next?floorTarget(to):a;
  const yaw=((to.yaw-from.yaw+540)%360+360)%360-180;
  const logZoom=Math.log(clampZoom(to.zoom)/from.zoom);
  const span=floorDistance(a,b)*Math.min(from.zoom,to.zoom)/950;
  const arc=clamp((span-.52)*.43,0,.72);
  return {
    duration:Math.min(1480,490+Math.abs(yaw)*3.2+Math.abs(logZoom)*340+span*370),
    sample(u){
      const t=u*u*u*(10+u*(6*u-15));
      camera.yaw=from.yaw+yaw*t;
      camera.tilt=u===1?to.tilt:from.tilt+(to.tilt-from.tilt)*t;
      camera.zoom=u===1?to.zoom:from.zoom*Math.exp(logZoom*t-arc*16*t*t*(1-t)*(1-t));
      [camera.x,camera.y]=aimPoint([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);
      if(u===1&&'x' in next){camera.x=to.x;camera.y=to.y}
      cameraBounds();
    }
  };
}
function cameraBounds(){
  const c=camera;
  c.zoom=clampZoom(c.zoom);
  c.x=clamp(c.x,-110,1140);c.y=clamp(c.y,-200,760);
  c.yaw=((c.yaw+540)%360+360)%360-180;c.tilt=clamp(c.tilt,.36,.998);
}
// Store the point of interest in floor space while orbiting. A projected
// coordinate is only meaningful for the yaw and elevation that produced it.
function turnCamera(yaw,tilt,pivot=toFloor(camera.x,camera.y)){
  camera.yaw=yaw;camera.tilt=tilt;cameraBounds();
  [camera.x,camera.y]=aimPoint(pivot);
  cameraBounds();
}
function cameraState(){
  const c=camera;
  const composed=$('art').classList.contains('composed');
  const frame=composed!==(seat>=0||!!parcel)?{g:+composed}:{};
  if(Object.keys(home).every(k=>Math.abs(home[k]-c[k])<.0001))return frame;
  return {...frame,q:[Math.round(c.x),Math.round(c.y),Math.round(c.zoom*100),Math.round(c.yaw*10),Math.round(c.tilt*1000)].join(',')};
}
function loadCamera(value){
  Object.assign(camera,home);
  if(!value||!/^-?\d{1,5}(,-?\d{1,5}){4}$/.test(value))return;
  const [x,y,z,a,t]=value.split(',').map(Number);
  Object.assign(camera,{x,y,zoom:z/100,yaw:a/10,tilt:t/1000});cameraBounds();
}
const floorHeight=()=>562+(exploded?56:0);
function cameraBox(){
  // A tilt changes the projection. Only explicit zoom should change the scale.
  const {x,y,zoom}=camera;
  const height=floorHeight()/zoom,width=1120/zoom;
  return [x-width/2,y-height/2-(exploded?15:0),width,height].join(' ');
}
const cameraKey=()=>[camera.x,camera.y,camera.zoom,camera.yaw,camera.tilt,planRevision].join('-');
let orbitMode=true,tracking=false,tracked=-1;
const camButtons=[
  ['in','Zoom in','+','M5 12H19M12 5V19'],
  ['out','Zoom out','−','M5 12H19'],
  ['rotate','Rotate 90°','C','M4 12a8 8 0 1 1 2.3 5.7M4 5v7h7'],
  ['top','Top view','T','M3 9V4h5M16 4h5v5M21 15v5h-5M8 20H3v-5M8 9h8v6H8z'],
  ['follow','Follow active station','V','M3 4h5l2 3h10v12H3zM10 10l5 3-5 3z'],
  ['pan','Pan','P','M7 13V6a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-6a1.5 1.5 0 0 1 3 0v7-4a1.5 1.5 0 0 1 3 0v7q0 6-6 6h-1q-3 0-5-3l-4-6q1-2 4 1z'],
  ['orbit','Orbit','O','M16 5C10 2 0 10 4 14c4 4 16-1 17-5q1-3-2-4M9 5C5 11 11 23 16 20q3-2 1-9M10.5 11a1.5 1.5 0 1 0 3 0a1.5 1.5 0 0 0-3 0'],
  ['focus','Frame selection','F','M3 12h5m8 0h5M12 3v5m0 8v5M5 12a7 7 0 1 1 14 0a7 7 0 1 1-14 0M11 12h2'],
  ['home','Reset view','R','M3 4v6h6M3 10a9 9 0 1 1 2 8'],
  ['layout','Floor layout','L','M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'],
  ['clean','Clean view','H','M3 5h18v14H3zM8 9h8v6H8z']
];
function cameraTools(){
  return `<div class="camera" role="group" aria-label="Camera">
    ${camButtons.map(([kind,label,key,icon])=>`<button data-cam="${kind}" aria-label="${label}" aria-keyshortcuts="${key}" ${kind==='home'?'id="cameraHome"':''}
      ${kind==='layout'?'aria-expanded="false"':''}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"/></svg><span>${label}<kbd>${key}</kbd></span></button>`).join('')}
    <button id="camZoom" aria-label="Camera angles and controls" data-cam="angles" aria-keyshortcuts="G" aria-expanded="false"></button>
    <section id="cameraViews" hidden aria-label="Camera angles">
      <div class="row"><b>Camera</b><button data-cam="angles" aria-label="Close camera controls">×</button></div>
      <div class="angles"><button data-cam="home">Overview</button><button data-cam="top">Top</button><button data-cam="low">Low</button></div>
      <p>Drag to orbit or pan. Right drag reverses the tool. Pinch or scroll to zoom.</p>
      <dl><dt>W A S D</dt><dd>Move in current mode</dd><dt>Q / E</dt><dd>Turn</dd><dt>Shift / Ctrl</dt><dd>Zoom in / out</dd><dt>F / R</dt><dd>Frame selection / reset</dd><dt>H</dt><dd>Film view</dd></dl>
      <div class="angles">${[1,2,3].map(n=>`<div><button data-take="${n}">View ${n}</button><button data-save="${n}" aria-label="Save camera angle ${n}">Save</button></div>`).join('')}</div>
    </section>
  </div>`;
}
function camStatus(){
  for(const [key,value] of [['pan',!orbitMode],['orbit',orbitMode],['follow',tracking],['clean',$('app').classList.contains('clean')]]){
    document.querySelector('[data-cam="'+key+'"]')?.setAttribute('aria-pressed',String(value));
  }
  $('art').classList.toggle('orbit',orbitMode);
}
function paintCamera(){
  const svg=$('factory');if(!svg)return;
  const rebuild=svg.dataset.angle!==cameraKey();
  if(rebuild){
    svg.outerHTML=drawFloor();showTraffic(log[idx],true);paintParcel();
  }
  if(moving)paintMove();
  $('factory').setAttribute('viewBox',cameraBox());
  $('factory').classList.toggle('near',camera.zoom>=1.45);
  // The story hook positions new transfers, including their labels, once.
  if(!rebuild&&!editing)alignFloor();
  $('camZoom').textContent=Math.round(camera.zoom*100)+'%';camStatus();
  hooks.render?.();
}
// Several wheel or pinch samples can land before the SVG gets its next
// viewBox. Reproject the anchor from the current camera on every sample.
function frameUnderPointer(){
  const rect=$('factory').getBoundingClientRect();
  return {cx:rect.left+rect.width/2,cy:rect.top+rect.height/2,
    unit:Math.max(1120/rect.width,floorHeight()/rect.height)};
}
function zoomAt(zoom,x,y){
  const {cx,cy,unit}=frameUnderPointer(),z=camera.zoom;
  const ox=(x-cx)*unit,oy=(y-cy)*unit;
  const pin=toFloor(camera.x+ox/z,camera.y+oy/z-(exploded?15:0));
  camera.zoom=clampZoom(zoom);
  pinToFloor(pin,ox/camera.zoom,oy/camera.zoom-(exploded?15:0));
  cameraBounds();
}
function bindCamera(){
  const art=$('art'),points=new Map();
  let drag=null,dirty=0,suppress=false,timer=0,tween=0,wheelGoal=0;
  // Frame the shot explicitly. Opening an inspector never moves the lens.
  function compose(on){
    art.classList.toggle('framing',motionOK());
    art.classList.toggle('composed',on);
  }
  const takes=new Map();
  for(let n=1;n<=3;n++){
    try{
      const pose=JSON.parse(localStorage.getItem('fabrika.camera.'+n));
      if(pose&&Object.keys(home).every(k=>Number.isFinite(pose[k])))takes.set(n,pose);
    }catch{}
  }
  function angles(open){
    const pane=$('cameraViews');if(!pane)return;
    pane.hidden=!open;$('camZoom').setAttribute('aria-expanded',String(open));
    if(open)for(const b of pane.querySelectorAll('[data-take]'))b.disabled=!takes.has(+b.dataset.take);
  }
  function take(n,save){
    if(save){
      const pose={...camera,composed:art.classList.contains('composed')};
      takes.set(n,pose);
      try{localStorage.setItem('fabrika.camera.'+n,JSON.stringify(pose))}catch{}
      toast('View '+n+' saved');
      angles(!$('cameraViews').hidden);
    }else if(takes.has(n)){
      const {x,y,zoom,tilt,yaw,composed}=takes.get(n);
      stopTracking();compose(composed);easeTo({x,y,zoom,tilt,yaw});angles(false);
    }else toast('Use G to save this view');
  }
  const queue=()=>{if(!dirty)dirty=requestAnimationFrame(()=>{dirty=0;paintCamera()})};
  function finish(){clearTimeout(timer);timer=setTimeout(keep,100)}
  function stopTracking(){
    cancelAnimationFrame(tween);wheelGoal=0;tracking=false;tracked=-1;camStatus();
  }
  function easeTo(next,cursor){
    cancelAnimationFrame(tween);
    const start=performance.now(),z=camera.zoom,flight=cursor?null:flightTo(next);
    if(cursor)wheelGoal=next.zoom;
    function frame(now){
      const u=motionOK()?clamp((now-start)/(cursor?160:flight.duration),0,1):1;
      if(cursor)zoomAt(z+(next.zoom-z)*(1-(1-u)**3),...cursor);
      else flight.sample(u);
      paintCamera();
      if(u<1)tween=requestAnimationFrame(frame);
      else{wheelGoal=0;art.classList.remove('framing');keep()}
    }
    tween=requestAnimationFrame(frame);
  }
  function focus(i,zoom){
    const [x,y]=aimPoint(origins[i]);easeTo({x,y:y-[48,31,34,34,30][i]*vertical(),zoom});
  }
  hooks.follow=()=>{
    if(!tracking||mode!=='floor'||!$('factory')||drag||editing)return;
    const i=Math.max(0,log[idx].r);
    if(tracked!==i){tracked=i;focus(i,1.65)}
  };
  function clean(enabled){
    if(enabled&&($('write').open||document.body.classList.contains('placing')||editing))return;
    if(enabled){
      togglePlans(false);closeVersions();
      if(!$('todo').hidden)$('progress').click();
      if(document.activeElement?.closest('#app'))document.activeElement.blur();
    }
    $('app').classList.toggle('clean',enabled);
    camStatus();
  }
  if(!inDesk&&!embedded&&options.get('clean')==='1'&&!location.hash.includes('review='))clean(true);
  function command(cmd){
    if(cmd==='angles'){angles($('cameraViews').hidden);return}
    angles(false);
    if(cmd==='clean'){clean(!$('app').classList.contains('clean'));return}
    if(cmd==='layout')return;
    if(cmd==='pan'||cmd==='orbit'){orbitMode=cmd==='orbit';camStatus();return}
    if(cmd==='follow'){
      tracking=!tracking;tracked=-1;camStatus();
      if(tracking)hooks.follow();else stopTracking();
      return;
    }
    stopTracking();
    if(['focus','home','low','top'].includes(cmd))compose(seat>=0||!!parcel);
    if(cmd==='focus'){
      const p=parcel&&transfers.find(t=>t.visible&&t.e===parcel.e&&t.to===parcel.to);
      if(p){const [x,y]=unproject(p.cx,p.cy);easeTo({x,y,zoom:2.6})}
      else focus(parcel?.to??(seat>=0?seat:Math.max(0,log[idx].r)),2.52);
    }
    if(cmd==='low')easeTo({...home,y:252,tilt:.36,yaw:-18,zoom:1.05});
    if(cmd==='home')easeTo(home);
    if(cmd==='top')easeTo({...home,y:281,tilt:.998,zoom:.60});
    if(cmd==='in'||cmd==='out')easeTo({zoom:camera.zoom*(cmd==='in'?1.35:1/1.35)});
    if(cmd==='rotate')easeTo({yaw:camera.yaw+90});
  }
  art.addEventListener('click',ev=>{
    if(suppress&&ev.detail&&ev.target.closest('.drawing')&&!ev.target.closest('.camera')){suppress=false;ev.stopImmediatePropagation();ev.preventDefault();return}
    const shot=ev.target.closest('[data-save],[data-take]');
    if(shot){take(+(shot.dataset.take||shot.dataset.save),!!shot.dataset.save);return}
    const cmd=ev.target.closest('[data-cam]')?.dataset.cam;
    if(!cmd&&ev.target.closest('.drawing')&&!ev.target.closest('.camera'))angles(false);
    if(cmd)command(cmd);
    if(editing&&ev.target.closest('#factory'))ev.stopImmediatePropagation();
  },true);
  const keys=new Set();let lastStep=0,frame=0,modifierAt=0;
  const blocked=()=>!!drag||editing||!onScreen||mode!=='floor'||$('write').open||$('modal').open||$('pair')?.open||document.hidden||
    document.activeElement?.matches('input,textarea,select,[contenteditable]')||document.body.classList.contains('placing');
  const val=key=>Number(keys.has('Key'+key)||keys.has('Arrow'+({W:'Up',A:'Left',S:'Down',D:'Right'})[key]));
  function clearTravel(){
    keys.clear();cancelAnimationFrame(frame);frame=0;lastStep=0;modifierAt=0;
    art.classList.remove('orbiting');
  }
  function travel(now){
    frame=0;
    if(blocked()||!keys.size){clearTravel();return}
    const dt=lastStep?clamp((now-lastStep)/1000,0,.06):1/60;lastStep=now;
    const dx=val('D')-val('A'),dy=val('S')-val('W');
    const down=k=>Number(keys.has(k+'Left')||keys.has(k+'Right'));
    const zoom=now>=modifierAt?down('Shift')-down('Control'):0;
    const yaw=(orbitMode?dx:0)+val('E')-val('Q'),pitch=orbitMode?dy:0;
    if(dx||dy||yaw||zoom){
      stopTracking();
      const speed=410*dt/(camera.zoom*Math.max(1,Math.hypot(dx,dy)));
      if(!orbitMode){camera.x+=dx*speed;camera.y+=dy*speed}
      if(yaw||pitch)turnCamera(camera.yaw-yaw*83*dt,camera.tilt-pitch*.82*dt);
      camera.zoom*=Math.exp(zoom*dt*1.16);cameraBounds();
      art.classList.toggle('orbiting',!!(yaw||pitch));
      paintCamera();finish();
    }
    frame=requestAnimationFrame(travel);
  }
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&$('cameraViews')&&!$('cameraViews').hidden){
      e.stopImmediatePropagation();angles(false);return;
    }
    if(e.key==='Escape'&&!drag&&$('app').classList.contains('clean')&&!parcel&&seat<0&&
      !$('modal').open&&!$('write').open&&!$('pair')?.open&&$('planPanel')?.hidden){
      e.stopImmediatePropagation();clean(false);return;
    }
    if(blocked()||e.defaultPrevented||e.isComposing)return;
    const mod=/^(Shift|Control)(Left|Right)$/.test(e.code);
    if(e.altKey||e.metaKey||e.ctrlKey&&!mod){clearTravel();return}
    if(/^Digit[123]$/.test(e.code)){
      clearTravel();if(!e.repeat)take(+e.code.slice(-1),e.shiftKey);return;
    }
    if(e.code==='KeyG'){clearTravel();if(!e.repeat)command('angles');return}
    if(mod||/^(Key[WASDQE]|Arrow(Left|Right|Up|Down))$/.test(e.code)){
      if(!mod){e.preventDefault();e.stopImmediatePropagation()}
      if(e.repeat)return;
      if(mod)modifierAt=performance.now()+115;
      keys.add(e.code);
      if(!frame)travel(performance.now());
      return;
    }
    clearTravel();
    const item=camButtons.find(b=>e.code==='Key'+b[2]);
    const cmd=item?.[0]||({'+':'in','=':'in','-':'out'})[e.key];
    if(cmd&&!e.repeat){
      e.preventDefault();
      if(cmd==='layout')togglePlans($('planPanel').hidden);else command(cmd);
    }
  },true);
  window.addEventListener('keyup',e=>{if(keys.delete(e.code)&&!keys.size)clearTravel()});
  document.addEventListener('visibilitychange',clearTravel);
  window.addEventListener('blur',clearTravel);
  window.addEventListener('blur',()=>{keys.clear();cancelDrag()});
  window.addEventListener('keydown',e=>{
    if(drag&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();cancelDrag()}
  },true);
  const onMap=e=>(e.target.matches('.drawing')||e.target.closest('#factory,#flightDeck'))&&!document.body.classList.contains('placing');
  art.addEventListener('wheel',e=>{
    if(!onMap(e))return;
    e.preventDefault();clearTravel();if(drag)return;
    const goal=wheelGoal||camera.zoom;stopTracking();
    const unit=e.deltaMode===1?16:e.deltaMode===2?110:1;
    const dx=e.deltaX*unit,dy=e.deltaY*unit;
    // A mouse notch is commonly reported in lines or 100/120 CSS pixels.
    // Keep fine, two-axis trackpad gestures and modified pinch independent.
    const wheel=!dx&&!e.shiftKey&&(e.deltaMode!==0||Math.abs(dy)===100||Math.abs(dy)===120);
    if(wheel||e.ctrlKey||e.metaKey||e.altKey){
      const rate=e.ctrlKey&&e.deltaMode===0&&!wheel ? .007 : .002;
      const factor=Math.exp(-clamp(dy*rate,-.36,.36));
      if(wheel&&motionOK()){
        easeTo({zoom:clampZoom(goal*factor)},[e.clientX,e.clientY]);
        return;
      }
      zoomAt(camera.zoom*factor,e.clientX,e.clientY);
    }else{
      const x=e.shiftKey&&!dx?dy:dx,y=e.shiftKey&&!dx?0:dy;
      if(orbitMode){const s=$('factory').getScreenCTM().a;camera.x+=x/s;camera.y+=y/s}
      else turnCamera(camera.yaw+x*.24,camera.tilt-y*.0021);
      cameraBounds();
    }
    queue();finish();
  },{passive:false});
  art.addEventListener('contextmenu',e=>{if(onMap(e))e.preventDefault()});
  function geometry(){
    const [a,b]=Array.from(points.values());
    return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(5,Math.hypot(b.x-a.x,b.y-a.y)),angle:Math.atan2(b.y-a.y,b.x-a.x)}:{...a,d:0};
  }
  function anchor(){
    const g=geometry(),m=$('factory').getScreenCTM();
    const point=new DOMPoint(g.x,g.y).matrixTransform(m.inverse());
    return {...g,...frameUnderPointer(),yaw:camera.yaw,zoom:camera.zoom,scale:m.a,floor:toFloor(point.x,point.y),inverse:m.inverse()};
  }
  function cancelDrag(){
    if(drag?.edit)endMove(drag.edit,false);
    drag?.layer.classList.remove('dragging');
    art.classList.remove('orbiting');drag=null;points.clear();suppress=false;
  }
  art.addEventListener('pointerdown',e=>{
    if(!onMap(e)||points.size>=2)return;
    clearTravel();
    cancelAnimationFrame(tween);wheelGoal=0;
    if(drag?.edit)endMove(drag.edit,false);
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    suppress=points.size>1;
    drag={...anchor(),rotate:e.shiftKey||e.button!==0,layer:e.target.closest('.drawing'),
      edit:points.size===1&&!e.shiftKey&&e.button===0?editTarget(e.target):null};
    if(drag.edit||suppress)for(const id of points.keys())drag.layer.setPointerCapture(id);
  });
  art.addEventListener('pointermove',e=>{
    if(!drag||!points.has(e.pointerId))return;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    const g=geometry(),dx=g.x-drag.x,dy=g.y-drag.y;
    if(!suppress&&Math.hypot(dx,dy)<(drag.edit?1:4)&&Math.abs(drag.d-g.d)<4)return;
    if(!suppress||tracking)stopTracking();
    suppress=true;
    const layer=drag.layer;
    if(e.buttons&&!layer.hasPointerCapture(e.pointerId))layer.setPointerCapture(e.pointerId);
    layer.classList.add('dragging');
    if(drag.edit){
      const cursor=new DOMPoint(g.x,g.y).matrixTransform(drag.inverse);
      const p=toFloor(cursor.x,cursor.y);
      editMove(drag.edit,p[0]-drag.floor[0],p[1]-drag.floor[1]);
    }else if(g.d&&drag.d){
      // Pinch around the actual midpoint. Translating both fingers moves the
      // floor under them, and twisting rotates it around that same point.
      if(!orbitMode)camera.yaw=drag.yaw+(g.angle-drag.angle)*180/Math.PI;
      camera.zoom=drag.zoom*g.d/drag.d;cameraBounds();
      const unit=drag.unit/camera.zoom;
      pinToFloor(drag.floor,(g.x-drag.cx)*unit,(g.y-drag.cy)*unit-(exploded?15:0));
    }else if(drag.rotate!==orbitMode){
      turnCamera(camera.yaw-dx*.258,camera.tilt+dy*.0026);
      art.classList.add('orbiting');
      Object.assign(drag,g);
    }else{
      pinToFloor(drag.floor,(g.x-drag.cx)/drag.scale,(g.y-drag.cy)/drag.scale-(exploded?15:0));
    }
    cameraBounds();queue();
  });
  function end(e){
    if(!drag||!points.delete(e.pointerId))return;
    if(points.size){Object.assign(drag,anchor());return}
    if(drag.edit)endMove(drag.edit,e.type==='pointerup');
    drag.layer.classList.remove('dragging');art.classList.remove('orbiting');drag=null;finish();
  }
  for(const event of ['pointerup','pointercancel'])window.addEventListener(event,end);
  art.addEventListener('lostpointercapture',e=>{if(e.target===drag?.layer)end(e)});
  art.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&!suppress&&!e.relatedTarget)end(e)});
}


// A movable inspector shares the scene without resizing the projection.
const inspectorPane=(()=>{
  const main=$('main'),detail=$('detail'),grip=document.createElement('div');
  grip.id='paneGrip';grip.tabIndex=0;
  grip.setAttribute('role','separator');
  grip.setAttribute('aria-orientation','vertical');
  grip.setAttribute('aria-label','Inspector width');
  grip.setAttribute('aria-controls','detail');
  grip.title='Drag to resize · Double-click to reset';
  main.append(grip);
  const min=304;
  let preferred=null,width=0,max=0,drag=null,previous,timer,offset=0,move=null;
  const pin=value=>{
    offset=clamp(value,0,Math.max(0,main.clientWidth-width-20));
    main.style.setProperty('--dockShift',offset+'px');
    if($('factory'))$('factory').labelKey=null;
  };
  detail.addEventListener('pointerdown',e=>{
    if(e.button||e.target.closest('button,summary,a')||!e.target.closest('.sheet>.row,.taskRoute')||
      innerWidth<=800||document.body.classList.contains('placing'))return;
    move={id:e.pointerId,x:e.clientX,offset};
    detail.setPointerCapture(e.pointerId);main.classList.add('movingPane');
  });
  detail.addEventListener('pointermove',e=>{
    if(move?.id!==e.pointerId)return;
    pin(move.offset+move.x-e.clientX);alignFloor();
  });
  detail.addEventListener('lostpointercapture',()=>{move=null;main.classList.remove('movingPane')});
  detail.addEventListener('dblclick',e=>{
    if(e.target.closest('.sheet>.row,.taskRoute')&&!e.target.closest('button')){pin(0);alignFloor()}
  });
  function size(value){
    preferred=value;
    const available=main.clientWidth;
    const prev=offset;
    max=Math.max(min,Math.min(860,available-390,Math.floor(available*.55)));
    const next=clamp(Math.round(value??Math.min(435,available*.315)),min,max);
    grip.setAttribute('aria-valuemax',max);
    if(next===width){pin(prev);return}
    width=next;pin(prev);
    main.style.setProperty('--paneWidth',width+'px');
    grip.setAttribute('aria-valuenow',width);
    grip.setAttribute('aria-valuetext',width+' pixels');
    if(board)hooks.render?.();
    if($('factory'))alignFloor();
  }
  grip.setAttribute('aria-valuemin',min);
  new ResizeObserver(()=>size(preferred)).observe(main);
  grip.addEventListener('pointerdown',e=>{
    if(e.button!==0||drag)return;
    drag={id:e.pointerId,x:e.clientX,width};
    grip.setPointerCapture(e.pointerId);
    main.classList.add('sizingPane');
  });
  grip.addEventListener('pointermove',e=>{
    if(drag?.id===e.pointerId)size(drag.width+drag.x-e.clientX);
  });
  grip.addEventListener('lostpointercapture',()=>{
    drag=null;main.classList.remove('sizingPane');
  });
  grip.addEventListener('dblclick',()=>size(null));
  // Intercept the separator's arrows before the map shortcuts.
  window.addEventListener('keydown',e=>{
    if(e.target!==grip||e.altKey||e.metaKey||e.ctrlKey)return;
    const step=e.shiftKey?64:16;
    const target={ArrowLeft:width+step,ArrowRight:width-step,Home:min,End:max,Enter:null}[e.key];
    if(target===undefined)return;
    e.preventDefault();e.stopImmediatePropagation();size(target);
  },true);
  return wide=>{
    if(wide===previous)return;
    if(previous===undefined)size(preferred);
    else if(motionOK()&&matchMedia('(min-width:801px)').matches&&!$('app').classList.contains('clean')){
      clearTimeout(timer);
      main.classList.add('paneSlide');
      timer=setTimeout(()=>main.classList.remove('paneSlide'),270);
    }
    previous=wide;
    if($('factory'))$('factory').labelKey=null;
    main.classList.toggle('wide',wide);
    detail.hidden=wide;
    detail.inert=wide;
  };
})();
function setInspector(wide){inspectorPane(wide)}
