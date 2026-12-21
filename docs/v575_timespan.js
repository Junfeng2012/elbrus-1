/* ===== v5.75 时间跨度 3× 长测（1 小时）：旧石器时代 → 太阳终局（约 50 亿年后） ===== */
(function(){
  'use strict';
  if (window.TIMESPAN) return;
  var DEFAULT_DURATION = 3600;     // 3× 加速：基准 3 小时（10800s） ÷ 3 = 1 小时（3600s）
  var BASE_SPAN_SECONDS = 10800;
  var SPEEDUP = 3;
  var MAX_YEAR = 5000000000;
  var EVENTS = [
    {p:0.00, y:-10000, label:'旧石器时代', sub:'打制石器 · 狩猎采集 · 火与洞穴（约公元前 10,000 年）', tag:'PALEOLITHIC'},
    {p:0.055, y:-3300, label:'文字与青铜', sub:'楔形文字 · 古埃及 · 青铜器 · 早期城市', tag:'BRONZE AGE'},
    {p:0.11, y:-500, label:'古典文明', sub:'雅典 · 孔子 · 波斯 · 印度 · 早期帝国', tag:'CLASSICAL'},
    {p:0.155, y:1500, label:'科学革命', sub:'印刷术 · 大航海 · 日心说 · 望远镜', tag:'SCIENCE'},
    {p:0.20, y:1760, label:'工业革命', sub:'蒸汽机 · 铁路 · 电力 · 现代城市', tag:'INDUSTRY'},
    {p:0.25, y:1969, label:'太空时代', sub:'登月 · 互联网 · 卫星 · 个人计算机', tag:'SPACE AGE'},
    {p:0.30, y:2026, label:'现在', sub:'本机 AI 自演化 · GitHub 技能自主下载', tag:'NOW'},
    {p:0.37, y:100000, label:'未来 · 太阳系文明', sub:'推测阶段：地外定居与恒星尺度工程（非预测）', tag:'FUTURE · SPECULATIVE'},
    {p:0.49, y:1000000000, label:'约 10 亿年后', sub:'太阳辐射持续增强 · 地球海洋逐步蒸发', tag:'+1 Gyr'},
    {p:0.61, y:3500000000, label:'约 35 亿年后', sub:'太阳光度继续升高 · 地表环境炽热', tag:'+3.5 Gyr'},
    {p:0.72, y:5000000000, label:'约 50 亿年后 · 红巨星', sub:'核心氢耗尽，外层膨胀逼近地球轨道', tag:'RED GIANT'},
    {p:0.84, y:5000000000, label:'红巨星最大', sub:'水星、金星被吞没 · 地球轨道受热潮汐影响', tag:'MAX RED GIANT'},
    {p:0.92, y:5000000000, label:'外层抛散', sub:'太阳不会“爆炸”：外层缓慢抛散成行星状星云', tag:'PLANETARY NEBULA'},
    {p:1.00, y:5000000000, label:'太阳终局 · 白矮星', sub:'致密核心成为白矮星并逐渐冷却 · 约 50 亿年后', tag:'WHITE DWARF'}
  ];
  var running=false, raf=0, uiBuilt=false, canvas=null, ctx=null, startAt=0, duration=DEFAULT_DURATION, progress=0, lastStage=-1;

  function ensureUi(){
    if (uiBuilt) return; uiBuilt=true;
    var st=document.createElement('style'); st.id='timespan-style';
    st.textContent =
      '#modal-timespan{position:fixed;inset:0;z-index:10100;background:#050505;display:flex;align-items:center;justify-content:center}'+
      '#modal-timespan[hidden]{display:none!important}'+
      '#timespan-shell{width:100vw;height:100vh;position:relative;overflow:hidden;background:radial-gradient(circle at 72% 42%,#1a1a1a 0,#0a0a0a 40%,#040404 100%);color:#e8e8e8;font-family:var(--mono,ui-monospace,monospace)}'+
      '#timespan-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'+
      '#timespan-top{position:absolute;left:28px;right:28px;top:20px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;pointer-events:none}'+
      '#timespan-top .tt{font-size:14px;letter-spacing:2px;color:#cfcfcf}'+
      '#timespan-top .ts{font-size:12px;color:#9a9a9a;margin-top:4px}'+
      '#timespan-top .tr{text-align:right;font-size:12px;color:#bdbdbd;line-height:1.6}'+
      '#timespan-top .tr b{color:#f0f0f0;font-size:15px;letter-spacing:1px}'+
      '#timespan-close{position:absolute;right:14px;bottom:14px;z-index:3;background:#151515;border:1px solid #666;color:#ccc;font:inherit;font-size:11px;padding:5px 9px;cursor:pointer}'+
      '#timespan-note{position:absolute;left:28px;right:28px;bottom:50px;font-size:11px;color:#8f8f8f;text-align:center;letter-spacing:.02em;pointer-events:none}'+
      '#timespan-caption{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}';
    document.head.appendChild(st);
    var m=document.createElement('div'); m.id='modal-timespan'; m.className='overlay'; m.hidden=true;
    m.innerHTML='<div id="timespan-shell"><canvas id="timespan-canvas"></canvas>'+
      '<div id="timespan-top"><div><div class="tt">ЭЛЬБРУС-1 · 时间跨度测试 <span style="color:#9d9d9d">// TIMESPAN</span></div><div class="ts">旧石器时代 → 太阳终局（约 50 亿年后） · 基准 03:00:00 极限跨度 ÷ 3× = 1 小时（3600 秒）</div></div><div class="tr"><b id="timespan-speed">3× 加速</b><br><span id="timespan-base">等价基准 00:00:00 / 03:00:00</span><br><span id="timespan-clock">00:00:00 / 01:00:00</span></div></div>'+
      '<div id="timespan-note">科普校正：太阳不会“爆炸”；约 50 亿年后它膨胀为红巨星，随后抛散外层成为白矮星。未来文明阶段为推测标签，不是预测。</div>'+
      '<div id="timespan-caption" aria-live="polite"></div><button type="button" id="timespan-close">× 关闭</button></div>';
    document.body.appendChild(m);
    document.getElementById('timespan-close').addEventListener('click', close);
    canvas=document.getElementById('timespan-canvas'); ctx=canvas.getContext('2d');
    resize();
    window.addEventListener('resize', function(){ resize(); draw(progress); });
  }
  function resize(){
    if(!canvas) return; var dpr=Math.min(2, window.devicePixelRatio||1); var w=window.innerWidth, h=window.innerHeight;
    canvas.width=Math.floor(w*dpr); canvas.height=Math.floor(h*dpr); canvas.style.width=w+'px'; canvas.style.height=h+'px';
    if(ctx) ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function eventAt(p){
    p=Math.max(0,Math.min(1,p)); var idx=0;
    for(var i=0;i<EVENTS.length;i++){ if(p>=EVENTS[i].p) idx=i; else break; }
    return idx;
  }
  function yearAt(p){
    p=Math.max(0,Math.min(1,p)); var i=eventAt(p), e=EVENTS[i];
    if(i>=EVENTS.length-1) return e.y;
    var n=EVENTS[i+1], span=n.p-e.p; if(span<=0) return e.y;
    var k=(p-e.p)/span;
    // 未来非等比例：避免线性插值误导；每段内按平滑推进到下一节点
    var y=e.y+(n.y-e.y)*k;
    return Math.round(y);
  }
  function fmtYear(y){
    if(y<0) return '公元前 '+Math.abs(y).toLocaleString('en-US')+' 年';
    if(y<=2026) return '公元 '+y.toLocaleString('en-US')+' 年';
    if(y>=1000000000) return '公元 +'+(y/1000000000).toFixed(2).replace(/\.00$/,'')+' 十亿年';
    if(y>=10000) return '公元 +'+Math.round(y/10000)+' 万年';
    return '公元 '+y.toLocaleString('en-US')+' 年';
  }
  function fmtBase(sec){ sec=Math.max(0,Math.floor(sec)); var h=Math.floor(sec/3600), m=Math.floor((sec%3600)/60), s=sec%60; return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'); }
  function drawStars(w,h,t){
    // 确定性星点，避免过程每帧闪烁
    ctx.save();
    for(var i=0;i<110;i++){
      var x=((i*7919)%10007)/10007*w, y=((i*3571+13)%9973)/9973*h;
      var a=0.10+0.22*(((i*97)%31)/31); var tw=0.85+0.15*Math.sin(t*0.7+i);
      ctx.fillStyle='rgba(230,230,230,'+(a*tw).toFixed(3)+')'; ctx.fillRect(x,y,(i%17===0?1.6:1),(i%17===0?1.6:1));
    }
    ctx.restore();
  }
  function drawSun(w,h,p){
    // 太阳/地球可视化：随着红巨星阶段膨胀，之后变成白矮星
    var cx=w*0.74, cy=h*0.42, earthOrbit=Math.min(w*0.175,h*0.35);
    var baseR=Math.max(18, Math.min(w,h)*0.035);
    var radius=baseR, color='rgba(235,235,235,0.92)', glow=0.22, red=0;
    if(p>=0.60 && p<0.72){ var k=(p-0.60)/0.12; radius=baseR*(1+k*1.05); color='rgba('+Math.round(235)+','+Math.round(220-k*60)+','+Math.round(210-k*120)+',0.95)'; glow=0.30+k*0.18; red=k; }
    else if(p>=0.72 && p<0.84){ var k2=(p-0.72)/0.12; radius=baseR*(2.05+k2*4.0); color='rgba(215,'+Math.round(160-k2*70)+','+Math.round(90-k2*50)+',0.88)'; glow=0.48; red=1; }
    else if(p>=0.84 && p<0.92){ var k3=(p-0.84)/0.08; radius=baseR*(6.05+k3*1.8); color='rgba(185,110,82,0.72)'; glow=0.34; red=1; }
    else if(p>=0.92 && p<0.985){ var k4=(p-0.92)/0.065; radius=baseR*Math.max(0.15, 1.05-k4*0.82); color='rgba(245,245,245,0.96)'; glow=0.55; red=0; }
    else if(p>=0.985){ radius=baseR*0.26; color='rgba(250,250,250,1)'; glow=0.7; red=0; }
    // orbit and earth
    ctx.save();
    if(p<0.92){
      ctx.strokeStyle='rgba(160,160,160,0.20)'; ctx.lineWidth=1; ctx.beginPath(); ctx.arc(cx,cy,earthOrbit,0,Math.PI*2); ctx.stroke();
      var ang=-Math.PI*0.74 + p*Math.PI*2.4;
      var ex=cx+Math.cos(ang)*earthOrbit, ey=cy+Math.sin(ang)*earthOrbit;
      var earthGrad=ctx.createRadialGradient(ex-2,ey-2,1,ex,ey,7); earthGrad.addColorStop(0,'#ffffff'); earthGrad.addColorStop(1,'#7c7c7c');
      ctx.fillStyle=earthGrad; ctx.beginPath(); ctx.arc(ex,ey,6.5,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='rgba(220,220,220,.8)'; ctx.font='10px ui-monospace,monospace'; ctx.fillText('地球',ex+11,ey+3);
    }
    // glow
    var g=ctx.createRadialGradient(cx,cy,radius*0.2,cx,cy,radius*(2.2+glow*2));
    g.addColorStop(0, red>0.5 ? 'rgba(255,140,90,'+(glow*0.65)+')' : 'rgba(255,255,255,'+(glow*0.55)+')');
    g.addColorStop(0.5, red>0.5 ? 'rgba(255,120,70,'+(glow*0.20)+')' : 'rgba(220,220,220,'+(glow*0.14)+')');
    g.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=g; ctx.beginPath(); ctx.arc(cx,cy,radius*(2.2+glow*2),0,Math.PI*2); ctx.fill();
    var sg=ctx.createRadialGradient(cx-radius*0.25,cy-radius*0.25,Math.max(1,radius*0.15),cx,cy,radius);
    sg.addColorStop(0,'#ffffff'); sg.addColorStop(red>0.5?0.55:0.75,color); sg.addColorStop(1, red>0.5?'rgba(120,55,35,0.85)':'rgba(150,150,150,0.85)');
    ctx.fillStyle=sg; ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2); ctx.fill();
    if(p>=0.92 && p<0.985){ // expanding shell
      var shellP=(p-0.92)/0.065; ctx.strokeStyle='rgba(200,200,200,'+(0.45*(1-shellP*0.5))+')'; ctx.lineWidth=2.2; ctx.beginPath(); ctx.arc(cx,cy,radius+earthOrbit*0.75*shellP,Math.PI*0.08,Math.PI*1.78); ctx.stroke();
    }
    ctx.fillStyle='rgba(210,210,210,.75)'; ctx.font='11px ui-monospace,monospace'; ctx.textAlign='center';
    ctx.fillText(p>=0.985?'白矮星核心':(p>=0.72&&p<0.92?'红巨星':(p>=0.92?'行星状星云':'太阳')),cx,cy+radius+22); ctx.textAlign='left';
    ctx.restore();
  }
  function drawTimeline(w,h,p){
    var x0=Math.max(42,w*0.055), x1=w-x0, y=h-108;
    ctx.save();
    ctx.strokeStyle='rgba(120,120,120,.35)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(x0,y); ctx.lineTo(x1,y); ctx.stroke();
    var xp=x0+(x1-x0)*p;
    var grad=ctx.createLinearGradient(x0,0,xp,0); grad.addColorStop(0,'rgba(120,120,120,.35)'); grad.addColorStop(0.7,'rgba(210,210,210,.8)'); grad.addColorStop(1,'rgba(255,255,255,1)');
    ctx.strokeStyle=grad; ctx.lineWidth=3; ctx.beginPath(); ctx.moveTo(x0,y); ctx.lineTo(xp,y); ctx.stroke();
    // event ticks + selected labels
    EVENTS.forEach(function(e,i){
      var ex=x0+(x1-x0)*e.p; var near=Math.abs(e.p-p)<=0.022; if(p>=e.p) ctx.fillStyle=near?'#ffffff':'#9a9a9a'; else ctx.fillStyle='#4c4c4c';
      ctx.beginPath(); ctx.arc(ex,y,near?4:2.2,0,Math.PI*2); ctx.fill();
      if((i===0||i===2||i===4||i===6||i===8||i===10||i===13)&&w>900){
        ctx.font='10px ui-monospace,monospace'; ctx.textAlign='center'; ctx.fillStyle='rgba(170,170,170,.68)';
        var short=e.tag.replace(' · SPECULATIVE',''); ctx.fillText(short,ex,y+20);
      }
    });
    ctx.textAlign='left';
    ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(xp,y,5.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(xp,y-7); ctx.lineTo(xp,y-34); ctx.stroke();
    ctx.restore();
  }
  function draw(p,t){
    ensureUi(); if(!canvas||!ctx) return; var w=window.innerWidth,h=window.innerHeight;
    ctx.clearRect(0,0,w,h);
    drawStars(w,h,t||0);
    var idx=eventAt(p), e=EVENTS[idx], y=yearAt(p);
    // stage glow band behind center text
    var lg=ctx.createLinearGradient(0,h*0.32,0,h*0.82); lg.addColorStop(0,'rgba(0,0,0,0)'); lg.addColorStop(0.45,'rgba(0,0,0,0.30)'); lg.addColorStop(1,'rgba(0,0,0,0.55)');
    ctx.fillStyle=lg; ctx.fillRect(0,0,w,h);
    // Big title text left-middle
    var left=Math.max(44,w*0.06);
    ctx.textAlign='left';
    ctx.fillStyle='rgba(190,190,190,.72)'; ctx.font='12px ui-monospace,monospace'; ctx.fillText(e.tag+'  //  '+String(idx+1).padStart(2,'0')+' / '+String(EVENTS.length).padStart(2,'0'),left,h*0.35);
    var lf=Math.round(Math.min(68,w*0.053)); if(e.label.length>10) lf=Math.round(lf*0.64);
    ctx.fillStyle='#f2f2f2'; ctx.font='700 '+lf+'px ui-monospace,monospace';
    ctx.fillText(e.label,left,h*0.43);
    ctx.fillStyle='rgba(230,230,230,.92)'; ctx.font=''+Math.round(Math.min(34,w*0.027))+'px ui-monospace,monospace';
    ctx.fillText(fmtYear(y),left,h*0.545);
    ctx.fillStyle='rgba(176,176,176,.88)'; ctx.font=''+Math.round(Math.min(16,w*0.0135))+'px ui-monospace,monospace';
    ctx.fillText(e.sub,left,h*0.60);
    ctx.fillStyle='rgba(125,125,125,.75)'; ctx.font='11px ui-monospace,monospace';
    ctx.fillText('时间轴为叙事非线性映射 · 未来事件为科学外推/推测标签',left,h*0.645);
    drawSun(w,h,p);
    drawTimeline(w,h,p);
    var baseSec=p*BASE_SPAN_SECONDS;
    var be=document.getElementById('timespan-base'); if(be) be.textContent='等价基准 '+fmtBase(baseSec)+' / '+fmtBase(BASE_SPAN_SECONDS)+'（×'+SPEEDUP+' 加速）';
    var cl=document.getElementById('timespan-clock'); if(cl) cl.textContent=fmtBase(p*duration)+' / '+fmtBase(duration);
    var cap=document.getElementById('timespan-caption'); if(cap) cap.textContent=e.label+' · '+fmtYear(y)+' · '+e.sub;
    if(idx!==lastStage){ lastStage=idx; }
  }
  function stop(){ running=false; if(raf){ try{cancelAnimationFrame(raf);}catch(_){} raf=0; } }
  function close(){ stop(); var m=document.getElementById('modal-timespan'); if(m) m.hidden=true; }
  function open(opts){ ensureUi(); opts=opts||{}; duration=Math.max(1,Math.min(14400,Number(opts.duration)||DEFAULT_DURATION)); progress=0; var m=document.getElementById('modal-timespan'); if(m) m.hidden=false; resize(); draw(progress,0); return {duration:duration, baseSpanSeconds:BASE_SPAN_SECONDS, speedup:SPEEDUP}; }
  function setProgress(p){ progress=Math.max(0,Math.min(1,Number(p)||0)); var m=document.getElementById('modal-timespan'); if(!m||m.hidden) open({duration:duration}); draw(progress,0); try{ window.__TIMESPAN_STATE=snapshot(); }catch(_){} return snapshot(); }
  function snapshot(){ var idx=eventAt(progress); return {ok:true, progress:progress, duration:duration, baseSpanSeconds:BASE_SPAN_SECONDS, speedup:SPEEDUP, eventIndex:idx, event:EVENTS[idx], year:yearAt(progress), yearText:fmtYear(yearAt(progress)), baseTimecode:fmtBase(progress*BASE_SPAN_SECONDS)}; }
  function start(opts){ open(opts||{}); stop(); running=true; startAt=performance.now(); progress=0; lastStage=-1; window.__TIMESPAN_STATE={ok:true,running:true,progress:0,duration:duration,baseSpanSeconds:BASE_SPAN_SECONDS,speedup:SPEEDUP,done:false};
    function frame(now){
      if(!running) return;
      var elapsed=Math.max(0,(now-startAt)/1000); progress=Math.min(1,elapsed/duration);
      draw(progress,elapsed);
      var s=snapshot(); s.running=progress<1; s.done=progress>=1; s.elapsed=elapsed; window.__TIMESPAN_STATE=s;
      if(progress<1){ raf=requestAnimationFrame(frame); } else { running=false; raf=0; }
    }
    raf=requestAnimationFrame(frame);
    return {duration:duration, baseSpanSeconds:BASE_SPAN_SECONDS, speedup:SPEEDUP};
  }
  function addButton(){
    try {
      if(document.getElementById('timespan-open')) return;
      var row=document.querySelector('#modal-foundation .test-row'); if(!row) return;
      var b=document.createElement('button'); b.type='button'; b.id='timespan-open'; b.textContent='时间跨度 3× 长测（1 小时）';
      b.title='以 03:00:00 为极限基准跨度，3× 加速 = 1 小时（3600 秒）：旧石器时代 → 太阳终局（约 50 亿年后）';
      b.addEventListener('click', function(){ start(); }); row.appendChild(b);
    } catch(_){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', addButton); else addButton();
  window.TIMESPAN={open:open,start:start,close:close,setProgress:setProgress,snapshot:snapshot,_events:EVENTS,_defaultDuration:DEFAULT_DURATION,_baseSpan:BASE_SPAN_SECONDS,_speedup:SPEEDUP,_yearAt:yearAt,_fmtYear:fmtYear};
})();
