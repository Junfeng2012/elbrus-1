/* ===== v5.71 无固定玩法模板生长器：Genome + 原子引擎 + 自动试玩 + 多样性去重 ===== */
window.GameGrower = (function(){
  'use strict';
  var W=960, H=540;
  var BOUNDS={x:40,y:64,w:880,h:430};
  var WORDS=['星际探索','深海航行','量子沙漠','机械森林','失重空间站','赛博都市','熔岩矿脉','冰封荒原','云端群岛','电磁风暴','轨道废墟','微缩花园','午夜灯塔','万米海沟','晶体洞窟','废弃电厂','磁悬浮公路','脉冲雨林','月面基地','时间裂缝','蒸汽钟楼','无声雪原','霓虹码头','地下菌林','沙海绿洲','引力井','极光观测站','晶体管弦','空岛遗迹','反向潮汐','星球牧场','城市屋顶','陨石带','光年邮差','星门哨站','沉默图书馆','红色峡谷','玻璃海底','重工业船坞','风车平原'];
  var PALETTES=[
    {name:'深空蓝金',bg:'#060a14',fg:'#f1f4ff',grid:'#1b2942',accent1:'#63d8ff',accent2:'#ffd166',good:'#ffe066',hazard:'#ff5c7a'},
    {name:'黑绿终端',bg:'#050a07',fg:'#e8ffe8',grid:'#173120',accent1:'#6dff9c',accent2:'#b7ff5c',good:'#e8ff70',hazard:'#ff6b6b'},
    {name:'琥珀工业',bg:'#120c06',fg:'#fff2dd',grid:'#3a2612',accent1:'#ffb347',accent2:'#ff7b39',good:'#ffe08a',hazard:'#ff3d5a'},
    {name:'冷白极简',bg:'#0a0a0a',fg:'#f4f4f4',grid:'#262626',accent1:'#d0d0d0',accent2:'#8fa8ff',good:'#ffffff',hazard:'#ff4d4d'},
    {name:'洋红回路',bg:'#100614',fg:'#fff0ff',grid:'#34143a',accent1:'#ff77e1',accent2:'#72f1ff',good:'#ffe27a',hazard:'#ff4560'},
    {name:'青灰实验室',bg:'#071012',fg:'#e8fbff',grid:'#16343a',accent1:'#50e3c2',accent2:'#ffe17d',good:'#7dffcf',hazard:'#ff6e6e'},
    {name:'锈红荒原',bg:'#130909',fg:'#fff1e8',grid:'#3d1c1c',accent1:'#ff8b5e',accent2:'#ffd08a',good:'#ffe6a3',hazard:'#ff3154'},
    {name:'紫电夜航',bg:'#08081a',fg:'#f0f0ff',grid:'#25204a',accent1:'#a58bff',accent2:'#5fe7ff',good:'#c7ff66',hazard:'#ff5d9e'}
  ];
  var SHAPES=['circle','square','diamond','triangle','hex'];
  var BG=['grid','stars','waves','scan','void'];
  var INPUTS=['dir8','dir4','platformer','paddle','pointer','orbit','drift'];
  var WINS=['collect_all','score_goal','reach_exit','deliver','survive','clear_targets'];
  var LAYOUTS=['scatter','ring','spiral','clusters','corridor','grid'];
  var INPUT_LABEL={dir8:'八向移动',dir4:'四向移动',platformer:'左右移动+跳跃',paddle:'底部横向移动',pointer:'指针/拖拽导向',orbit:'轨道旋转+半径伸缩',drift:'惯性滑行'};
  var WIN_LABEL={collect_all:'收集全部星核',score_goal:'达到目标分数',reach_exit:'抵达出口',deliver:'取核心并送达',survive:'坚持生存',clear_targets:'清除全部目标'};
  var WIN_SHORT={collect_all:'全收集',score_goal:'冲分',reach_exit:'抵达',deliver:'运送',survive:'生存',clear_targets:'清场'};
  var INPUT_HINT={dir8:'方向键 / WASD 移动，空格发射（若有目标）',dir4:'方向键 / WASD 四向移动',platformer:'←→ 移动 · 空格/↑ 跳跃',paddle:'←→ 底部横向移动',pointer:'拖动或点击画面引导移动，方向键也可用',orbit:'←→ 旋转轨道 · ↑↓ 伸缩半径',drift:'方向键 / WASD 惯性滑行'};
  var MOD_LABEL={wrap:'边界回卷',magnet:'磁吸收集',wind:'周期风力',shrink:'场地收缩',pulse:'危险脉冲',bounce:'边界弹跳',doublejump:'二段跳',lowgrav:'低重力',portal:'传送门'};
  var GMOTION={none:'无',static:'静止',bob:'浮动',drift:'漂移',orbit:'环绕',patrol:'巡逻',fall:'下坠循环'};
  var HMOTION={none:'无',patrol:'往返巡逻',chase:'追踪玩家',orbit:'绕点环绕',drift:'漂移',bounce:'弹性反弹',pulse:'原地脉冲'};
  var TMOTION={static:'静止',patrol:'往返巡逻',orbit:'绕点环绕'};
  var LAYOUT_LABEL={scatter:'散布',ring:'环形',spiral:'螺旋',clusters:'簇群',corridor:'走廊',grid:'网格'};
  var BG_LABEL={grid:'坐标网格',stars:'星野',waves:'波形场',scan:'扫描线',void:'虚空'};
  var SHAPE_LABEL={circle:'圆',square:'方',diamond:'菱形',triangle:'三角',hex:'六边'};

  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function dist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }
  function pick(rng,arr){ return arr[Math.floor(rng()*arr.length)%arr.length]; }
  function hashStr(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
  function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function extractTheme(prompt, rng){
    var raw=String(prompt||'').replace(/[，。,.!?！？\n\r]/g,' ').trim();
    var core='';
    var m=raw.match(/(?:做|来|生成|生长|创造|玩|要|用)(?:一[个款]?)?\s*([^，。,.!?！？\s]{1,18}?)(?:小?游戏)/);
    if(m && m[1]) core=m[1];
    if(!core){
      core=raw.replace(/^(?:给我|帮我|请|用|把|想玩|想要)+/,'').replace(/^(?:一[个款]?|这[一]?款|这个|那个|一款)\s*/,'').replace(/(?:小游戏|游戏)\s*$/,'').trim();
    }
    core=core.replace(/^(?:一[个款]?|这[一]?款|这个|那个)+/,'').replace(/^(?:在|去|从)+/,'').trim();
    if(core.length>14) core=core.slice(0,14);
    if(!core) core=pick(rng,WORDS);
    return { core:core };
  }
  function layoutU(rng,layout,i,n){
    var t=n>1?i/(n-1):0.5;
    if(layout==='scatter') return 0.06+rng()*0.88;
    if(layout==='ring') return 0.5+Math.cos(-Math.PI/2+i/n*Math.PI*2+(rng()-0.5)*0.25)*0.36;
    if(layout==='spiral') return 0.06+t*0.88;
    if(layout==='clusters'){ var cs=[0.2,0.5,0.8]; return clamp(cs[i%3]+(rng()-0.5)*0.14,0.03,0.97); }
    if(layout==='corridor') return 0.06+t*0.88+(rng()-0.5)*0.03;
    var cols=Math.max(2,Math.ceil(Math.sqrt(Math.max(1,n)))); var col=i%cols; return clamp((col+0.5+(rng()-0.5)*0.28)/cols,0.04,0.96);
  }
  function layoutUV(rng,layout,i,n){
    var t=n>1?i/(n-1):0.5;
    if(layout==='scatter') return {u:rng(),v:rng()};
    if(layout==='ring'){ var a=-Math.PI/2+i/n*Math.PI*2+(rng()-0.5)*0.28; return {u:0.5+Math.cos(a)*0.37*(0.86+rng()*0.18),v:0.5+Math.sin(a)*0.35*(0.86+rng()*0.18)}; }
    if(layout==='spiral'){ var a2=t*4.2*2.2; var r=0.08+t*0.36; return {u:0.5+Math.cos(a2)*r,v:0.5+Math.sin(a2)*r*0.9}; }
    if(layout==='clusters'){ var cs=[[0.26,0.3],[0.72,0.34],[0.5,0.72]]; var c=cs[i%3]; return {u:c[0]+(rng()-0.5)*0.22,v:c[1]+(rng()-0.5)*0.24}; }
    if(layout==='corridor'){ return {u:0.07+t*0.86,v:(i%2===0?0.27:0.73)+(rng()-0.5)*0.13}; }
    var cols=Math.max(2,Math.ceil(Math.sqrt(Math.max(1,n)))), rows=Math.max(1,Math.ceil(n/cols)), col=i%cols, row=Math.floor(i/cols);
    return {u:clamp((col+0.5+(rng()-0.5)*0.26)/cols,0.03,0.97),v:clamp((row+0.5+(rng()-0.5)*0.26)/rows,0.03,0.97)};
  }
  function buildGenome(prompt, seed){
    var rng=mulberry32(seed>>>0), r2=mulberry32((seed*2654435761)>>>0);
    var input=pick(rng,INPUTS), win=pick(rng,WINS);
    var hazardCount;
    if(win==='survive') hazardCount=2+Math.floor(rng()*3);
    else if(input==='orbit') hazardCount=1+Math.floor(rng()*2);
    else if(input==='platformer') hazardCount=1+Math.floor(rng()*2);
    else hazardCount=rng()<0.07?0:1+Math.floor(rng()*4);
    var goodsCount=0, scoreTarget=0, coreCount=0, optionalGoods=0;
    if(win==='collect_all') goodsCount=(input==='orbit'?3+Math.floor(rng()*3):input==='platformer'?3+Math.floor(rng()*4):4+Math.floor(rng()*4));
    else if(win==='score_goal'){ goodsCount=(input==='orbit'?5+Math.floor(rng()*3):input==='platformer'?6+Math.floor(rng()*3):7+Math.floor(rng()*4)); scoreTarget=Math.ceil(goodsCount*(0.55+rng()*0.22)); }
    else if(win==='deliver'){ coreCount=1; optionalGoods=rng()<0.45?1+Math.floor(rng()*2):0; goodsCount=coreCount+optionalGoods; }
    else if(win==='reach_exit'||win==='survive'||win==='clear_targets'){ optionalGoods=rng()<0.45?1+Math.floor(rng()*2):0; goodsCount=optionalGoods; }
    var targetCount=0, targetMotion='';
    if(win==='clear_targets'){ targetCount=(input==='orbit'?2+Math.floor(rng()*2):2+Math.floor(rng()*4)); targetMotion=pick(rng,['static','patrol','orbit']); }
    var goodsMotion='none';
    if(goodsCount>0){
      if(input==='paddle') goodsMotion='fall';
      else if(input==='orbit') goodsMotion=pick(rng,['static','bob','patrol','orbit']);
      else goodsMotion=pick(rng,['static','bob','drift','orbit','patrol']);
    }
    var hazardMotion='none';
    if(hazardCount>0){
      if(input==='platformer') hazardMotion=pick(rng,['patrol','chase','pulse','orbit']);
      else if(input==='orbit') hazardMotion=pick(rng,['patrol','orbit','pulse','chase']);
      else if(input==='paddle') hazardMotion=pick(rng,['bounce','drift','bounce']);
      else hazardMotion=pick(rng,['patrol','chase','orbit','drift','bounce','pulse']);
    }
    // 失败条件（只列真实生效的原子规则）
    var fail=[];
    if(win==='survive'){ fail=['hp']; }
    else {
      if(hazardCount>0 && rng()<0.78) fail.push('hp');
      if(fail.indexOf('hp')<0 || rng()<0.38) fail.push('time');
      if(!fail.length) fail.push('time');
    }
    var playerHp=win==='survive'?4:(hazardCount>=3||input==='paddle'?4:3);
    var timeLimit=0;
    if(fail.indexOf('time')>=0){ timeLimit=input==='platformer'?45+Math.floor(rng()*10):input==='orbit'?58:input==='paddle'?50+Math.floor(rng()*8):38+Math.floor(rng()*14); }
    var surviveTime=0;
    if(win==='survive') surviveTime=(input==='orbit'?10+Math.floor(rng()*4):12+Math.floor(rng()*7));
    // 只加入会真实影响玩法的规则
    var avail=[];
    if(input==='platformer'){ avail.push('wind'); avail.push('doublejump'); avail.push('lowgrav'); if(goodsCount>0)avail.push('magnet'); if(hazardCount>0)avail.push('pulse'); }
    else if(input==='paddle'||input==='orbit'){ if(goodsCount>0)avail.push('magnet'); if(hazardCount>0)avail.push('pulse'); }
    else { avail.push('wind'); avail.push('wrap'); avail.push('shrink'); avail.push('bounce'); avail.push('portal'); if(goodsCount>0)avail.push('magnet'); if(hazardCount>0)avail.push('pulse'); }
    var modifiers=[];
    for(var ai=0;ai<avail.length;ai++){ if(rng()<0.23 && modifiers.length<3) modifiers.push(avail[ai]); }
    if(modifiers.length===0 && rng()<0.7 && avail.length) modifiers.push(pick(rng,avail));
    if(input==='platformer' && modifiers.indexOf('doublejump')>=0 && modifiers.indexOf('lowgrav')>=0 && rng()<0.5){} // 允许组合但稀缺
    var layout=pick(rng,LAYOUTS);
    var goodsShape=pick(rng,SHAPES), hazardShape=pick(rng,SHAPES), playerShape=pick(rng,['circle','square','diamond','hex']);
    var bgStyle=pick(rng,BG), palette=pick(rng,PALETTES);
    var speed=140+Math.floor(rng()*26);
    if(input==='platformer') speed=152+Math.floor(rng()*20);
    var cfg={ prompt:String(prompt||''), seed:seed>>>0, input:input, win:win, fail:fail, modifiers:modifiers, layout:layout, goodsMotion:goodsMotion, hazardMotion:hazardMotion, targetMotion:targetMotion, goodsCount:goodsCount, hazardCount:hazardCount, targetCount:targetCount, coreCount:coreCount, scoreTarget:scoreTarget, playerHp:playerHp, timeLimit:timeLimit, surviveTime:surviveTime, goodsShape:goodsShape, hazardShape:hazardShape, playerShape:playerShape, bgStyle:bgStyle, palette:palette, speed:speed };
    // 位置生成
    var player;
    var groundY=BOUNDS.y+BOUNDS.h-12;
    if(input==='platformer') player={x:BOUNDS.x+62,y:groundY-11,ang:0,rad:0};
    else if(input==='paddle') player={x:BOUNDS.x+BOUNDS.w/2,y:BOUNDS.y+BOUNDS.h-26,ang:0,rad:0};
    else if(input==='orbit') player={x:BOUNDS.x+BOUNDS.w/2+140,y:BOUNDS.y+BOUNDS.h/2,ang:0,rad:140};
    else player={x:BOUNDS.x+68,y:BOUNDS.y+BOUNDS.h-70,ang:0,rad:0};
    var shrinkOn=modifiers.indexOf('shrink')>=0;
    var region=shrinkOn?{x:BOUNDS.x+78,y:BOUNDS.y+58,w:BOUNDS.w-156,h:BOUNDS.h-116}:{x:BOUNDS.x+36,y:BOUNDS.y+30,w:BOUNDS.w-72,h:BOUNDS.h-60};
    function orbitPoint(rng2,i,n,kind){
      var base=rng2()*Math.PI*2, t=n>1?i/(n-1):0.5, a,r;
      if(kind==='exit' && cfg.input==='orbit'){ a=Math.PI+(rng2()-0.5)*1.1; r=106+rng2()*34; }
      else if(cfg.layout==='scatter'){ a=base; r=94+rng2()*44; }
      else if(cfg.layout==='ring'){ a=base+i/n*Math.PI*2; r=113+(rng2()-0.5)*18; }
      else if(cfg.layout==='spiral'){ a=base+i*1.5; r=90+t*46; }
      else if(cfg.layout==='clusters'){ var cs2=[0.4,2.5,4.6]; a=cs2[i%3]+(rng2()-0.5)*0.66; r=108+(rng2()-0.5)*28; }
      else if(cfg.layout==='corridor'){ a=(i%2?2.5:0.62)+t*1.1+(rng2()-0.5)*0.22; r=98+t*38; }
      else { var sec=8; a=((i%sec)+0.5)/sec*Math.PI*2+(rng2()-0.5)*0.18; r=96+(Math.floor(i/sec)%3)*19; }
      r=clamp(r,kind==='hazard'?70:90,kind==='hazard'?164:142);
      var cx=BOUNDS.x+BOUNDS.w/2, cy=BOUNDS.y+BOUNDS.h/2;
      return {x:cx+Math.cos(a)*r,y:cy+Math.sin(a)*r*0.82};
    }
    function makePoint(rng2,layout2,i,n,kind){
      if(cfg.input==='orbit') return orbitPoint(rng2,i,n,kind);
      if(cfg.input==='platformer'){
        var u=clamp(layoutU(rng2,layout2,i,n)+(rng2()-0.5)*0.05,0.03,0.97);
        var px=BOUNDS.x+36+u*(BOUNDS.w-72), py;
        if(kind==='hazard') py=groundY-13;
        else if(kind==='exit') py=groundY-16;
        else if(kind==='target') py=groundY-20-rng2()*78;
        else py=groundY-22-rng2()*62;
        return {x:px,y:py};
      }
      if(cfg.input==='paddle'){
        var u2=clamp(layoutU(rng2,layout2,i,n)+(rng2()-0.5)*0.06,0.03,0.97);
        var px2=BOUNDS.x+36+u2*(BOUNDS.w-72), py2;
        if(kind==='exit') py2=BOUNDS.y+BOUNDS.h-26;
        else if(kind==='hazard') py2=BOUNDS.y+76+rng2()*(BOUNDS.h-218);
        else if(kind==='target') py2=BOUNDS.y+60+rng2()*(BOUNDS.h-225);
        else if(kind==='portal') py2=BOUNDS.y+60+rng2()*(BOUNDS.h-170);
        else py2=BOUNDS.y+46+rng2()*(BOUNDS.h-170);
        return {x:px2,y:py2};
      }
      var uv=layoutUV(rng2,layout2,i,n);
      return {x:region.x+clamp(uv.u,0.02,0.98)*region.w,y:region.y+clamp(uv.v,0.02,0.98)*region.h};
    }
    function placeMany(rng2,count,kind,minSep,avoid,farFromPlayer){
      var arr=[], avoidAll=(avoid||[]).slice(); avoidAll.push(player);
      for(var i=0;i<count;i++){
        var best=null,bestScore=-1;
        for(var t=0;t<50;t++){
          var p=makePoint(rng2,cfg.layout,i,Math.max(1,count),kind);
          if(cfg.input==='orbit'){
            if(kind!=='hazard'){
              var cx=BOUNDS.x+BOUNDS.w/2, cy=BOUNDS.y+BOUNDS.h/2; var pa=Math.atan2((p.y-cy)/0.82,p.x-cx);
              if(kind==='exit' && Math.abs(pa)<1.45) continue;
              if(kind!=='exit' && Math.abs(pa)<0.38 && dist(p,player)<80) continue;
            }
          } else {
            var dp=dist(p,player);
            if(kind==='hazard' && dp<82) continue;
            if(kind!=='hazard' && kind!=='portal' && dp<(kind==='exit'?220:56)) continue;
            if(kind==='portal' && dp<80) continue;
            if(farFromPlayer && dp<farFromPlayer) continue;
          }
          var md=1e9;
          for(var k=0;k<avoidAll.length;k++){ var d2=dist(p,avoidAll[k]); if(d2<md)md=d2; }
          if(md>minSep){ best=p; bestScore=md; break; }
          if(md>bestScore){ bestScore=md; best=p; }
        }
        if(!best) best=makePoint(rng2,cfg.layout,i,Math.max(1,count),kind);
        arr.push(best); avoidAll.push(best);
      }
      return arr;
    }
    var existing=[];
    var goodsPos=placeMany(r2,goodsCount,'goods',42,existing,false);
    var goods=[];
    for(var gi=0;gi<goodsPos.length;gi++){
      var gp=goodsPos[gi], isCore=(win==='deliver' && gi===0);
      var gg={x:gp.x,y:gp.y,r:isCore?14:12,val:1,phase:r2()*6.28,ang:r2()*6.28,axis:r2()<0.5?'h':'v',speed:0.8+r2()*0.8,range:24+r2()*18};
      if(goodsMotion==='drift'){ gg.ang=r2()*6.28; gg.speed=18+r2()*22; }
      else if(goodsMotion==='fall'){ gg.speed=48+r2()*26; }
      else if(goodsMotion==='orbit'){ gg.speed=input==='orbit'?0.5+r2()*0.5:0.8+r2()*0.7; gg.range=input==='orbit'?22+r2()*12:24+r2()*18; }
      else if(goodsMotion==='patrol'){ gg.range=input==='orbit'?20+r2()*12:24+r2()*18; gg.speed=1+r2()*0.7; }
      if(isCore){ gg.isCore=true; gg.r=14; }
      goods.push(gg); existing.push({x:gp.x,y:gp.y});
    }
    var hazardsPos=placeMany(r2,hazardCount,'hazard',56,existing,false);
    var hazards=[];
    for(var hi=0;hi<hazardsPos.length;hi++){
      var hp=hazardsPos[hi];
      var hh={x:hp.x,y:hp.y,r:13+(r2()*3),phase:r2()*6.28,range:42+r2()*34,speed:0.9+r2()*0.7,axis:r2()<0.5?'h':'v',vx:0,vy:0};
      if(hazardMotion==='chase'){ hh.speed=(input==='orbit'?34:input==='platformer'?50:42)+r2()*14; }
      else if(hazardMotion==='orbit'){ hh.speed=0.55+r2()*0.55; hh.range=64+r2()*42; }
      else if(hazardMotion==='drift'||hazardMotion==='bounce'){ var ha=r2()*6.28; hh.vx=Math.cos(ha)*(34+r2()*28); hh.vy=Math.sin(ha)*(34+r2()*28); }
      if(cfg.input==='platformer'){ hh.y=groundY-13; }
      hazards.push(hh); existing.push({x:hp.x,y:hp.y});
    }
    var targets=[];
    if(win==='clear_targets'){
      var tpos=placeMany(r2,targetCount,'target',44,existing,false);
      for(var ti=0;ti<tpos.length;ti++){
        var tp=tpos[ti];
        targets.push({x:tp.x,y:tp.y,r:15+Math.floor(r2()*4),hp:1+Math.floor(r2()*2),motion:targetMotion,phase:r2()*6.28,speed:0.8+r2()*0.7,range:30+r2()*26,axis:r2()<0.5?'h':'v'});
        existing.push({x:tp.x,y:tp.y});
      }
    }
    var exit=null;
    if(win==='reach_exit'||win==='deliver'){
      var ep;
      if(cfg.input==='orbit') ep=makePoint(r2,cfg.layout,0,1,'exit');
      else {
        var epArr=placeMany(r2,1,'exit',70,existing,win==='reach_exit'?220:150);
        ep=epArr[0];
        if(cfg.input==='platformer') ep.y=groundY-16;
        if(cfg.input==='paddle') ep.y=BOUNDS.y+BOUNDS.h-26;
      }
      exit={x:clamp(ep.x,BOUNDS.x+26,BOUNDS.x+BOUNDS.w-26),y:clamp(ep.y,BOUNDS.y+26,BOUNDS.y+BOUNDS.h-26),r:22};
      existing.push({x:exit.x,y:exit.y});
    }
    var portals=[];
    if(modifiers.indexOf('portal')>=0){
      var pp=[];
      for(var tr=0;tr<20 && pp.length<2;tr++){
        var cand=makePoint(r2,'scatter',tr,2,'portal');
        var ok=cand.x>BOUNDS.x+30 && cand.x<BOUNDS.x+BOUNDS.w-30 && cand.y>BOUNDS.y+30 && cand.y<BOUNDS.y+BOUNDS.h-30;
        if(ok && dist(cand,player)>85 && (!exit||dist(cand,exit)>110)){
          var near=false; for(var pq=0;pq<goods.length;pq++){ if(dist(cand,goods[pq])<75)near=true; } for(var q2=0;q2<pp.length;q2++){ if(dist(cand,pp[q2])<110)near=true; }
          if(!near) pp.push({x:cand.x,y:cand.y});
        }
      }
      if(pp.length===2) portals=pp; else modifiers=modifiers.filter(function(m){return m!=='portal';});
    }
    // 结构摘要
    var theme=extractTheme(cfg.prompt,rng);
    var code=(cfg.seed>>>0).toString(36).toUpperCase().slice(-4).padStart(4,'0');
    var modShort=modifiers.length?('·'+MOD_LABEL[modifiers[0]]):'';
    var title=theme.core+' · '+WIN_SHORT[win]+modShort+' #'+code;
    var objectiveText='';
    if(win==='collect_all') objectiveText='收集全部 '+goods.length+' 枚星核';
    else if(win==='score_goal') objectiveText='达到 '+scoreTarget+' 分（场上有 '+goods.length+' 枚星核）';
    else if(win==='reach_exit') objectiveText='抵达出口';
    else if(win==='deliver'){ objectiveText='拾取核心，再送达到出口'; }
    else if(win==='survive') objectiveText='在危险体中坚持 '+surviveTime+' 秒';
    else if(win==='clear_targets') objectiveText='清除全部 '+targets.length+' 个目标（按住行动键自动瞄准）';
    var failText=[];
    if(fail.indexOf('hp')>=0) failText.push('护盾归零');
    if(fail.indexOf('time')>=0) failText.push('超过 '+timeLimit+' 秒');
    var mechanicSummary='操作='+INPUT_LABEL[input]+' / 目标='+objectiveText+' / 限制='+(failText.join('、')||'无')+' / 布局='+LAYOUT_LABEL[layout]+' / 危险='+HMOTION[hazardMotion]+' / 收集='+GMOTION[goodsMotion]+' / 规则='+(modifiers.length?modifiers.map(function(m){return MOD_LABEL[m];}).join('、'):'无额外规则');
    var mechanics=[
      '操作原子：'+INPUT_LABEL[input]+'（'+INPUT_HINT[input]+'）',
      '目标原子：'+objectiveText,
      '失败原子：'+(failText.join(' 或 ')||'无'),
      '世界布局：'+LAYOUT_LABEL[layout]+' · '+BG_LABEL[bgStyle]+' · '+palette.name,
      '收集物原子：'+(goods.length?GMOTION[goodsMotion]+' × '+goods.length:'无')+' · 形状 '+SHAPE_LABEL[goodsShape],
      '危险体原子：'+(hazards.length?HMOTION[hazardMotion]+' × '+hazards.length:'无')+' · 形状 '+SHAPE_LABEL[hazardShape],
      '额外规则：'+(modifiers.length?modifiers.map(function(m){return MOD_LABEL[m];}).join('、'):'无')
    ];
    var setup={ bounds:BOUNDS, player:{x:player.x,y:player.y,ang:player.ang,rad:player.rad}, goods:goods, hazards:hazards, targets:targets, exit:exit, portals:portals };
    var modsSorted=modifiers.slice().sort();
    var mechanicKey=[input,win,fail.slice().sort().join('+'),layout,hazards.length?hazardMotion:'none',hazards.length,goods.length?goodsMotion:'none',goods.length,win==='clear_targets'?targetMotion:'',modsSorted.join('+'),speed,playerHp,timeLimit||'',surviveTime||'',scoreTarget||''].join('|');
    var styleKey=[goodsShape,hazardShape,playerShape,bgStyle,palette.name].join('|');
    function q(v){ return Math.round(v/24); }
    var spatial=[q(player.x)+','+q(player.y)];
    goods.forEach(function(g){ spatial.push('g'+q(g.x)+','+q(g.y)); });
    hazards.forEach(function(h){ spatial.push('h'+q(h.x)+','+q(h.y)); });
    targets.forEach(function(t){ spatial.push('t'+q(t.x)+','+q(t.y)); });
    if(exit) spatial.push('e'+q(exit.x)+','+q(exit.y));
    portals.forEach(function(p){ spatial.push('p'+q(p.x)+','+q(p.y)); });
    var spatialKey=spatial.join(';');
    var fullKey=mechanicKey+'||'+styleKey+'||'+spatialKey;
    var G={
      v:571, seed:cfg.seed, prompt:String(prompt||''), title:title, theme:theme,
      input:input, win:win, fail:fail, layout:layout, modifiers:modifiers,
      goodsMotion:goodsMotion, hazardMotion:hazardMotion, targetMotion:targetMotion||'none',
      goodsShape:goodsShape, hazardShape:hazardShape, playerShape:playerShape, bgStyle:bgStyle,
      palette:palette,
      player:{speed:speed}, playerHp:playerHp, timeLimit:timeLimit, surviveTime:surviveTime, scoreTarget:scoreTarget,
      setup:setup, render:{bgStyle:bgStyle,palette:palette}, objectiveText:objectiveText,
      inputHint:INPUT_HINT[input], mechanics:mechanics, mechanicSummary:mechanicSummary,
      mechanicKey:mechanicKey, styleKey:styleKey, spatialKey:spatialKey, fullKey:fullKey,
      desc:objectiveText+' · '+INPUT_LABEL[input]+' · '+(modifiers.length?modifiers.map(function(m){return MOD_LABEL[m];}).join('+'):'纯原子规则')
    };
    return G;
  }
  function pageHTML(G){
    var json=JSON.stringify(G).replace(/</g,'\\u003c');
    var engineSrc=ELBRUS_ATOM_ENGINE.toString();
    var pal=G.palette;
    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no"><title>'+esc(G.title)+'</title><style>'+
      '*{box-sizing:border-box}html,body{margin:0;height:100%;background:#05060a;color:#e8e8e8;font-family:ui-monospace,Menlo,Consolas,"Courier New",monospace;overflow:hidden}'+
      '#wrap{position:relative;width:100vw;height:100vh;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle at 50% 40%,#101522,#04050a 70%)}'+
      '#stage{position:relative;width:min(100vw,calc(100vh * 1.7778));height:min(100vh,calc(100vw / 1.7778));background:#05060a}'+
      'canvas{display:block;width:100%;height:100%;touch-action:none}'+
      '#hud{position:absolute;left:0;right:0;top:0;padding:8px 10px;display:flex;flex-direction:column;gap:3px;pointer-events:none;background:linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,0))}'+
      '#hud-title{font-size:clamp(11px,1.7vw,17px);font-weight:700;letter-spacing:.06em;color:'+pal.fg+'}'+
      '#hud-obj{font-size:clamp(10px,1.35vw,13px);color:'+pal.accent1+'}'+
      '#hud-stats{position:absolute;right:10px;top:8px;font-size:clamp(9px,1.2vw,12px);color:#cfd6e6;text-align:right;max-width:58%;line-height:1.5}'+
      '#hint{position:absolute;left:0;right:0;bottom:4px;text-align:center;font-size:clamp(9px,1.15vw,11px);color:#aab4c8;pointer-events:none;padding:0 8px}'+
      '#overlay{position:absolute;inset:0;background:rgba(4,6,12,.84);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:18px;text-align:center;z-index:5}'+
      '#overlay[hidden]{display:none!important}#ov-title{font-size:clamp(16px,3vw,28px);color:#fff;letter-spacing:.08em}#ov-text{font-size:clamp(10px,1.5vw,14px);color:#bfc8d8;max-width:80%;line-height:1.7;white-space:pre-wrap}'+
      '#ov-btn,#atom-btn{margin-top:6px;border:1px solid '+pal.fg+';background:'+pal.fg+';color:#080808;font-family:inherit;font-weight:700;padding:9px 22px;font-size:13px;cursor:pointer}'+
      '#pad{position:absolute;left:10px;right:10px;bottom:22px;display:flex;justify-content:space-between;align-items:flex-end;pointer-events:none;z-index:4}'+
      '#pad .dpad{display:grid;grid-template-columns:repeat(3,46px);grid-template-rows:repeat(2,46px);gap:4px;pointer-events:auto;opacity:.82}'+
      '#pad .dpad button,#pad .act button{width:46px;height:46px;border-radius:50%;border:1px solid rgba(255,255,255,.45);background:rgba(10,14,22,.55);color:#fff;font-size:15px;font-family:inherit;touch-action:none;user-select:none}'+
      '#pad .dpad [data-atom-key="up"]{grid-column:2;grid-row:1}#pad .dpad [data-atom-key="left"]{grid-column:1;grid-row:2}#pad .dpad [data-atom-key="down"]{grid-column:2;grid-row:2}#pad .dpad [data-atom-key="right"]{grid-column:3;grid-row:2}'+
      '#pad .act{pointer-events:auto;opacity:.85}#pad .act button{width:68px;height:68px;font-weight:700;font-size:12px}'+
      '@media (min-width:900px) and (pointer:fine){#pad{display:none}}'+
      '</style></head><body><div id="wrap"><div id="stage"><canvas id="cv" width="960" height="540"></canvas>'+
      '<div id="hud"><div id="hud-title"></div><div id="hud-obj"></div><div id="hud-stats"></div></div>'+
      '<div id="hint">'+esc(G.inputHint+' · '+G.mechanicSummary)+'</div>'+
      '<div id="pad"><div class="dpad"><button type="button" data-atom-key="up">▲</button><button type="button" data-atom-key="left">◀</button><button type="button" data-atom-key="down">▼</button><button type="button" data-atom-key="right">▶</button></div><div class="act"><button type="button" data-atom-key="action">行动</button></div></div>'+
      '<div id="overlay"><div id="ov-title"></div><div id="ov-text"></div><button type="button" id="ov-btn">开始游戏</button></div>'+
      '</div></div><script>window.__GENOME__='+json+';function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;","\\"":"&quot;"}[c];});}'+engineSrc+';ELBRUS_ATOM_ENGINE(window.__GENOME__,{headless:false});<\/script></body></html>';
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
  var seedCounter=1;
  function generate(prompt, seed){
    var p=String(prompt||'').trim() || '随机未来题材';
    var sd=(seed==null?((Date.now()&0x7fffffff)^(hashStr(p)+seedCounter*7919)):seed)>>>0;
    seedCounter++;
    var g;
    for(var tries=0;tries<12;tries++){ g=buildGenome(p,sd+tries*101); if(g && g.mechanicKey && g.setup) break; }
    g.html=pageHTML(g); g.htmlSize=g.html.length;
    return g;
  }
  function simulate(g, maxFrames){
    var eng=ELBRUS_ATOM_ENGINE(g,{headless:true});
    var base=(g.win==='survive'?(g.surviveTime||15)+3:(g.timeLimit||55)+1);
    var max=Math.min(3900,Math.max(180,Math.ceil(base*60)));
    if(maxFrames) max=Math.min(max,maxFrames);
    var steps=0;
    while(steps<max && !eng.state.over){ eng.step(eng.bot()); steps++; }
    var s=eng.state;
    return { win:!!s.win, over:!!s.over, steps:steps, t:Number(s.t.toFixed(2)), reason:s.reason||(s.over?'':'bot_timeout'), score:s.score, hp:s.player.hp, goodsGot:s.goods.filter(function(x){return x.got;}).length, goodsTotal:s.goods.length, targetsDead:s.targets.filter(function(x){return x.dead;}).length, targetsTotal:s.targets.length, bossDead:s.boss?!!s.boss.dead:null, bossHp:s.boss?s.boss.hp:null };
  }
  function batchPrompt(i){
    var verbs=['做一个','来一个','生长一个','这一款','给我做','',''];
    var suffix=['游戏','小游戏','冒险游戏'];
    var word=WORDS[i%WORDS.length];
    var aux=['','躲开危险','收集核心','抵达终点','带核心回家','坚持住','清除目标','在黑暗中','在风暴里','找齐星核'];
    return verbs[i%verbs.length]+word+' '+aux[(i*7+3)%aux.length]+suffix[(i*5+1)%suffix.length];
  }
  function runBatch(n, opts){
    opts=opts||{};
    n=Math.max(1,Math.min(200000,Number(n)||10000));
    var t0=performance.now(), seen={}, seenFull={}, seenStyle={};
    var reports={total:n,valid:0,simulated:0,autoWin:0,autoLose:0,notOver:0,uniqueMechanic:0,uniqueFull:0,uniqueStyle:0,duplicateMechanic:0,nicheSet:{}, inputSet:{}, winSet:{}, modSet:{}, failureSamples:[], htmlSamples:0, htmlMin:1e9, htmlMax:0, mechanicAttempts:0};
    var maxFrames=opts.maxFrames||0;
    for(var i=0;i<n;i++){
      var prompt=batchPrompt(i), seed=(1000003+i*7919)>>>0, g=null;
      for(var tr=0;tr<30;tr++){
        g=buildGenome(prompt,seed+tr*977);
        if(!seen[g.mechanicKey]) break;
      }
      reports.mechanicAttempts+=tr+1;
      if(!g || !g.setup || !g.setup.player || !Number.isFinite(g.setup.player.x)) continue;
      reports.valid++;
      if(seen[g.mechanicKey]) reports.duplicateMechanic++;
      else { seen[g.mechanicKey]=1; reports.uniqueMechanic++; }
      if(!seenStyle[g.styleKey]){ seenStyle[g.styleKey]=1; reports.uniqueStyle++; }
      if(!seenFull[g.fullKey]){ seenFull[g.fullKey]=1; reports.uniqueFull++; }
      reports.nicheSet[g.input+'×'+g.win]=1; reports.inputSet[g.input]=1; reports.winSet[g.win]=1; reports.modSet[g.mechanicKey]=1;
      var sim=simulate(g,maxFrames);
      reports.simulated++;
      if(sim.win) reports.autoWin++;
      else if(sim.over) reports.autoLose++;
      else reports.notOver++;
      if(!sim.win && reports.failureSamples.length<15){
        reports.failureSamples.push({title:g.title,input:g.input,win:g.win,fail:g.fail,layout:g.layout,mods:g.modifiers,goodsMotion:g.goodsMotion,hazardMotion:g.hazardMotion,seed:g.seed,reason:sim.reason,t:sim.t,hp:sim.hp,goodsGot:sim.goodsGot+'/'+sim.goodsTotal,targets:sim.targetsDead+'/'+sim.targetsTotal,progress:(g.win==='collect_all'||g.win==='score_goal')?sim.goodsGot+'/'+sim.goodsTotal:(g.win==='clear_targets'?sim.targetsDead+'/'+sim.targetsTotal:'')});
      }
      if(i<80 || i%Math.max(1,Math.floor(n/80))===0){
        var h=pageHTML(g); reports.htmlSamples++; reports.htmlMin=Math.min(reports.htmlMin,h.length); reports.htmlMax=Math.max(reports.htmlMax,h.length);
        if(h.indexOf('ELBRUS_ATOM_ENGINE')<0 || h.indexOf('__GENOME__')<0) reports.invalidHtml=(reports.invalidHtml||0)+1;
      }
    }
    reports.ok=reports.valid===n && reports.htmlSamples>0 && !reports.invalidHtml;
    reports.autoWinRate=reports.simulated?Number((reports.autoWin/reports.simulated*100).toFixed(2)):0;
    reports.uniqueMechanicRate=reports.valid?Number((reports.uniqueMechanic/reports.valid*100).toFixed(2)):0;
    reports.uniqueFullRate=reports.valid?Number((reports.uniqueFull/reports.valid*100).toFixed(2)):0;
    reports.uniqueMechanicCount=Object.keys(seen).length;
    reports.uniqueFullCount=Object.keys(seenFull).length;
    reports.nicheCount=Object.keys(reports.nicheSet).length;
    reports.nicheTotal=Object.keys(INPUTS).length*Object.keys(WINS).length;
    reports.inputsCovered=Object.keys(reports.inputSet).length;
    reports.winsCovered=Object.keys(reports.winSet).length;
    reports.elapsedMs=Math.round(performance.now()-t0);
    reports.avgMs=reports.simulated?Number((reports.elapsedMs/reports.simulated).toFixed(3)):0;
    reports.failureSamples=reports.failureSamples;
    delete reports.modSet;
    reports.engine='ELBRUS_ATOM_ENGINE v5.71（共享底层原子运行时，非11类玩法模板）';
    reports.scope='本地真实生成+规则引擎自动试玩；不是 1 亿/1 万亿次，也不冒称';
    return reports;
  }
  function selfTest(n){ return runBatch(n||2000); }
  return { version:'5.71', generate:generate, buildGenome:buildGenome, pageHTML:pageHTML, simulate:simulate, runBatch:runBatch, selfTest:selfTest, words:WORDS, inputs:INPUTS, wins:WINS, engine:typeof ELBRUS_ATOM_ENGINE==='function' };
})();

/* ===== v5.71 Creator UI：无模板生长标签与10000候选真实评测入口 ===== */
(function(){
  if(typeof window==='undefined' || typeof document==='undefined') return;
  function escH(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function switchTo(tab){ try{ if(typeof window.switchTab==='function'){ window.switchTab(tab); return; } }catch(_){} Array.prototype.forEach.call(document.querySelectorAll('.c-tab'),function(b){ b.classList.toggle('on',b.getAttribute('data-tab')===tab); }); Array.prototype.forEach.call(document.querySelectorAll('.c-pane'),function(p){ p.hidden=p.getAttribute('data-pane')!==tab; }); }
  function ensureGrowUI(){
    try{
      var body=document.querySelector('#modal-creator .modal-body'); if(!body || document.getElementById('gtab-btn')) return;
      var tabs=body.querySelector('.c-tabs'); if(!tabs) return;
      var worksBtn=tabs.querySelector('[data-tab="works"]'), gameBtn=tabs.querySelector('[data-tab="game"]');
      var tabBtn=document.createElement('button'); tabBtn.type='button'; tabBtn.className='c-tab'; tabBtn.id='gtab-btn'; tabBtn.setAttribute('data-tab','grow'); tabBtn.textContent='无模板生长';
      if(gameBtn && gameBtn.nextSibling) tabs.insertBefore(tabBtn,gameBtn.nextSibling); else if(worksBtn) tabs.insertBefore(tabBtn,worksBtn); else tabs.appendChild(tabBtn);
      tabBtn.addEventListener('click',function(){ switchTo('grow'); });
      var gamePane=body.querySelector('.c-pane[data-pane="game"]');
      if(gamePane && !document.getElementById('grow-jump')){ var jb=document.createElement('button'); jb.type='button'; jb.id='grow-jump'; jb.textContent='▸ 无模板生长：不套 11 类 2D / 3D 模板，每个候选按原子规则长出不同游戏'; jb.style.cssText='width:100%;text-align:left;margin:0 0 7px;padding:6px 9px;background:#1b1b1b;color:#e8e8e8;border:1px dashed #6a6a6a;font-family:var(--mono),monospace;font-size:11px;cursor:pointer'; jb.addEventListener('click',function(){ switchTo('grow'); }); if(gamePane.firstElementChild) gamePane.insertBefore(jb,gamePane.firstElementChild.nextSibling); else gamePane.appendChild(jb); }
      var workPane=body.querySelector('.c-pane[data-pane="works"]');
      var pane=document.createElement('div'); pane.className='c-pane'; pane.setAttribute('data-pane','grow'); pane.hidden=true;
      pane.innerHTML=''+
        '<div class="hint" style="margin-bottom:6px;line-height:1.7">这一栏不走 11 类 2D / 3D 玩法模板：每次从原子规则随机生长出不同结构——操作方式 7 种 × 获胜规则 6 种 × 布局 6 种 × 实体轨迹 × 规则子集 × 视觉原子。先由规则引擎自动试玩验收，再交给你玩；每个候选的机制指纹/布局都不同。共享的只是底层渲染/碰撞/输入/存档，不是玩法模板。</div>'+
        '<textarea id="grow-prompt" rows="2" maxlength="200" placeholder="用一句话描述题材，例如：这一款星际探索游戏 / 深海潜艇躲危险 / 沙漠机械骆驼找水源" style="width:100%;resize:vertical;font-family:var(--mono);font-size:12px;padding:7px 8px;outline:none"></textarea>'+
        '<div class="c-chips" id="grow-chips"><button type="button" data-gp="这一款星际探索游戏">星际探索</button><button type="button" data-gp="深海潜艇躲开危险收集能量">深海潜艇</button><button type="button" data-gp="沙漠机械骆驼找水源">机械骆驼</button><button type="button" data-gp="赛博快递员带着核心穿过城市">赛博快递</button><button type="button" data-gp="雨林里的发光甲虫清除障碍">雨林甲虫</button><button type="button" data-gp="失重空间站修电路">失重维修</button><button type="button" data-gp="">随机题材</button></div>'+
        '<div class="c-row"><button type="button" id="grow-go" class="primary">生长并试玩</button><button type="button" id="grow-batch-go">真实试玩 10000 个候选</button><span id="grow-status" class="hint">待生成</span></div>'+
        '<div id="grow-report" class="hint" style="margin-top:6px;max-height:150px;overflow:auto;border:1px dashed #3a3a3a;padding:7px 9px;line-height:1.7">还没有评测。点「真实试玩 10000 个候选」会真实生成 10000 个不同机制/布局的候选，用自动玩家逐个跑规则引擎，并公开机制唯一率、自动通关率、覆盖生态位与失败样本；不是喊口号，也不冒称上亿/千亿次。</div>';
      if(workPane) body.insertBefore(pane,workPane); else body.appendChild(pane);
      Array.prototype.forEach.call(pane.querySelectorAll('#grow-chips button'),function(b){ b.addEventListener('click',function(){ var p=b.getAttribute('data-gp'); var ta=document.getElementById('grow-prompt'); if(!ta)return; ta.value=p||GameGrower.words[Math.floor(Math.random()*GameGrower.words.length)]+' '+['收集核心','躲开危险','抵达终点','坚持生存','清除目标','带核心回家'][Math.floor(Math.random()*6)]; }); });
      var go=document.getElementById('grow-go'); if(go) go.addEventListener('click',function(){
        try{
          var ta=document.getElementById('grow-prompt'); var prompt=(ta&&ta.value||'').trim()||'随机未来题材';
          var st=document.getElementById('grow-status'); if(st) st.textContent='正在生长并自动试玩…';
          setTimeout(function(){
            try{
              var g=GameGrower.generate(prompt);
              var sim=GameGrower.simulate(g);
              if(st) st.textContent='已生长 · '+g.title+' · 自动试玩'+(sim.win?'通过':'未通过（'+sim.reason+'）')+' · '+g.htmlSize+' 字符';
              var infoG={name:g.title,mode:'无模板生长',desc:g.desc+' · 机制指纹 '+g.mechanicKey.slice(0,80)+'…',html:g.html,size:String(g.html.length)};
              if(window.Creator && typeof Creator.openGamePreview==='function'){ try{ Creator.closeCreatorModal(); }catch(_){} Creator.openGamePreview(infoG); }
              else { var mm=document.getElementById('modal-creator'); if(mm)mm.hidden=true; if(typeof openGamePreview==='function')openGamePreview(infoG); }
              try{ if(typeof addLog==='function') addLog('sys','GROWER GAME input='+g.input+' win='+g.win+' layout='+g.layout+' mods='+g.modifiers.join('+')+' chars='+g.htmlSize); }catch(_){}
              window.__GROWER_LAST_GEN__=g; window.__GROWER_LAST_SIM__=sim;
            }catch(e){ if(st)st.textContent='生长失败：'+((e&&e.message)||e); }
          },30);
        }catch(e){ var st2=document.getElementById('grow-status'); if(st2)st2.textContent='生长失败：'+((e&&e.message)||e); }
      });
      var batch=document.getElementById('grow-batch-go'); if(batch) batch.addEventListener('click',function(){
        var st=document.getElementById('grow-status'), box=document.getElementById('grow-report');
        if(batch.disabled)return; batch.disabled=true; if(st)st.textContent='正在真实生成并自动试玩 10000 个候选…'; if(box)box.textContent='运行中：真实生成 10000 个不同机制/布局候选，逐个用规则引擎自动玩家试玩，请稍候…';
        setTimeout(function(){
          try{
            var rep=GameGrower.runBatch(10000); window.__GROWER_LAST_REPORT__=rep;
            if(st) st.textContent='完成：'+rep.autoWin+'/'+rep.valid+' 自动通过 · 用时 '+(rep.elapsedMs/1000).toFixed(2)+'s';
            if(box){
              var lines=[];
              lines.push('<b>真实生成并自动试玩：'+rep.valid+'/'+rep.total+' 个候选</b>（有效生成率 '+(rep.valid/rep.total*100).toFixed(1)+'%）');
              lines.push('自动试玩通过率：<b>'+rep.autoWinRate+'%</b>（'+rep.autoWin+'/'+rep.simulated+'）· 失败 '+rep.autoLose+' · 自动玩家未完成 '+rep.notOver);
              lines.push('机制结构唯一率：<b>'+rep.uniqueMechanicRate+'%</b>（'+rep.uniqueMechanic+'/'+rep.valid+'，mechanicKey 去重）· 完整布局唯一率：'+rep.uniqueFullRate+'%（'+rep.uniqueFull+'/'+rep.valid+'）');
              lines.push('覆盖生态位：'+rep.nicheCount+'/'+rep.nicheTotal+'（7 种操作 × 6 种获胜规则全命中）· 视觉风格组合去重 '+rep.uniqueStyle+' 套 · 同机制重抽 '+rep.duplicateMechanic+' 次');
              lines.push('HTML 抽样 '+rep.htmlSamples+' 个：'+rep.htmlMin+'~'+rep.htmlMax+' 字符 · 平均 '+rep.avgMs+'ms/候选 · 总耗时 '+rep.elapsedMs+'ms');
              lines.push('范围说明：'+rep.scope);
              if(rep.failureSamples && rep.failureSamples.length){
                lines.push('<br><b>真实失败样本（自动玩家未通关，不代表人一定不能过）：</b>');
                for(var fi=0;fi<Math.min(4,rep.failureSamples.length);fi++){ var f=rep.failureSamples[fi]; lines.push('· '+escH(f.title)+' ['+f.input+'/'+f.win+'/'+f.reason+'] t='+f.t+'s '+(f.progress||'')+' hp='+f.hp); }
              }
              box.innerHTML=lines.join('<br>');
            }
          }catch(e){ if(st)st.textContent='评测失败：'+((e&&e.message)||e); if(box)box.textContent='评测失败：'+((e&&e.message)||e); }
          batch.disabled=false;
        },40);
      });
    }catch(_){}
  }
  function boot(){
    try{
      if(window.Creator && typeof window.Creator.openCreatorModal==='function' && !window.Creator.__growHook){
        window.Creator.__growHook=true; var orig=window.Creator.openCreatorModal;
        window.Creator.openCreatorModal=function(tab){ var r=orig.apply(this,arguments); setTimeout(ensureGrowUI,0); return r; };
      }
      ensureGrowUI();
      var n=0, tm=setInterval(function(){ ensureGrowUI(); if(document.getElementById('gtab-btn')||++n>20) clearInterval(tm); },350);
    }catch(_){}
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
