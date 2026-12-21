// Run after python3 build.py, with Playwright available to Node.
// Optional argument: the published URL of a view that uses this player.
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const playwright = require('playwright');
const base = process.argv[2] || pathToFileURL(__dirname + '/out/index.html').href;

async function test() {
  const browser = await playwright[process.env.ENGINE || 'chromium'].launch();
  try {
    const page = await browser.newPage({viewport:{width:1440,height:900}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(10000);
    page.setDefaultNavigationTimeout(35000);
    await page.goto(base+'#e=9&t=8300&c=9.3');
    await page.waitForSelector('#packagePreview:not([hidden])');
    assert.equal(await page.evaluate(()=>parcel.job.end.i),12);
    await page.selectOption('#speed','1');
    await page.click('#play');
    await page.click('[data-cam=rotate]');
    await page.waitForFunction(()=>camera.yaw===90);
    assert.equal(await page.evaluate(()=>parcel.job.end.i),12);
    await page.click('#packagePreview .solid');
    assert.deepEqual(await page.evaluate(()=>[idx,!!run,parcel?.e.i,parcel?.to]),[12,true,12,0]);
    await page.click('.machine[data-seat="3"] .unit');
    assert.deepEqual(await page.evaluate(()=>[seat,!!run]),[3,true]);
    await page.click('#play');
    await page.click('#cameraHome');
    await page.waitForFunction(()=>camera.yaw===0);

    await page.click('[data-cam=top]');
    await page.waitForFunction(()=>camera.tilt>.99);
    await page.keyboard.press('r');
    await page.waitForFunction(()=>camera.tilt===.48);
    assert(await page.evaluate(()=>{
      const span=y=>ground([615,y])[0]-ground([415,y])[0];
      return span(400)>span(160)&&origins.every(p=>floorDistance(toFloor(...ground(p)),p)<.001);
    }));
    await page.click('[data-cam=layout]');
    await page.click('[data-plan=short]');
    assert(await page.evaluate(()=>planCost({origins,bends})<planCost(originalPlan)));
    await page.click('[data-plan=original]');
    await page.click('[data-plan-close]');
    assert.equal(await page.evaluate(()=>new URLSearchParams(state()).get('l')),'original');
    await page.evaluate(()=>{restore('#e=18&t=10897&v=floor&r=1');render()});
    assert.equal(await page.evaluate(()=>planName),'split');
    assert.equal(await page.locator('#stageinfo, .plate-top > div > small').count(),0);
    await page.evaluate(()=>go(2,4));
    for(const role of [0,1,2,3,4]){
      await page.click('.machine[data-seat="'+role+'"] .unit');
      assert(await page.evaluate(r=>{
        const purpose=document.querySelector('.rolePurpose'),task=document.querySelector('.paperBody h3');
        const feed=$('activity');
        return seat===r&&!purpose&&task.innerText.trim()&&+feed.dataset.role===r&&
          document.querySelector('.actorHead h2').title===stationPurpose[roles[r].name]&&!document.querySelector('.sheetActions [data-letter="2"]')&&
          task.getBoundingClientRect().bottom<=feed.getBoundingClientRect().top;
      },role));
    }
    await page.click('#evidence > summary');
    assert.match(await page.innerText('#evidence .pastEntry'),/From Conductor/);
    await page.click('#evidence > summary');
    await page.click('.paperBody .workName[data-job="3"]');
    const rect=await page.locator('#packagePreview').boundingBox();
    await page.click('#taskToggle');
    assert.equal((await page.locator('#packagePreview').boundingBox()).y,rect.y);
    await page.click('#taskInfo .replyRule summary');
    assert.match(await page.innerText('#taskInfo'),/independent reference/);
    assert.equal(await page.getAttribute('#packagePreview','data-pin'),'packet-2-4');
    assert.match(await page.innerText('#packagePreview'),/02:25:30/);
    assert.match(await page.innerText('#packagePreview'),/02:06:40/);
    assert.equal(await page.evaluate(()=>operation(parcel.job).observed),null);
    await page.evaluate(()=>seek(log[3].time));
    assert.match(await page.innerText('#packagePreview'),/Read reply/);
    await page.click('#packagePreview [data-post="3"]');
    assert.equal(await page.evaluate(()=>$('rawPost').querySelector('pre').textContent===taskPosts.get(log[3]).text),true);
    await page.keyboard.press('Escape');
    await page.click('#closeParcel');
    await page.evaluate(()=>{go(2,0);seek(7565)});
    assert.equal(await page.locator('#ledger .wip').count(),4);
    assert.deepEqual(await page.evaluate(()=>[taskPosts.size,all('.loopBed').length,all('.gateHousing[data-gate=in]').length,all('.gateHousing[data-gate=out]').length]),[59,1,5,5]);
    assert.equal(await page.evaluate(()=>transfers.every(p=>p.visible)&&new Set(transfers.map(p=>p.start)).size===4),true);
    // Selection and camera movement are independent. Each task and its
    // receiving station show the same trip, even with no pointer on either.
    const framing=()=>page.evaluate(()=>{
      const box=$('factory').getBoundingClientRect();
      return [box.x,box.y,box.width,box.height,{...camera}];
    });
    const shot=await framing();
    assert.equal(await page.locator('.parcelGlass:not([hidden])').count(),4);
    assert(await page.evaluate(()=>transfers.every(p=>{
      const station=$('flightDeck').stations[p.to];
      return station.timer.textContent===p.note.timer.textContent&&
        !p.note.querySelector('.glassMeter')&&p.note.line.textContent.includes('→')&&
        Math.abs(parseFloat(station.bar.style.transform.slice(7))-flightFraction(p))<.001;
    })));
    await page.hover('.parcelGlass[data-cargo="1"]');
    await page.waitForSelector('.stationGlass.endpoint[data-seat="1"]');
    assert.equal(await page.locator('.stationGlass.endpoint').count(),2);
    await page.click('.parcelGlass[data-cargo="1"]');
    assert.match(await page.innerText('.taskRoute strong'),/#02\s+TASK/i);
    assert.match(await page.innerText('#packetTravel'),/Arrives in/);
    await page.click('#closeParcel');
    await page.click('.dismissSheet');
    assert.deepEqual(await framing(),shot);
    await page.click('.stationGlass[data-seat="0"]');
    assert.deepEqual(await framing(),shot);
    assert.equal(await page.getAttribute('#motionSound','aria-pressed'),'false');
    await page.click('#ledger [data-job="5"]');
    assert.match(await page.innerText('#activity'),/Builder activity/);
    await page.click('#packagePreview [data-post="2"]');
    assert.ok(await page.locator('#taskMessage .briefFacts dd').count()>0);
    assert.equal(await page.locator('#taskMessage .chapter').count(),0);
    assert.match(await page.innerText('#taskMessage .letterSummary'),/Builder/);
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(()=>clock),7565);
    await page.click('#closeParcel');
    assert.match(await page.innerText('#activity'),/Conductor activity/);
    assert.deepEqual(await page.evaluate(()=>[callTimes.flat().length,callTimes.flat().filter(c=>c[2]).length]),[1794,1793]);
    await page.evaluate(()=>{go(2,1);seek(7551)});
    assert(await page.isVisible('#activity .feedWait'));
    assert.equal(await page.locator('.feedStream > *').count(),0);
    await page.evaluate(()=>seek(7554));
    assert.match(await page.innerText('#activity'),/02:05:52/);
    assert.equal(await page.isVisible('#activity .feedWait'),false);
    await page.evaluate(()=>seek(7551));
    assert(await page.isVisible('#activity .feedWait'));
    assert.equal(await page.locator('.feedStream > *').count(),0);
    const checks=await page.evaluate(()=>{
      for(const c of cycles)for(const j of c.jobs){
        const a=operation(j);
        if(!a.guard||!a.rule||!a.recipients||!a.expected.split(' / ').includes(j.end.k))
          throw Error('Unsupported reply for '+j.name);
      }
      let previews=0;
      for(const e of log){
        go(e.i);
        if($('scene').textContent!==stagePrompts[e.s-1].question||$('goal').hidden||$('goal').textContent!==stagePrompts[e.s-1].goal)
          throw Error('Missing stage objective at '+e.i);
        if(all('#ports .port').length!==2*transfers.length)throw Error('Missing port at '+e.i);
        for(const [i,t] of transfers.entries()){
          cargoPanel(i);
          if(parcel.e!==t.e||$('packagePreview').hidden)throw Error('Missing package at '+e.i);
          if(!t.local&&(!t.node.hasAttribute('transform')||t.node.getAttribute('transform').includes('NaN')))throw Error('Bad geometry at '+e.i);
          if(t.job&&t.e.k==='BUILD'&&t.e.h!==t.job.end.h)throw Error('Wrong verdict at '+e.i);
          previews++;
        }
        dismissParcel();
        if(e.i<log.length-1){storyStep(50);if(idx!==e.i+1)throw Error('Skipped event after '+e.i)}
      }
      return {events:log.length,ledgers:log.filter(e=>e.book).length,requests:cycles.flatMap(c=>c.jobs).length,previews};
    });
    assert.deepEqual(checks,{events:113,ledgers:28,requests:44,previews:291});
    await page.evaluate(()=>go(14,0));
    await page.click('#evidence > summary');
    assert.match(await page.innerText('.gate'),/28m 33s/);
    await page.click('.gate [data-go="16"]');
    assert.equal(await page.locator('.gain').count(),0);
    await page.evaluate(()=>{go(21,4);$('evidence').open=false});
    await page.click('#evidence > summary');
    assert.match(await page.innerText('.output'),/52.45%/);
    await page.evaluate(()=>go(42,4));
    assert.equal(await page.locator('.receipt').count(),2);
    await page.evaluate(()=>go(98,4));
    assert.match(await page.innerText('.paperBody .reading'),/1,300.56/);
    await page.evaluate(()=>go(108,4));
    assert.match(await page.innerText('.paperBody .reading'),/443.38/);
    // The dock owns the transition. Transport and station work cannot overlap.
    await page.evaluate(()=>{go(2,0);seek(7565)});
    assert.equal(await page.locator('.floor-actions button').count(),0);
    assert.equal(await page.locator('#bars #showFailure').count(),1);
    const deliveries=await page.evaluate(()=>{
      const jobs=transfers.filter(p=>p.job),times=jobs.map(p=>p.arrival);
      for(const t of times){
        for(const step of [-.01,.01,-.01]){
          seek(t+step);
          const p=jobs.find(p=>p.arrival===t),r=p.to;
          const station=document.querySelector('.machine[data-seat="'+r+'"]');
          const active=step>0;
          if(r===1&&(p.smoke?.length!==10||p.smoke.some(el=>(el.style.visibility==='hidden')===active)))
            throw Error('Wrong stack state at '+clock);
          if(r===2&&(p.pistons?.length!==3||!!p.pistons[0][0].style.translate!==active))
            throw Error('Wrong cylinder state at '+clock);
          if(p.visible===active||(p.belt.style.visibility==='hidden')!==active||
            station.classList.contains('working')!==active||
            (completed(p.job)>0)!==active||(+p.unit.style.getPropertyValue('--load')>0)!==active)
            throw Error('Wrong intake state for '+r+' at '+clock);
        }
      }
      return times.length;
    });
    assert.equal(deliveries,4);
    // Return to the same time from another station. Check the ledger against the archive.
    await page.evaluate(()=>{go(3,0);seek(7607)});
    await page.click('#requirements > summary');
    assert(await page.isVisible('#requirements .criterion'));
    await page.click('#requirements > summary');
    assert(await page.isVisible('#activity'));
    await page.click('#ledger [data-seat="4"]');
    // A visible Back action and the annotation bar must not push the latest activity under the clock.
    const wasHidden=await page.evaluate(()=>{const x=$('review');const prev=x.hidden;x.hidden=false;return prev});
    await page.setViewportSize({width:1280,height:720});
    await page.evaluate(()=>go(3,0));
    assert(await page.evaluate(()=>document.querySelector('.feedStream').getBoundingClientRect().bottom<=$('detail').getBoundingClientRect().bottom));
    await page.evaluate(hidden=>{$('review').hidden=hidden;go(3,4)},wasHidden);
    await page.setViewportSize({width:1440,height:900});
    await page.click('#inspectorBack');
    assert.deepEqual(await page.evaluate(()=>[seat,clock]),[0,7607]);
    assert.equal(await page.locator('.criterion.ledgerDone').count(),0);
    await page.evaluate(()=>go(22,0));
    assert.equal(await page.locator('.criterion.ledgerDone').count(),13);
    await page.evaluate(()=>{go(3,0);seek(7607)});
    const row='#ledger [data-arrival="3"]';
    assert.equal(await page.innerText(row+' .incomingReply'),'On the way');
    assert.equal(await page.locator(row+' svg').count(),0);
    assert.match(await page.innerText('.paperBody h3'),/4 contracts pending/);
    await page.evaluate(()=>seek(7614));
    assert.equal(await page.innerText(row+' .outcomeLink'),'Completed');
    assert.equal(await page.locator(row+' svg').count(),1);
    assert.match(await page.getAttribute(row+' [data-bar]','style'),/scaleX\(1\)/);
    await page.click(row+' .outcomeLink');
    assert(await page.isVisible('#detail #taskMessage'));
    assert.equal(await page.isVisible('#modal'),false);
    await page.keyboard.press('Escape');
    await page.locator('.drawing').click({position:{x:88,y:18}});
    assert.deepEqual(await page.evaluate(()=>[seat,clock,$('detail').hidden]),[-1,7614,true]);
    await page.evaluate(()=>go(4,1));
    await page.click('.paperBody [data-patch]');
    await page.waitForSelector('#detail #traceReader .renderedFile h4');
    assert.equal(await page.isVisible('#factory'),true);
    await page.click('#traceReader .patchView');
    assert.equal(await page.locator('#traceReader .patchRow[data-op="+"]').count(),89);
    await page.keyboard.press('Escape');
    // Same-revision decisions have one reader. Retain the source of repeat builds.
    await page.evaluate(()=>{restore('#e=96&t=22345&v=floor&r=3&c=96.0&m=96');render()});
    assert.equal(await page.getAttribute('#taskMessage','data-event'),'96');
    assert.doesNotMatch(await page.innerText('.decisions'),/FAIL|PASS/);
    await page.click('#rawPost summary');
    for(const [id,r,to] of [[98,4,0],[96,3,0],[94,1,3],[98,4,0]]){
      await page.click('[data-decision="'+id+'"]');
      assert.deepEqual(await page.evaluate(()=>[idx,seat,parcel.e.i,parcel.to,$('rawPost').open,
        $('rawPost').querySelector('pre').textContent===taskPosts.get(log[idx]).text]),[id,r,id,to,true,true]);
    }
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#taskMessage').count(),0);
    assert(await page.isVisible('#packagePreview'));
    await page.evaluate(()=>{restore('#e=96&t=22345&v=floor&r=3&c=96.1&m=96.94');render()});
    await page.click('#rawPost summary');
    for(const id of [98,96]){
      await page.click('[data-decision="'+id+'"]');
      assert.deepEqual(await page.evaluate(()=>[idx,parcel.to,$('rawPost').open]),[id,1,true]);
      assert.equal(await page.isVisible('#taskMessage .letterText'),false);
    }
    await page.keyboard.press('Escape');
    const pairings=await page.evaluate(()=>{
      const pairs=[];
      for(const e of log.filter(e=>e.k==='BUILD')){
        go(e.i,1);readTaskPost(e);
        const links=all('#taskMessage [data-decision]').map(b=>log[+b.dataset.decision]);
        if(!links.every(x=>x.h===e.h&&x.s===e.s))throw Error('Crossed builds');
        pairs.push(links.map(x=>x.i));
      }
      return pairs;
    });
    assert.deepEqual(pairings,[[9,12,13],[18,19,21],[33,36,42],[41,43,47],[60,61,69],[68,70,74],[94,96,98],[102,103,108],[104,103,108]]);
    await page.click('[data-decision="108"]');
    assert.equal(await page.getAttribute('#taskMessage','data-source'),'104');
    await page.click('[data-decision="104"]');
    assert.equal(await page.evaluate(()=>idx),104);

    // Follow the repair without losing the tracked packet or the active station.
    await page.click('#showFailure');
    if(await page.locator('[data-layout="split"]').count())await page.click('[data-layout="split"]');
    assert.equal(await page.evaluate(()=>planName),'split');
    for(const [id,agent,to] of [[98,4,0],[100,1,1],[102,4,4],[108,4,0]]){
      if(id!==98)await page.click('#packagePreview .taskNav .solid');
      assert.deepEqual(await page.evaluate(()=>[idx,seat,parcel?.e.i,parcel?.to]),[id,agent,id,to]);
      assert(await page.isVisible('#packagePreview'));
    }
    for(const id of [102,100,98]){
      await page.click('#packagePreview .taskNav .link');
      assert.equal(await page.evaluate(()=>parcel.e.i),id);
    }
    await page.click('#closeParcel');
    // Only the original layout needs the three-way crossing. Geometry must survive a reverse seek.
    for(const layout of ['split','original']){
      const count=await page.evaluate(layout=>{
        restore('#e=56&t=15621&v=floor&q=414,158,275,0,480&l='+layout);render();
        const pose=()=>transfers.filter(p=>p.visible).map(p=>[p.to,p.anchor]);
        const before=pose();seek(15614);seek(15621);
        if(JSON.stringify(before)!==JSON.stringify(pose()))throw Error('Position changed after a seek');
        return before.length;
      },layout);
      assert.equal(count,layout==='split'?1:3);
    }
    // In a close shot the case crosses the physical door, including on
    // reverse seeks. A station receives the job only when transit ends.
    assert(await page.evaluate(()=>{
      restore('#e=2&t=7569&v=floor&q=783,267,252,-1104,480&r=4');render();
      const inbound=transfers.find(p=>p.to===4);
      const arrival=inbound.arrival;
      if(!incomingFor(4)||Math.abs(flightFraction(inbound))>=1)return false;
      const near=ground([366,446]);
      if(floorDistance(toFloor(...near),[366,446])>.001)return false;
      seek(arrival+.01);
      if(incomingFor(4)||!document.querySelector('.machine.working[data-seat="4"]'))return false;
      seek(7600);
      const reply=()=>transfers.find(p=>p.from===4&&p.to===0);
      const shape=()=>[...reply().faces].map(el=>el.getAttribute('d')).join('');
      if(shape()||document.querySelector('#ports .port path'))return false;
      seek(7601.5);
      const visible=shape();
      seek(7600);if(shape())return false;
      seek(7601.5);return visible.length>0&&visible===shape();
    }));
    await page.evaluate(()=>{restore('#e=2&t=7565&v=floor&r=0');render()});
    const scrub=await page.locator('#time').boundingBox(),y=scrub.y+scrub.height/2;
    await page.click('#play');
    for(const playing of [true,false]){
      await page.mouse.move(scrub.x+.40*scrub.width,y);await page.mouse.down();
      await page.mouse.move(scrub.x+.82*scrub.width,y,{steps:3});
      await page.mouse.move(scrub.x+.05*scrub.width,y,{steps:5});await page.mouse.up();
      assert.equal(await page.evaluate(()=>!!run),playing);
      await page.evaluate(()=>pause());
    }
    await page.evaluate(()=>go(2,0));
    if(/^https?:/.test(base)){
      await page.waitForFunction(()=>desk?.against());
      await page.click('#versions');
      if(await page.locator('[data-section=agents]').count()){
        await page.click('[data-section=agents]');
        assert.equal(await page.locator('#areaList [data-brief]').count(),6);
      }
      await page.click('#versions');
      await page.click('#quickCompare');
      await page.waitForSelector('#pair[open]');
      assert(await page.evaluate(()=>+$('pairTime').max===last));
      await page.evaluate(()=>{$('pairTime').value=8300;$('pairTime').oninput()});
      assert.deepEqual(await page.evaluate(()=>[clock,document.querySelector('iframe.front').contentWindow.snapshot().clock]),[8300,8300]);
      await page.keyboard.down('b');
      assert.equal(await page.getAttribute('#pairHold','aria-pressed'),'true');
      await page.keyboard.up('b');
      await page.click('#pairClose');
    }
    for(const width of [320,390,820,1280,1440]){
      await page.setViewportSize({width,height:800});
      assert.equal(await page.evaluate(()=>document.body.scrollWidth),width);
    }
    assert.deepEqual(errors,[]);
    console.log(checks);
  } finally { await browser.close() }
}
test().catch(error=>{console.error(error);process.exitCode=1});
