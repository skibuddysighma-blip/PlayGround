(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const pointsEl = document.getElementById('points');
  const prompt = document.getElementById('interaction-prompt');
  const toast = document.getElementById('kiss-toast');
  const overlay = document.getElementById('start-overlay');
  const upgrades = { charm: 0, aura: 0, stride: 0 };
  const upgradeInfo = { charm: { costs: [30, 55, 85] }, aura: { costs: [25, 45, 70] }, stride: { costs: [20, 40, 65] } };
  const chapters = ['PRIDE PROMENADE', 'THE NEON NIGHT MARKET', 'SUNSET AT THE BOARDWALK', 'RAINBOW ROOFTOP PARTY'];
  const names = [
    ['Leo', 'Miles', 'Theo', 'Jules', 'Nico', 'Ash'],
    ['Rafi', 'Elliot', 'Sam', 'Drew', 'Benji', 'Kit'],
    ['Noah', 'Cameron', 'Luca', 'Ari', 'Finn', 'Remy'],
    ['Ezra', 'Charlie', 'Jamie', 'Max', 'River', 'Ollie']
  ];
  const palettes = [
    ['#f5b792','#283a60','#f3c659','#4b2c29'], ['#db9975','#e45f82','#f2d5a0','#241c2a'],
    ['#e9b18a','#3e8791','#ebaa5e','#422c25'], ['#f0c5a1','#b584db','#e8d6a5','#5a382a'],
    ['#bf8063','#ed7e67','#60c8b3','#261f2b'], ['#efc29d','#526da3','#fa729d','#4a3229']
  ];
  const state = { started: false, points: 0, stage: 1, player: 120, facing: 1, camera: 0, kissed: 0, targets: [], keys: {}, touch: 0, last: 0, time: 0, effects: [], toastTimer: 0, shopOpen: false, complete: false };
  let width = 0, height = 0, unit = 1, viewWidth = 1000, viewHeight = 600;
  const stageLength = 2820;

  function makeTargets() {
    const stageNames = names[(state.stage - 1) % names.length];
    state.targets = [405, 810, 1215, 1620, 2040, 2470].map((x, i) => ({ x: x + ((state.stage - 1) % 3) * 32, name: stageNames[i], colors: palettes[(state.stage - 1 + i) % palettes.length], kissed: false, style: (i + state.stage) % 5, phase: i * 1.6 }));
    state.kissed = 0;
  }
  makeTargets();
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width; height = rect.height;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    unit = Math.max(.56, Math.min(1.05, width / 1000));
    viewWidth = width / unit; viewHeight = height / unit;
  }
  window.addEventListener('resize', resize); resize();

  function drawBackground() {
    const w = viewWidth, h = viewHeight;
    const sky = ctx.createLinearGradient(0, 0, 0, h * .72);
    sky.addColorStop(0, '#40395f'); sky.addColorStop(.42, '#ca7794'); sky.addColorStop(.77, '#f4a47d'); sky.addColorStop(1, '#f9c08c');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    // Last light and soft evening cloud bands.
    const sunX = w * .72 - state.camera * .08;
    ctx.save(); ctx.globalAlpha = .68;
    const glow = ctx.createRadialGradient(sunX, h * .39, 2, sunX, h * .39, 145);
    glow.addColorStop(0, '#ffe4b2'); glow.addColorStop(.18, '#ffd49a66'); glow.addColorStop(1, '#ffb2b000');
    ctx.fillStyle = glow; ctx.fillRect(sunX - 150, h * .39 - 150, 300, 300); ctx.restore();
    ctx.fillStyle = '#ffe4b7'; ctx.beginPath(); ctx.arc(sunX, h * .39, 34, 0, Math.PI * 2); ctx.fill();
    for (let i=0;i<5;i++) {
      const cx = ((i * 223 + 70 - state.camera * .12) % (w + 250)) - 100, cy = h * (.19 + (i % 3) * .075);
      drawCloud(cx, cy, .6 + (i % 2) * .22);
    }
    // Distant city silhouette with illuminated windows.
    const skylineY = h * .53, offset = (state.camera * .22) % 330;
    for (let i=-1;i<Math.ceil(w/150)+3;i++) {
      const bx = i * 150 - offset, bh = 70 + ((i * 37 + 180) % 80), bw = 90 + ((i * 23 + 40) % 45);
      ctx.fillStyle = i % 2 ? '#594665' : '#51415f'; ctx.fillRect(bx, skylineY - bh, bw, bh + 10);
      ctx.fillStyle = '#ffd9a054';
      for(let wy=skylineY-bh+13;wy<skylineY-10;wy+=17) for(let wx=bx+10;wx<bx+bw-8;wx+=18) if(((wx+wy+i*7)|0)%3!==0) ctx.fillRect(wx,wy,5,7);
      ctx.fillStyle = '#493a5b'; ctx.fillRect(bx+bw*.45, skylineY-bh-8, 3, 10);
    }
    // Promenade floor.
    const horizon = h * .55;
    const ground = ctx.createLinearGradient(0, horizon, 0, h);
    ground.addColorStop(0, '#876175'); ground.addColorStop(.24, '#61485f'); ground.addColorStop(1, '#322c49');
    ctx.fillStyle = ground; ctx.fillRect(0, horizon, w, h-horizon);
    ctx.fillStyle = '#ffd4ad'; ctx.globalAlpha = .34; ctx.fillRect(0, horizon, w, 3); ctx.globalAlpha = 1;
    // Boardwalk perspective seams.
    ctx.strokeStyle = '#f6c1a21c'; ctx.lineWidth = 1;
    for(let i=-9;i<18;i++) { const x=i*120-(state.camera*.63%120); ctx.beginPath();ctx.moveTo(w*.51+(x-w*.51)*.12,horizon);ctx.lineTo(x,h);ctx.stroke(); }
    for(let y=horizon+25;y<h+70;y+=40+((y-horizon)*.08)) {ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    // String lights and striped festival bunting.
    ctx.strokeStyle = '#423653'; ctx.lineWidth = 2; ctx.beginPath();ctx.moveTo(0,h*.14);ctx.quadraticCurveTo(w*.5,h*.26,w,h*.13);ctx.stroke();
    for(let i=0;i<14;i++){const x=((i*90-state.camera*.34)%(w+100)+w+100)%(w+100)-35; const y=h*.14+Math.sin((x/w)*Math.PI)*h*.11; ctx.fillStyle=['#ffd47d','#ff82ae','#bba0ff','#7de6d2'][i%4];ctx.beginPath();ctx.arc(x,y,3.2,0,Math.PI*2);ctx.fill();ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;}
    drawLampPosts(h, w);
    // Neon festival sign, parallax fixed landmark.
    const signX = 1550 - state.camera * .66;
    if(signX > -300 && signX < w+250) {
      ctx.save();ctx.translate(signX,h*.43);ctx.fillStyle='#473453';rounded(-104,-33,208,59,9);ctx.fill();ctx.strokeStyle='#ff83b6';ctx.lineWidth=2;ctx.shadowColor='#ff60a3';ctx.shadowBlur=15;rounded(-101,-30,202,53,8);ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle='#ffe4ec';ctx.textAlign='center';ctx.font='700 18px Space Grotesk, sans-serif';ctx.fillText('PRIDE ♥ TONIGHT',0,4);ctx.restore();
    }
  }
  function drawCloud(x,y,s){ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.globalAlpha=.16;ctx.fillStyle='#fff0e5';ctx.beginPath();ctx.ellipse(0,7,44,10,0,0,Math.PI*2);ctx.ellipse(-18,1,18,12,0,0,Math.PI*2);ctx.ellipse(5,-3,20,16,0,0,Math.PI*2);ctx.ellipse(25,4,17,11,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  function drawLampPosts(h,w){for(let i=-1;i<Math.ceil(w/420)+2;i++){const x=i*420-(state.camera*.48%420)+210;const base=h*.72;ctx.strokeStyle='#3c2b49';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,base);ctx.lineTo(x,h*.30);ctx.quadraticCurveTo(x,h*.27,x+27,h*.27);ctx.lineTo(x+36,h*.30);ctx.stroke();ctx.fillStyle='#ffe9b5';ctx.shadowColor='#ffd688';ctx.shadowBlur=20;ctx.beginPath();ctx.ellipse(x+34,h*.31,9,6,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#453149';ctx.beginPath();ctx.ellipse(x,base+2,18,5,0,0,Math.PI*2);ctx.fill();}}
  function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}

  function drawPerson(x, ground, scale, colors, style, isPlayer, phase, kissed) {
    const bob = Math.sin(state.time*4 + phase) * 1.7;
    ctx.save(); ctx.translate(x, ground + bob); ctx.scale(scale, scale);
    // Ground shadow
    ctx.fillStyle='#23192c55';ctx.beginPath();ctx.ellipse(0,1,31,7,0,0,Math.PI*2);ctx.fill();
    // Legs and shoes
    const step = state.started && isPlayer && (state.keys.ArrowLeft||state.keys.ArrowRight||state.keys.a||state.keys.d||state.touch) ? Math.sin(state.time*13)*4 : Math.sin(state.time*3+phase)*1.5;
    ctx.lineCap='round';ctx.strokeStyle='#e3b18d';ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-8,-33);ctx.lineTo(-10+step,-7);ctx.moveTo(8,-33);ctx.lineTo(10-step,-7);ctx.stroke();
    ctx.strokeStyle=colors[1];ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(-10+step,-7);ctx.lineTo(-14+step,-2);ctx.moveTo(10-step,-7);ctx.lineTo(14-step,-2);ctx.stroke();
    ctx.fillStyle='#2e263c';ctx.beginPath();ctx.ellipse(-16+step,-2,9,4,0,0,Math.PI*2);ctx.ellipse(15-step,-2,9,4,0,0,Math.PI*2);ctx.fill();
    // Body / outfit
    ctx.fillStyle=colors[1];ctx.beginPath();ctx.moveTo(-13,-70);ctx.quadraticCurveTo(-20,-69,-21,-57);ctx.lineTo(-18,-31);ctx.quadraticCurveTo(0,-25,18,-31);ctx.lineTo(21,-57);ctx.quadraticCurveTo(18,-69,12,-70);ctx.lineTo(7,-73);ctx.lineTo(-8,-73);ctx.closePath();ctx.fill();
    // Collar and outfit details
    ctx.fillStyle=colors[2];ctx.beginPath();ctx.moveTo(-8,-72);ctx.lineTo(0,-61);ctx.lineTo(8,-72);ctx.lineTo(4,-76);ctx.lineTo(-4,-76);ctx.closePath();ctx.fill();
    if(style%3===0){ctx.strokeStyle='#ffffffaa';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-14,-49);ctx.lineTo(14,-49);ctx.stroke();}
    if(style%3===1){ctx.fillStyle='#ffffffa8';for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(-5+j*5,-48,1.2,0,Math.PI*2);ctx.fill();}}
    // Arms
    ctx.strokeStyle=colors[0];ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(-17,-65);ctx.quadraticCurveTo(-27,-52,-20,-42);ctx.moveTo(17,-65);ctx.quadraticCurveTo(27,-53,20,-42);ctx.stroke();
    ctx.strokeStyle=colors[1];ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(-20,-43);ctx.lineTo(-19,-38);ctx.moveTo(20,-43);ctx.lineTo(19,-38);ctx.stroke();
    // Neck, face
    ctx.fillStyle=colors[0];ctx.fillRect(-5,-81,10,12);ctx.fillStyle=colors[0];ctx.beginPath();ctx.ellipse(0,-91,14,17,0,0,Math.PI*2);ctx.fill();
    // Hair silhouette and signature hairdo
    ctx.fillStyle=colors[3];ctx.beginPath();ctx.moveTo(-14,-91);ctx.quadraticCurveTo(-18,-108,-3,-109);ctx.quadraticCurveTo(13,-113,16,-98);ctx.lineTo(13,-91);ctx.quadraticCurveTo(7,-99,1,-101);ctx.quadraticCurveTo(-4,-93,-14,-92);ctx.fill();
    if(style===1){ctx.beginPath();ctx.arc(10,-105,8,0,Math.PI*2);ctx.fill();}
    if(style===2){ctx.beginPath();ctx.moveTo(-12,-99);ctx.lineTo(-21,-101);ctx.lineTo(-13,-91);ctx.fill();}
    // Face details
    ctx.fillStyle='#382839';ctx.beginPath();ctx.arc(-5,-91,1.2,0,Math.PI*2);ctx.arc(5,-91,1.2,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#a45163';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-86,3.5,.15,Math.PI-.15);ctx.stroke();
    ctx.fillStyle='#ff9b9b66';ctx.beginPath();ctx.ellipse(-9,-85,3,2,0,0,Math.PI*2);ctx.ellipse(9,-85,3,2,0,0,Math.PI*2);ctx.fill();
    if(isPlayer){ctx.fillStyle='#ff81ae';ctx.beginPath();ctx.arc(0,-110,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,-110,1.5,0,Math.PI*2);ctx.fill();}
    if(kissed){ctx.fillStyle='#ffb6d2';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText('♥',0,-119+Math.sin(state.time*3+phase)*2);}
    ctx.restore();
  }

  function draw() {
    const dpr=Math.min(window.devicePixelRatio||1,2);
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.scale(unit,unit);
    drawBackground();
    // World characters, grounded along the promenade.
    const ground = viewHeight*.76;
    const cameraMax=Math.max(0,stageLength-viewWidth+100);
    state.camera=Math.max(0,Math.min(cameraMax,state.player-viewWidth*.42));
    for(const target of state.targets){
      const sx=target.x-state.camera;
      if(sx>-120&&sx<viewWidth+120){
        drawPerson(sx,ground,.9,target.colors,target.style,false,target.phase,target.kissed);
        if(!target.kissed){ctx.save();ctx.textAlign='center';ctx.font='700 10px Space Grotesk, sans-serif';ctx.fillStyle='#fff4f5';ctx.shadowColor='#34203c';ctx.shadowBlur=5;ctx.fillText(target.name,sx,ground-132);ctx.restore();}
        else {ctx.save();ctx.textAlign='center';ctx.fillStyle='#ffe8ef';ctx.font='700 8px Space Grotesk, sans-serif';ctx.fillText('CONNECTED',sx,ground-130);ctx.restore();}
      }
    }
    drawPerson(state.player-state.camera,ground,1,palettes[0],3,true,0,false);
    // Animated sparkles and hearts.
    for(let i=state.effects.length-1;i>=0;i--){const e=state.effects[i];const age=state.time-e.born;if(age>1.3){state.effects.splice(i,1);continue;}const a=1-age/1.3;ctx.save();ctx.globalAlpha=a;ctx.fillStyle=e.color;ctx.font=`${e.size}px sans-serif`;ctx.textAlign='center';ctx.fillText(e.char,e.x-state.camera+Math.sin(age*7+e.seed)*12,e.y-age*56);ctx.restore();}
    // Distant decorative hearts drifting in evening air.
    for(let i=0;i<5;i++){const x=((i*237+state.time*12-state.camera*.15)%(viewWidth+100)+viewWidth+100)%(viewWidth+100)-30;const y=viewHeight*.28+Math.sin(state.time*1.1+i*3)*16;ctx.globalAlpha=.26;ctx.fillStyle=i%2?'#ffe9bd':'#ffb8d3';ctx.font='13px sans-serif';ctx.fillText('♥',x,y);ctx.globalAlpha=1;}
  }
  function nearestTarget(){let best=null,dist=Infinity;for(const t of state.targets){if(t.kissed)continue;const d=Math.abs(t.x-state.player);if(d<dist){best=t;dist=d;}}return best&&dist<=120+upgrades.aura*32?best:null;}
  function updateHud(){
    pointsEl.textContent=state.points;document.getElementById('shop-points').textContent=state.points;
    document.getElementById('objective-count').textContent=`${state.kissed} / 6 connections`;
    document.getElementById('progress-fill').style.width=`${state.kissed/6*100}%`;
    document.getElementById('level-number').textContent=String(state.stage).padStart(2,'0');
    document.getElementById('chapter-name').textContent=chapters[(state.stage-1)%chapters.length];
    document.getElementById('goal-text').textContent=state.complete?'All the hearts found!':nearestTarget()?`A little chemistry with ${nearestTarget().name}`:'Stroll until sparks fly';
    prompt.classList.toggle('visible',state.started&&!state.complete&&!!nearestTarget()&&!state.shopOpen);
    document.getElementById('objective-title').textContent=state.complete?'LOVE, EVERYWHERE':'YOUR LOVE STORY';
    document.querySelectorAll('.buy-button').forEach(button=>{const type=button.dataset.buy,level=upgrades[type],cost=upgradeInfo[type].costs[level];button.innerHTML=level>=3?'MAXED':'<span>'+cost+'</span> ✦';button.disabled=level>=3||state.points<cost;document.getElementById(`${type}-level`).textContent=`LEVEL ${level} / 3`;});
  }
  function showToast(message){toast.textContent=message;toast.classList.add('show');state.toastTimer=1.6;}
  function makeEffect(x,y,char,color,size=18){state.effects.push({x,y,char,color,size,born:state.time,seed:Math.random()*10});}
  function kiss(){
    if(!state.started||state.shopOpen||state.complete)return;
    const target=nearestTarget();if(!target)return;
    target.kissed=true;state.kissed++;const earned=10+upgrades.charm*2;state.points+=earned;
    showToast(`♡  ${target.name} says yes!  +${earned} Gay Points`);
    for(let i=0;i<17;i++)makeEffect(target.x+(Math.random()-.5)*68,viewHeight*.76-65-Math.random()*74,['♥','✦','♡','✧'][i%4],['#ff79ad','#ffe08c','#d1b3ff'][i%3],12+Math.random()*13);
    updateHud();
    if(state.kissed===6){state.complete=true;setTimeout(showCompletion,650);}
  }
  function showCompletion(){
    if(!state.complete)return;
    overlay.innerHTML=`<div class="intro-card completion-card"><div class="eyebrow"><span>✦</span> STAGE ${String(state.stage).padStart(2,'0')} COMPLETE <span>✦</span></div><h1>Six sweet<br><em>connections.</em></h1><p>That's what we call a perfect night out. You earned <strong>Gay Points</strong> and left a little more love in the world.</p><button id="next-stage" class="primary-button">${state.stage===1?'NEXT: NEON NIGHT MARKET':'NEXT ADVENTURE'} <span>→</span></button><div class="consent-note"><span>♡</span> The best power-up is being yourself.</div></div><div class="intro-sticker sticker-one">LOVE WINS<br>AGAIN <span>♡</span></div>`;
    overlay.classList.remove('hidden');document.getElementById('next-stage').addEventListener('click',nextStage);
  }
  function nextStage(){state.stage++;state.player=120;state.camera=0;state.complete=false;state.started=true;makeTargets();overlay.classList.add('hidden');updateHud();}
  function openShop(){state.shopOpen=true;document.getElementById('shop-panel').classList.add('open');document.getElementById('shop-panel').setAttribute('aria-hidden','false');document.getElementById('shop-scrim').classList.add('open');updateHud();}
  function closeShop(){state.shopOpen=false;document.getElementById('shop-panel').classList.remove('open');document.getElementById('shop-panel').setAttribute('aria-hidden','true');document.getElementById('shop-scrim').classList.remove('open');updateHud();}
  function toggleShop(){if(state.shopOpen)closeShop();else openShop();}
  document.getElementById('start-button').addEventListener('click',()=>{state.started=true;overlay.classList.add('hidden');updateHud();});
  document.getElementById('shop-button').addEventListener('click',toggleShop);
  document.getElementById('close-shop').addEventListener('click',closeShop);
  document.getElementById('shop-scrim').addEventListener('click',closeShop);
  document.querySelectorAll('[data-buy]').forEach(button=>button.addEventListener('click',()=>{const type=button.dataset.buy;const level=upgrades[type];if(level>=3)return;const cost=upgradeInfo[type].costs[level];if(state.points<cost)return;state.points-=cost;upgrades[type]++;updateHud();showToast(`${['Golden Charisma','Heart Eyes Aura','Flirtatious Stride'][['charm','aura','stride'].indexOf(type)]} upgraded!`);}));
  window.addEventListener('keydown',e=>{
    if(['ArrowLeft','ArrowRight',' ','ArrowUp','ArrowDown'].includes(e.key))e.preventDefault();
    if(e.repeat)return;
    if(e.key==='u'||e.key==='U'){toggleShop();return;}
    if(e.key==='Escape'&&state.shopOpen){closeShop();return;}
    if([' ','Enter','e','E'].includes(e.key)){if(!state.started){state.started=true;overlay.classList.add('hidden');updateHud();}else kiss();return;}
    state.keys[e.key]=true;
  });
  window.addEventListener('keyup',e=>{state.keys[e.key]=false;});
  function bindTouch(id, direction){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(direction==='kiss')kiss();else{state.touch=direction;state.facing=direction;}});const stop=e=>{if(direction!=='kiss'){state.touch=0;}};el.addEventListener('pointerup',stop);el.addEventListener('pointercancel',stop);el.addEventListener('lostpointercapture',stop);}
  bindTouch('touch-left',-1);bindTouch('touch-right',1);bindTouch('touch-kiss','kiss');
  function frame(now){const dt=Math.min(.04,(now-state.last)/1000||0);state.last=now;state.time+=dt;
    if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)toast.classList.remove('show');}
    if(state.started&&!state.shopOpen&&!state.complete){let dir=state.touch||0;if(state.keys.ArrowLeft||state.keys.a||state.keys.A)dir=-1;if(state.keys.ArrowRight||state.keys.d||state.keys.D)dir=1;if(dir){state.player+=dir*dt*(235+upgrades.stride*42);state.facing=dir;}state.player=Math.max(55,Math.min(stageLength-100,state.player));}
    draw();updateHud();requestAnimationFrame(frame);
  }
  updateHud();requestAnimationFrame(frame);
})();
