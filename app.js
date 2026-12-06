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
  const state = { started: false, points: 0, stage: 1, player: 120, facing: 1, camera: 0, kissed: 0, targets: [], keys: {}, touch: 0, last: 0, time: 0, effects: [], toastTimer: 0, shopOpen: false, complete: false, boss: { active: false, started: false, done: false, step: 0, deadline: 0, retryAt: 0 } };
  let width = 0, height = 0, unit = 1, viewWidth = 1000, viewHeight = 600;
  const stageLength = 3100;
  const bossSequence = ['SPACE', 'E', 'SPACE', 'ENTER'];
  const hasBoss = () => state.stage % 3 === 0;
  const bossX = () => stageLength - 230;

  function makeTargets() {
    const stageNames = names[(state.stage - 1) % names.length];
    state.targets = [405, 810, 1215, 1620, 2040, 2470].map((x, i) => ({ x: x + ((state.stage - 1) % 3) * 32, name: stageNames[i], colors: palettes[(state.stage - 1 + i) % palettes.length], kissed: false, style: (i + state.stage) % 5, phase: i * 1.6 }));
    state.kissed = 0;
    state.boss = { active: false, started: false, done: false, step: 0, deadline: 0, retryAt: 0 };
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
    const scene = (state.stage - 1) % chapters.length;
    if (scene === 0) drawPromenade();
    else if (scene === 1) drawNightMarket();
    else if (scene === 2) drawBoardwalk();
    else drawRooftop();
  }
  function drawPixelSky(colors) {
    const w=viewWidth,h=viewHeight;
    for(let i=0;i<colors.length;i++){ctx.fillStyle=colors[i];ctx.fillRect(0,Math.floor(i*h/colors.length),w,Math.ceil(h/colors.length)+1);}
    ctx.fillStyle='#ffffff18';
    for(let y=42;y<h*.48;y+=9)for(let x=(y/9|0)%4;x<w;x+=13)if(((x*3+y*5)|0)%5===0)ctx.fillRect(x,y,3,2);
  }
  function drawPromenade(){
    const w=viewWidth,h=viewHeight;drawPixelSky(['#343151','#45405f','#6f5275','#b66f85','#e79b91','#f4c49c']);
    const sunX=Math.floor(w*.72-state.camera*.08);ctx.fillStyle='#ffe8b5';ctx.fillRect(sunX-26,h*.36-26,52,52);ctx.fillStyle='#ffd68f';ctx.fillRect(sunX-18,h*.36-34,36,68);ctx.fillRect(sunX-34,h*.36-18,68,36);
    for(let i=-1;i<Math.ceil(w/150)+3;i++){const bx=i*150-(state.camera*.22%330),bh=70+((i*37+180)%80),bw=90+((i*23+40)%45),sy=h*.53;ctx.fillStyle=i%2?'#594665':'#51415f';ctx.fillRect(bx,sy-bh,bw,bh+10);ctx.fillStyle='#ffd9a054';for(let y=sy-bh+13;y<sy-10;y+=17)for(let x=bx+10;x<bx+bw-8;x+=18)if(((x+y+i*7)|0)%3!==0)ctx.fillRect(x,y,5,7);}
    const horizon=h*.55;ctx.fillStyle='#74556e';ctx.fillRect(0,horizon,w,h-horizon);ctx.fillStyle='#5a4864';ctx.fillRect(0,horizon+46,w,h-horizon-46);ctx.fillStyle='#3e3654';ctx.fillRect(0,horizon+132,w,h-horizon-132);
    ctx.strokeStyle='#f6c1a21c';ctx.lineWidth=1;for(let i=-9;i<18;i++){const x=i*120-state.camera*.63%120;ctx.beginPath();ctx.moveTo(w*.51+(x-w*.51)*.12,horizon);ctx.lineTo(x,h);ctx.stroke();}for(let y=horizon+25;y<h+70;y+=40+(y-horizon)*.08){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.fillStyle='#322a48';ctx.fillRect(0,h*.145,w,3);for(let i=0;i<14;i++){const x=(i*90-state.camera*.34+100)%(w+100)-35,y=h*.145+(i%3)*7;ctx.fillStyle=['#ffd47d','#ff82ae','#bba0ff','#7de6d2'][i%4];ctx.fillRect(x,y,7,7);ctx.fillRect(x+2,y+7,3,4);}drawLampPosts(h,w);
  }
  function drawNightMarket(){
    const w=viewWidth,h=viewHeight;drawPixelSky(['#11152f','#182044','#242b55','#49345f','#775071']);
    ctx.fillStyle='#ffe7bd';ctx.fillRect(w*.76-state.camera*.06,h*.16,24,24);ctx.fillStyle='#49345f';ctx.fillRect(w*.76-state.camera*.06+8,h*.14,24,24);
    const skyline=h*.58,off=state.camera*.18%180;for(let i=-1;i<Math.ceil(w/180)+2;i++){const x=i*180-off,bh=95+(i*47%95);ctx.fillStyle=i%2?'#25274b':'#302849';ctx.fillRect(x,skyline-bh,145,bh+8);ctx.fillStyle=['#37e5d0','#fa55ba','#ffd36b'][((i%3)+3)%3];for(let y=skyline-bh+18;y<skyline-12;y+=27)for(let wx=x+16;wx<x+130;wx+=32)if(((wx+y+i)|0)%2===0)ctx.fillRect(wx,y,10,4);}
    ctx.fillStyle='#302646';ctx.fillRect(0,h*.59,w,h*.41);ctx.fillStyle='#49314d';ctx.fillRect(0,h*.69,w,h*.31);ctx.fillStyle='#211d3a';ctx.fillRect(0,h*.87,w,h*.13);
    for(let i=-1;i<Math.ceil(w/260)+2;i++){const x=i*260-(state.camera*.52%260)+60,y=h*.53;ctx.fillStyle='#211c39';ctx.fillRect(x,y,176,112);ctx.fillStyle=['#ea508e','#42d8c8','#a77bff'][((i%3)+3)%3];ctx.fillRect(x+8,y+8,160,6);ctx.fillRect(x+8,y+18,7,84);ctx.fillRect(x+161,y+18,7,84);ctx.fillStyle='#3a2b48';ctx.fillRect(x+18,y+28,140,75);ctx.fillStyle='#f4bb72';ctx.fillRect(x+31,y+46,12,57);ctx.fillRect(x+65,y+36,12,67);ctx.fillRect(x+101,y+52,12,51);ctx.fillRect(x+135,y+41,12,62);ctx.fillStyle='#fff0ce';ctx.font='700 11px Space Grotesk, sans-serif';ctx.textAlign='center';ctx.fillText(['NIGHT BITES','SWEET TALK','PRIDE GOODS'][((i%3)+3)%3],x+88,y-8);}
    for(let i=0;i<12;i++){const x=(i*103-state.camera*.3+80)%(w+60);ctx.fillStyle=['#ff64b5','#55e4d1','#ffd36b'][i%3];ctx.fillRect(x,h*.25+(i%3)*18,5,11);ctx.fillRect(x-3,h*.28+(i%3)*18,11,3);}
  }
  function drawBoardwalk(){
    const w=viewWidth,h=viewHeight;drawPixelSky(['#5a416d','#a05c78','#e28782','#f4ad83','#ffd29a']);const horizon=h*.53;
    const sunX=w*.72-state.camera*.07;ctx.fillStyle='#ffe5ad';ctx.fillRect(sunX-34,h*.25-34,68,68);ctx.fillStyle='#ffb77f';ctx.fillRect(sunX-42,h*.25-4,84,8);
    ctx.fillStyle='#4e8290';ctx.fillRect(0,horizon,w,h*.22);for(let i=0;i<12;i++){const y=horizon+12+i*9;ctx.fillStyle=i%2?'#78adb0':'#a3c7b1';ctx.fillRect((i*71-state.camera*.34)%(w+120)-40,y,70+i%3*15,3);}
    ctx.fillStyle='#ecd0a0';ctx.fillRect(0,h*.75,w,h*.25);ctx.fillStyle='#c48c72';ctx.fillRect(0,h*.81,w,h*.19);ctx.strokeStyle='#8c625f66';ctx.lineWidth=2;for(let y=h*.79;y<h;y+=24){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}for(let x=-100;x<w+160;x+=150){const xx=x-state.camera*.62%150;ctx.beginPath();ctx.moveTo(w*.5+(xx-w*.5)*.24,h*.75);ctx.lineTo(xx,h);ctx.stroke();}
    for(let i=-1;i<Math.ceil(w/300)+2;i++){const x=i*300-(state.camera*.2%300)+30,top=h*.41;ctx.fillStyle='#46384e';ctx.fillRect(x,top,9,h*.34);ctx.fillStyle='#336b59';ctx.fillRect(x-36,top-5,80,7);for(let j=0;j<5;j++)ctx.fillRect(x-35+j*18,top-19+(j%2)*5,19,7);ctx.fillStyle='#fff1d2';ctx.fillRect(x+3,top+10,3,17);}
  }
  function drawRooftop(){
    const w=viewWidth,h=viewHeight;drawPixelSky(['#12152e','#1c1c43','#30234f','#57335f','#92516e']);
    for(let i=0;i<35;i++){const x=(i*137+state.camera*.04)%(w+20),y=(i*71+29)%Math.floor(h*.48);ctx.fillStyle=i%4?'#ffe9b9':'#ff9fc9';ctx.fillRect(x,y,i%5===0?3:2,i%5===0?3:2);}
    const sy=h*.65,off=state.camera*.18%170;for(let i=-1;i<Math.ceil(w/170)+2;i++){const x=i*170-off,bh=90+(i*43%100);ctx.fillStyle=i%2?'#272441':'#332743';ctx.fillRect(x,sy-bh,150,bh);ctx.fillStyle='#ffca8a';for(let y=sy-bh+14;y<sy-8;y+=19)for(let wx=x+12;wx<x+140;wx+=22)if(((wx+y+i)|0)%3!==0)ctx.fillRect(wx,y,6,8);}
    ctx.fillStyle='#45314f';ctx.fillRect(0,h*.68,w,h*.32);ctx.fillStyle='#30243e';ctx.fillRect(0,h*.83,w,h*.17);ctx.strokeStyle='#a5759a66';ctx.lineWidth=2;for(let x=0;x<w;x+=105){ctx.beginPath();ctx.moveTo(x,h*.68);ctx.lineTo(x,h);ctx.stroke();}for(let y=h*.75;y<h;y+=36){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
    ctx.fillStyle='#211b35';ctx.fillRect(0,h*.13,w,3);for(let i=0;i<16;i++){const x=(i*84-state.camera*.28+40)%(w+50),y=h*.13+(i%3)*8;ctx.fillStyle=['#ff668e','#ffcf69','#6de0d1','#ae83ff'][i%4];ctx.fillRect(x,y,7,7);ctx.fillRect(x+2,y+7,3,4);}
    const rx=w*.55-state.camera*.04;ctx.strokeStyle='#ff7ead';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(rx-105,h*.5);ctx.bezierCurveTo(rx-80,h*.27,rx+78,h*.27,rx+105,h*.5);ctx.stroke();ctx.strokeStyle='#ffcf6a';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(rx-80,h*.47);ctx.bezierCurveTo(rx-60,h*.31,rx+60,h*.31,rx+80,h*.47);ctx.stroke();
  }
  function drawLampPosts(h,w){for(let i=-1;i<Math.ceil(w/420)+2;i++){const x=i*420-(state.camera*.48%420)+210,base=h*.72;ctx.strokeStyle='#3c2b49';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x,base);ctx.lineTo(x,h*.30);ctx.quadraticCurveTo(x,h*.27,x+27,h*.27);ctx.lineTo(x+36,h*.30);ctx.stroke();ctx.fillStyle='#ffe9b5';ctx.shadowColor='#ffd688';ctx.shadowBlur=20;ctx.beginPath();ctx.ellipse(x+34,h*.31,9,6,0,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#453149';ctx.beginPath();ctx.ellipse(x,base+2,18,5,0,0,Math.PI*2);ctx.fill();}}
  function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);}

  function drawPerson(x, ground, scale, colors, style, isPlayer, phase, kissed) {
    const bob = Math.floor(Math.sin(state.time*4 + phase) * 2);
    ctx.save(); ctx.translate(Math.floor(x), Math.floor(ground + bob)); ctx.scale(scale, scale);
    // Ground shadow
    ctx.fillStyle='#23192c55';ctx.beginPath();ctx.ellipse(0,1,31,7,0,0,Math.PI*2);ctx.fill();
    // Legs and shoes: chunky 4-frame pixel walk
    const walking = state.started && isPlayer && (state.keys.ArrowLeft||state.keys.ArrowRight||state.keys.a||state.keys.d||state.touch);
    const step = walking ? (Math.floor(state.time*10)%2 ? 5 : -5) : 0;
    ctx.fillStyle='#1f2638';ctx.fillRect(-17,-12,12,12);ctx.fillRect(7,-12,12,12);
    ctx.fillStyle='#e3b18d';ctx.fillRect(-11+step,-31,9,22);ctx.fillRect(4-step,-31,9,22);
    ctx.fillStyle='#2e263c';ctx.fillRect(-20+step,-5,16,5);ctx.fillRect(6-step,-5,16,5);
    // Body / outfit: crisp block sprite silhouette
    ctx.fillStyle='#34283f';ctx.fillRect(-18,-68,36,39);
    ctx.fillStyle=colors[1];ctx.fillRect(-16,-70,32,37);ctx.fillRect(-20,-64,40,25);
    // Collar and outfit details
    ctx.fillStyle=colors[2];ctx.fillRect(-8,-73,16,8);ctx.fillRect(-5,-65,10,6);
    if(style%3===0){ctx.strokeStyle='#ffffffaa';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-14,-49);ctx.lineTo(14,-49);ctx.stroke();}
    if(style%3===1){ctx.fillStyle='#ffffffa8';for(let j=0;j<3;j++){ctx.beginPath();ctx.arc(-5+j*5,-48,1.2,0,Math.PI*2);ctx.fill();}}
    // Pixel arms and cuffs
    ctx.fillStyle='#34283f';ctx.fillRect(-28,-64,12,27);ctx.fillRect(16,-64,12,27);
    ctx.fillStyle=colors[0];ctx.fillRect(-26,-63,9,23);ctx.fillRect(17,-63,9,23);
    ctx.fillRect(-27,-43,11,8);ctx.fillRect(16,-43,11,8);
    // Hair sits behind a fully drawn head so small mobile canvases never show a face on a hair block.
    ctx.fillStyle=colors[3];ctx.fillRect(-15,-105,30,25);ctx.fillRect(-17,-98,4,13);
    if(style===1)ctx.fillRect(9,-108,8,12);
    if(style===2){ctx.fillRect(-21,-102,7,9);ctx.fillRect(-18,-105,6,6);}
    // Neck and complete face, outlined and filled independently from the hair silhouette.
    ctx.fillStyle='#34283f';ctx.fillRect(-8,-84,16,18);ctx.fillRect(-12,-101,24,24);
    ctx.fillStyle=colors[0];ctx.fillRect(-9,-99,18,19);ctx.fillRect(-6,-82,12,14);
    // Short pixel fringe stays above the eyes; it cannot cover the face features.
    ctx.fillStyle=colors[3];ctx.fillRect(-12,-107,24,8);ctx.fillRect(-12,-100,5,4);ctx.fillRect(7,-100,5,4);
    // Face details: square eyes, no antialiased curves.
    ctx.fillStyle='#382839';ctx.fillRect(-7,-94,3,4);ctx.fillRect(4,-94,3,4);
    ctx.fillStyle='#fff2e8';ctx.fillRect(-6,-93,1,1);ctx.fillRect(5,-93,1,1);
    ctx.fillStyle='#a45163';ctx.fillRect(-3,-86,6,2);
    ctx.fillStyle='#ff9b9b66';ctx.fillRect(-11,-88,5,3);ctx.fillRect(6,-88,5,3);
    if(isPlayer){ctx.fillStyle='#ff81ae';ctx.beginPath();ctx.arc(0,-110,4,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(0,-110,1.5,0,Math.PI*2);ctx.fill();}
    if(kissed){ctx.fillStyle='#ffb6d2';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText('♥',0,-119+Math.sin(state.time*3+phase)*2);}
    ctx.restore();
    ctx.imageSmoothingEnabled=false;
  }

  function draw() {
    const dpr=Math.min(window.devicePixelRatio||1,2);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.setTransform(dpr*unit,0,0,dpr*unit,0,0);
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
    if(hasBoss()&&state.boss.active&&!state.boss.done){
      const bx=bossX()-state.camera;
      if(bx>-180&&bx<viewWidth+180){
        ctx.save();ctx.translate(bx,ground);const stripes=['#ff648f','#ffb85b','#ffe56b','#60d8a6','#55b9ee','#ad7cfa'];stripes.forEach((color,i)=>{ctx.fillStyle=color;ctx.fillRect(-43+i*2,-132+i*7,86-i*4,13);});ctx.restore();
        drawPerson(bx,ground,1.48,['#d99a78','#7c3d79','#ffe07b','#281b37'],1,false,0,false);
        ctx.save();ctx.fillStyle='#ffe07b';ctx.beginPath();ctx.moveTo(bx-14,ground-158);ctx.lineTo(bx-11,ground-174);ctx.lineTo(bx-3,ground-164);ctx.lineTo(bx+2,ground-177);ctx.lineTo(bx+8,ground-164);ctx.lineTo(bx+14,ground-171);ctx.lineTo(bx+15,ground-157);ctx.fill();ctx.textAlign='center';ctx.font='700 12px Space Grotesk, sans-serif';ctx.fillStyle='#fff0f8';ctx.shadowColor='#2a1538';ctx.shadowBlur=6;ctx.fillText('THE HEARTTHROB BOSS',bx,ground-198);ctx.restore();
      }
      if(state.boss.started){
        const boxW=Math.min(390,viewWidth-36),boxX=(viewWidth-boxW)/2,boxY=viewHeight*.28;
        ctx.save();ctx.fillStyle='#211832e8';ctx.fillRect(boxX,boxY,boxW,94);ctx.strokeStyle='#ff82b8';ctx.lineWidth=2;ctx.strokeRect(boxX,boxY,boxW,94);
        ctx.textAlign='center';ctx.fillStyle='#ffd2e6';ctx.font='700 11px Space Grotesk, sans-serif';ctx.fillText('QUICK KISS!  '+(state.boss.step+1)+' / '+bossSequence.length,viewWidth/2,boxY+22);
        ctx.fillStyle='#fff';ctx.font='700 22px Space Grotesk, sans-serif';ctx.fillText(`PRESS ${bossSequence[state.boss.step]}`,viewWidth/2,boxY+54);
        ctx.fillStyle='#d9c6e8';ctx.font='11px DM Sans, sans-serif';ctx.fillText('Tap KISS on mobile • each prompt is timed',viewWidth/2,boxY+77);ctx.restore();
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
    const bossReady=hasBoss()&&state.boss.active&&!state.boss.done;
    document.getElementById('objective-count').textContent=bossReady?`6 / 6 connections · ${state.boss.started?state.boss.step:0} / 4 kisses`:`${state.kissed} / 6 connections`;
    document.getElementById('progress-fill').style.width=`${bossReady?100:state.kissed/6*100}%`;
    document.getElementById('level-number').textContent=String(state.stage).padStart(2,'0');
    document.getElementById('chapter-name').textContent=chapters[(state.stage-1)%chapters.length];
    const near=nearestTarget();
    document.getElementById('goal-text').textContent=state.complete?'All the hearts found!':near?`A little chemistry with ${near.name}`:bossReady?(state.boss.started?'Match the prompt for a mutual kiss!':Math.abs(bossX()-state.player)<170?'The Heartthrob Boss is ready to meet you':'Meet the Heartthrob Boss at the end of the scene'):'Stroll until sparks fly';
    const bossInRange=bossReady&&Math.abs(bossX()-state.player)<=170&&!state.boss.started;
    prompt.classList.toggle('visible',state.started&&!state.complete&&!state.shopOpen&&(!!near||bossInRange));
    prompt.querySelector('.prompt-key').textContent='SPACE';
    prompt.children[1].textContent=bossInRange?'START KISS QTE':'ASK FOR A KISS';
    document.getElementById('objective-title').textContent=state.complete?'LOVE, EVERYWHERE':bossReady?'THE BIG MEET-CUTE':'YOUR LOVE STORY';
    document.querySelectorAll('.buy-button').forEach(button=>{const type=button.dataset.buy,level=upgrades[type],cost=upgradeInfo[type].costs[level];button.innerHTML=level>=3?'MAXED':'<span>'+cost+'</span> ✦';button.disabled=level>=3||state.points<cost;document.getElementById(`${type}-level`).textContent=`LEVEL ${level} / 3`;});
  }
  function showToast(message){toast.textContent=message;toast.classList.add('show');state.toastTimer=1.6;}
  function makeEffect(x,y,char,color,size=18){state.effects.push({x,y,char,color,size,born:state.time,seed:Math.random()*10});}
  function kiss(input='KISS'){
    if(!state.started||state.shopOpen||state.complete)return;
    if(state.boss.active&&!state.boss.done){
      if(Math.abs(bossX()-state.player)>170)return;
      if(!state.boss.started){
        if(state.time<state.boss.retryAt)return;
        state.boss.started=true;state.boss.step=0;state.boss.deadline=state.time+1.35;
        showToast('The Heartthrob Boss is ready—match the prompts!');updateHud();return;
      }
      if(input!=='KISS'&&input!==bossSequence[state.boss.step])return;
      state.boss.step++;
      if(state.boss.step===bossSequence.length){
        state.boss.started=false;state.boss.done=true;state.points+=50;state.complete=true;
        showToast('♡ The boss says yes! +50 Gay Points');
        for(let i=0;i<36;i++)makeEffect(bossX()+(Math.random()-.5)*110,viewHeight*.76-95-Math.random()*125,['♥','✦','♡','✧'][i%4],['#ff79ad','#ffe08c','#d1b3ff'][i%3],14+Math.random()*18);
        updateHud();setTimeout(showCompletion,850);return;
      }
      state.boss.deadline=state.time+1.35;showToast('Perfect timing! Keep the sweet talk going.');updateHud();return;
    }
    const target=nearestTarget();if(!target)return;
    target.kissed=true;state.kissed++;const earned=10+upgrades.charm*2;state.points+=earned;
    showToast(`♡  ${target.name} says yes!  +${earned} Gay Points`);
    for(let i=0;i<17;i++)makeEffect(target.x+(Math.random()-.5)*68,viewHeight*.76-65-Math.random()*74,['♥','✦','♡','✧'][i%4],['#ff79ad','#ffe08c','#d1b3ff'][i%3],12+Math.random()*13);
    updateHud();
    if(state.kissed===6){
      if(hasBoss()){state.boss.active=true;showToast('A special guest arrived at the end of the scene!');updateHud();}
      else{state.complete=true;setTimeout(showCompletion,650);}
    }
  }
  function showCompletion(){
    if(!state.complete)return;
    overlay.innerHTML=`<div class="intro-card completion-card"><div class="eyebrow"><span>✦</span> STAGE ${String(state.stage).padStart(2,'0')} COMPLETE <span>✦</span></div><h1>${hasBoss()?'The big boss<br><em>said yes.</em>':'Six sweet<br><em>connections.</em>'}</h1><p>${hasBoss()?'You nailed every kiss prompt and shared a mutual, unforgettable smooch. The boss even tipped you ':'That is what we call a perfect night out. You earned '}<strong>Gay Points</strong>${hasBoss()?'!':' and left a little more love in the world.'}</p><button id="next-stage" class="primary-button">${state.stage===1?'NEXT: NEON NIGHT MARKET':'NEXT ADVENTURE'} <span>→</span></button><div class="consent-note"><span>♡</span> The best power-up is being yourself.</div></div><div class="intro-sticker sticker-one">LOVE WINS<br>AGAIN <span>♡</span></div>`;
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
    if([' ','Enter','e','E'].includes(e.key)){if(!state.started){state.started=true;overlay.classList.add('hidden');updateHud();}else kiss(e.key===' '?'SPACE':e.key==='Enter'?'ENTER':'E');return;}
    state.keys[e.key]=true;
  });
  window.addEventListener('keyup',e=>{state.keys[e.key]=false;});
  function bindTouch(id, direction){const el=document.getElementById(id);el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);if(direction==='kiss')kiss();else{state.touch=direction;state.facing=direction;}});const stop=e=>{if(direction!=='kiss'){state.touch=0;}};el.addEventListener('pointerup',stop);el.addEventListener('pointercancel',stop);el.addEventListener('lostpointercapture',stop);}
  bindTouch('touch-left',-1);bindTouch('touch-right',1);bindTouch('touch-kiss','kiss');
  function frame(now){const dt=Math.min(.04,(now-state.last)/1000||0);state.last=now;state.time+=dt;
    if(state.toastTimer>0){state.toastTimer-=dt;if(state.toastTimer<=0)toast.classList.remove('show');}
    if(state.boss.started&&state.time>state.boss.deadline){state.boss.started=false;state.boss.step=0;state.boss.retryAt=state.time+.65;showToast('No pressure—take a breath and try the kiss again.');updateHud();}
    if(state.started&&!state.shopOpen&&!state.complete&&!state.boss.started){let dir=state.touch||0;if(state.keys.ArrowLeft||state.keys.a||state.keys.A)dir=-1;if(state.keys.ArrowRight||state.keys.d||state.keys.D)dir=1;if(dir){state.player+=dir*dt*(235+upgrades.stride*42);state.facing=dir;}state.player=Math.max(55,Math.min(stageLength-100,state.player));}
    draw();updateHud();requestAnimationFrame(frame);
  }
  updateHud();requestAnimationFrame(frame);
})();
