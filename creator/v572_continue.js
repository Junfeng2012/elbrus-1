/* ===== v5.72 对话式续作：固定同一款基因组，每句话打补丁、自动试玩、坏了回退 ===== */
window.GameRefiner = (function(){
  'use strict';
  var W=960,H=540;
  var INPUT_LABEL={dir8:'八向移动',dir4:'四向移动',platformer:'左右移动+跳跃',paddle:'底部横向移动',pointer:'指针/拖拽导向',orbit:'轨道旋转+半径伸缩',drift:'惯性滑行'};
  var WIN_SHORT={collect_all:'全收集',score_goal:'冲分',reach_exit:'抵达',deliver:'运送',survive:'生存',clear_targets:'清场'};
  var MOD_LABEL={wrap:'边界回卷',magnet:'磁吸收集',wind:'周期风力',shrink:'场地收缩',pulse:'危险脉冲',bounce:'边界弹跳',doublejump:'二段跳',lowgrav:'低重力',portal:'传送门'};
  var HMOTION={none:'无',patrol:'往返巡逻',chase:'追踪玩家',orbit:'绕点环绕',drift:'漂移',bounce:'弹性反弹',pulse:'原地脉冲'};
  var GMOTION={none:'无',static:'静止',bob:'浮动',drift:'漂移',orbit:'环绕',patrol:'巡逻',fall:'下坠循环'};
  var PAL_DEFS=[
    {name:'深空蓝金',bg:'#060a14',fg:'#f1f4ff',grid:'#1b2942',accent1:'#63d8ff',accent2:'#ffd166',good:'#ffe066',hazard:'#ff5c7a'},
    {name:'黑绿终端',bg:'#050a07',fg:'#e8ffe8',grid:'#173120',accent1:'#6dff9c',accent2:'#b7ff5c',good:'#e8ff70',hazard:'#ff6b6b'},
    {name:'琥珀工业',bg:'#120c06',fg:'#fff2dd',grid:'#3a2612',accent1:'#ffb347',accent2:'#ff7b39',good:'#ffe08a',hazard:'#ff3d5a'},
    {name:'冷白极简',bg:'#0a0a0a',fg:'#f4f4f4',grid:'#262626',accent1:'#d0d0d0',accent2:'#8fa8ff',good:'#ffffff',hazard:'#ff4d4d'},
    {name:'洋红回路',bg:'#100614',fg:'#fff0ff',grid:'#34143a',accent1:'#ff77e1',accent2:'#72f1ff',good:'#ffe27a',hazard:'#ff4560'},
    {name:'青灰实验室',bg:'#071012',fg:'#e8fbff',grid:'#16343a',accent1:'#50e3c2',accent2:'#ffe17d',good:'#7dffcf',hazard:'#ff6e6e'},
    {name:'锈红荒原',bg:'#130909',fg:'#fff1e8',grid:'#3d1c1c',accent1:'#ff8b5e',accent2:'#ffd08a',good:'#ffe6a3',hazard:'#ff3154'},
    {name:'紫电夜航',bg:'#08081a',fg:'#f0f0ff',grid:'#25204a',accent1:'#a58bff',accent2:'#5fe7ff',good:'#c7ff66',hazard:'#ff5d9e'}
  ];
  var BG_STYLES=['grid','stars','waves','scan','void'];
  var OPS=[
    {id:'remove_boss',re:/去掉.{0,4}(?:boss|首领|头目)|不要.{0,2}(?:boss|首领)/i},
    {id:'add_boss',re:/boss|首领|头目|大怪|最终敌人|老板/i},
    {id:'doublejump',re:/二段跳|两段跳|双跳/},
    {id:'magnet',re:/磁吸|吸附|吸星/},
    {id:'portal',re:/传送门|传送|瞬移门/},
    {id:'lowgrav',re:/低重力|失重|月球重力/},
    {id:'wind',re:/大风|加点风|加风|风暴|周期风/},
    {id:'wrap',re:/回卷|穿墙|环绕边界|循环边界/},
    {id:'bounce',re:/弹性边界|边界弹跳|弹跳边界/},
    {id:'shield',re:/护盾|加命|加.{0,1}条命|多.{0,1}条命|回血|容错|生命/},
    {id:'time_more',re:/时间.{0,4}(?:多|长|加)|加时/},
    {id:'time_less',re:/时间.{0,4}(?:少|短|减)|减时/},
    {id:'remove_hazard',re:/(?:敌人|危险|障碍|怪物|追兵).{0,5}(?:少|减|去掉|别太多)|去掉.{0,4}(?:敌人|危险|障碍|怪物|追兵)|少.{0,2}(?:敌人|危险|障碍)/},
    {id:'remove_goods',re:/(?:星核|收集物|金币|能量|物资).{0,5}(?:少|减|去掉)|去掉.{0,4}(?:星核|收集物|金币|能量|物资)|少.{0,2}(?:星核|收集物)/},
    {id:'easier',re:/简单|容易|降低.{0,3}难度|难度.{0,4}(?:低|降|小)|不那么难|别太难|弱一点/},
    {id:'harder',re:/难一点|加难度|更难|提高难度|难度.{0,4}(?:高|升|提|难)|挑战|凶猛|厉害/},
    {id:'speed_up',re:/快一点|提速|加速|更快/},
    {id:'slow_down',re:/慢一点|减速|更慢|慢些/},
    {id:'add_hazard',re:/敌人|危险|障碍|怪物|追兵|对手|追击怪|加.{0,6}(?:怪|敌)/},
    {id:'add_targets',re:/靶子|炮台|守卫|目标多|多.{0,2}目标/},
    {id:'add_goods',re:/星核|收集物|金币|能量|物资|道具|加.{0,3}收集/},
    {id:'restyle',re:/换.{0,3}(?:配色|颜色|背景|风格)|新配色|换个颜色|换个背景/}
  ];
  function clone(o){ return JSON.parse(JSON.stringify(o)); }
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function hashStr(s){ var h=2166136261; for(var i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
  function mulberry32(a){ return function(){ a|=0; a=a+0x6D2B79F5|0; var t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
  function dist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }
  function wcoord(v,min,max){ var span=max-min; if(span<=0)return min; v=(v-min)%span; if(v<0)v+=span; return min+v; }
  function numFromText(t){ if(/两|二|2/.test(t))return 2; if(/三|3/.test(t))return 3; if(/四|4/.test(t))return 4; return 1; }

  function parseOps(text){
    var t=String(text||'').trim(); if(!t) return [];
    var out=[];
    for(var oi=0;oi<OPS.length;oi++){
      var op=OPS[oi];
      if(op.re.test(t)){
        if(op.id==='add_boss' && out.indexOf('remove_boss')>=0) continue;
        if(op.id==='add_hazard' && out.indexOf('remove_hazard')>=0) continue;
        if(op.id==='add_goods' && out.indexOf('remove_goods')>=0) continue;
        if(out.indexOf(op.id)<0) out.push(op.id);
      }
    }
    return out;
  }
  function computeKeys(g){
    var modsSorted=g.modifiers.slice().sort();
    var bossKey=g.setup.boss?(g.setup.boss.required!==false?'1':'0')+','+g.setup.boss.hp+','+g.setup.boss.speed:'';
    g.mechanicKey=[g.input,g.win,g.fail.slice().sort().join('+'),g.layout,g.setup.hazards.length?g.hazardMotion:'none',g.setup.hazards.length,g.setup.goods.length?g.goodsMotion:'none',g.setup.goods.length,g.win==='clear_targets'?g.targetMotion:'',modsSorted.join('+'),g.player.speed,g.playerHp,g.timeLimit||'',g.surviveTime||'',g.scoreTarget||'',bossKey].join('|');
    g.styleKey=[g.goodsShape,g.hazardShape,g.playerShape,g.bgStyle,g.palette.name].join('|');
    function q(v){ return Math.round(v/24); }
    var sp=[q(g.setup.player.x)+','+q(g.setup.player.y)];
    g.setup.goods.forEach(function(x){ sp.push('g'+q(x.x)+','+q(x.y)); });
    g.setup.hazards.forEach(function(x){ sp.push('h'+q(x.x)+','+q(x.y)); });
    g.setup.targets.forEach(function(x){ sp.push('t'+q(x.x)+','+q(x.y)); });
    if(g.setup.exit) sp.push('e'+q(g.setup.exit.x)+','+q(g.setup.exit.y));
    (g.setup.portals||[]).forEach(function(x){ sp.push('p'+q(x.x)+','+q(x.y)); });
    if(g.setup.boss) sp.push('b'+q(g.setup.boss.x)+','+q(g.setup.boss.y));
    g.spatialKey=sp.join(';');
    g.fullKey=g.mechanicKey+'||'+g.styleKey+'||'+g.spatialKey;
  }
  function buildHtml(g){ delete g.html; delete g.htmlSize; g.html=GameGrower.pageHTML(g); g.htmlSize=g.html.length; return g.html; }
  function reindex(g, changes, instruction){
    var S=g.setup, boss=S.boss;
    var mods=g.modifiers||[];
    if(boss && boss.required!==false && g.fail.indexOf('hp')<0){ g.fail.push('hp'); if(g.playerHp>100||!g.playerHp)g.playerHp=3; }
    var goodsN=S.goods.length, hazN=S.hazards.length, tgN=S.targets.length;
    var base='';
    if(g.win==='collect_all') base='收集全部 '+goodsN+' 枚星核';
    else if(g.win==='score_goal') base='达到 '+g.scoreTarget+' 分（场上有 '+goodsN+' 枚星核）';
    else if(g.win==='reach_exit') base='抵达出口';
    else if(g.win==='deliver') base='拾取核心，再送达到出口';
    else if(g.win==='survive') base='在危险体中坚持 '+g.surviveTime+' 秒';
    else if(g.win==='clear_targets') base='清除全部 '+tgN+' 个目标（按住行动键自动瞄准）';
    if(boss) base += (g.win==='survive'?'，并击败 BOSS':'，并击败 BOSS');
    g.objectiveText=base;
    var failText=[];
    if(g.fail.indexOf('hp')>=0) failText.push('护盾归零');
    if(g.fail.indexOf('time')>=0) failText.push('超过 '+g.timeLimit+' 秒');
    g.mechanicSummary='操作='+INPUT_LABEL[g.input]+' / 目标='+base+' / 限制='+(failText.join('、')||'无')+' / 布局='+g.layout+' / 危险='+HMOTION[g.hazardMotion]+' / 收集='+GMOTION[g.goodsMotion]+' / 规则='+(mods.length?mods.map(function(m){return MOD_LABEL[m]||m;}).join('、'):'无');
    var mechanics=[
      '操作原子：'+INPUT_LABEL[g.input],
      '目标原子：'+base,
      '失败原子：'+(failText.join(' 或 ')||'无'),
      '收集物原子：'+(goodsN?GMOTION[g.goodsMotion]+' × '+goodsN:'无'),
      '危险体原子：'+(hazN?HMOTION[g.hazardMotion]+' × '+hazN:'无')+(boss?' · BOSS hp '+boss.hp:'')
    ];
    for(var i=0;i<changes.length;i++){ if(changes[i].note) mechanics.push('续作 v'+g.rev+'：'+changes[i].label+' — '+changes[i].note); }
    g.mechanics=mechanics;
    g.goodsCount=goodsN; g.hazardCount=hazN; g.targetCount=tgN;
    g.desc=(base+' · '+INPUT_LABEL[g.input]+' · '+(mods.length?mods.map(function(m){return MOD_LABEL[m]||m;}).join('+'):'纯原子规则')+(boss?' · BOSS':''));
    var core=(g.theme&&g.theme.core)||String(g.prompt||'').replace(/(?:小?游戏|这款|这一款)\s*$/,'').trim()||'未命名';
    var modShort=mods.length?('·'+MOD_LABEL[mods[0]]):'';
    var code=(g.seed>>>0).toString(36).toUpperCase().slice(-4).padStart(4,'0');
    g.title=core+' · '+WIN_SHORT[g.win]+modShort+(boss?'·Boss':'')+' #'+code+' R'+g.rev;
    computeKeys(g);
    if(instruction){ g.lastInstruction=instruction; }
    g.v=572; g.version='5.72';
  }
  function stableInvariant(g){
    return JSON.stringify({input:g.input,win:g.win,layout:g.layout,prompt:g.prompt,seed:g.seed,player:g.setup.player,goods:g.setup.goods.map(function(x){return [x.x,x.y,x.r,x.isCore?1:0];}),exit:g.setup.exit});
  }
  function prefixPreserved(before,after){
    var a=before.setup.goods.map(function(x){return [x.x,x.y,x.r,x.isCore?1:0];});
    var b=after.setup.goods.map(function(x){return [x.x,x.y,x.r,x.isCore?1:0];});
    var ha=before.setup.hazards.map(function(x){return [x.x,x.y,x.r];});
    var hb=after.setup.hazards.map(function(x){return [x.x,x.y,x.r];});
    var n=Math.min(a.length,b.length), okG=JSON.stringify(a.slice(0,n))===JSON.stringify(b.slice(0,n));
    if(b.length<a.length){ for(var i=b.length;i<a.length;i++){ if(a[i][3]) okG=false; } }
    var m=Math.min(ha.length,hb.length), okH=JSON.stringify(ha.slice(0,m))===JSON.stringify(hb.slice(0,m));
    var okExit=JSON.stringify(before.setup.exit)===JSON.stringify(after.setup.exit);
    var okPortal=true; var pa=before.setup.portals||[], pb=after.setup.portals||[];
    for(var pi=0;pi<Math.min(pa.length,pb.length);pi++){ if(JSON.stringify(pa[pi])!==JSON.stringify(pb[pi])) okPortal=false; }
    return after.input===before.input && after.win===before.win && after.layout===before.layout &&
      JSON.stringify(before.setup.player)===JSON.stringify(after.setup.player) && okG && okH && okExit && okPortal;
  }
  function occupied(g){
    var arr=[g.setup.player];
    g.setup.goods.forEach(function(o){arr.push(o);}); g.setup.hazards.forEach(function(o){arr.push(o);}); g.setup.targets.forEach(function(o){arr.push(o);});
    if(g.setup.exit)arr.push(g.setup.exit); (g.setup.portals||[]).forEach(function(o){arr.push(o);}); if(g.setup.boss)arr.push(g.setup.boss);
    return arr;
  }
  function placeSpot(g,rng,kind,minPlayer){
    var B=g.setup.bounds, gy=B.y+B.h-12, occ=occupied(g), best=null, bestScore=-1;
    for(var tries=0;tries<70;tries++){
      var p={x:0,y:0};
      if(g.input==='platformer'){ p.x=B.x+52+rng()*(B.w-104); p.y=(kind==='hazard'?gy-14:kind==='boss'?gy-28:gy-22-rng()*58); }
      else if(g.input==='paddle'){ p.x=B.x+46+rng()*(B.w-92); p.y=(kind==='boss'?B.y+B.h-58:B.y+72+rng()*(B.h-190)); }
      else if(g.input==='orbit'){ var cx=B.x+B.w/2, cy=B.y+B.h/2, a=rng()*Math.PI*2, r=kind==='hazard'?70+rng()*84:92+rng()*48; p.x=cx+Math.cos(a)*r; p.y=cy+Math.sin(a)*r*0.82; }
      else { p.x=B.x+50+rng()*(B.w-100); p.y=B.y+42+rng()*(B.h-84); }
      var dp=dist(p,g.setup.player), ok=dp>(kind==='boss'?150:minPlayer||90), md=1e9;
      for(var k=0;k<occ.length;k++){ var d=dist(p,occ[k]); if(d<md)md=d; }
      if(kind==='goods' && g.setup.exit && dist(p,g.setup.exit)<70) ok=false;
      if(g.setup.exit && dist(p,g.setup.exit)<70) ok=false;
      if(md>bestScore){ bestScore=md; best=p; }
      if(ok && md>48) break;
    }
    if(!best) best={x:B.x+B.w/2,y:B.y+B.h/2};
    best.x=clamp(best.x,B.x+24,B.x+B.w-24); best.y=clamp(best.y,B.y+24,B.y+B.h-24);
    return best;
  }
  function addHazard(g,count,rng,forceMotion){
    if(forceMotion){ g.hazardMotion=forceMotion; }
    else if(!g.hazardMotion || g.hazardMotion==='none' || !g.setup.hazards.length){
      g.hazardMotion=(g.input==='platformer'?'patrol':g.input==='paddle'?'bounce':g.input==='orbit'?'orbit':'patrol');
    }
    if(!g.hazardMotion || g.hazardMotion==='none') g.hazardMotion='patrol';
    for(var i=0;i<count;i++){
      var pos=placeSpot(g,rng,'hazard',95);
      var h={x:pos.x,y:pos.y,r:13+rng()*3,phase:rng()*6.28,range:42+rng()*34,speed:0.9+rng()*0.7,axis:rng()<0.5?'h':'v',vx:0,vy:0,ox:pos.x,oy:pos.y,px:pos.x,py:pos.y,cr:14};
      if(g.hazardMotion==='chase'){ h.speed=(g.input==='orbit'?34:g.input==='platformer'?46:40)+rng()*10; }
      else if(g.hazardMotion==='orbit'){ h.speed=0.55+rng()*0.5; h.range=64+rng()*38; }
      else if(g.hazardMotion==='drift'||g.hazardMotion==='bounce'){ var ha=rng()*6.28; h.vx=Math.cos(ha)*(34+rng()*24); h.vy=Math.sin(ha)*(34+rng()*24); }
      if(g.input==='platformer') h.y=g.setup.bounds.y+g.setup.bounds.h-12-13;
      g.setup.hazards.push(h);
    }
  }
  function addGoods(g,count,rng){
    if(g.goodsMotion==='none' || !g.setup.goods.length){
      g.goodsMotion=g.input==='paddle'?'fall':(g.input==='platformer'?'bob':(g.input==='orbit'?'static':(rng()<0.5?'bob':'static')));
    }
    for(var i=0;i<count;i++){
      var pos=placeSpot(g,rng,'goods',70);
      var gg={x:pos.x,y:pos.y,r:12,val:1,phase:rng()*6.28,ang:rng()*6.28,axis:rng()<0.5?'h':'v',speed:0.8+rng()*0.8,range:24+rng()*18,got:false,ox:0,oy:0,px:pos.x,py:pos.y};
      if(g.goodsMotion==='fall'){ gg.speed=48+rng()*24; }
      else if(g.goodsMotion==='drift'){ gg.ang=rng()*6.28; gg.speed=18+rng()*20; }
      g.setup.goods.push(gg);
    }
  }
  function addBoss(g,rng){
    if(g.setup.boss){
      g.setup.boss.hp += 2; g.setup.boss.maxHp = g.setup.boss.hp; g.setup.boss.speed = Math.min(58,g.setup.boss.speed+8);
      return 'BOSS 强化：生命 +2，追击速度 +8';
    }
    var pos=placeSpot(g,rng,'boss',170);
    g.setup.boss={x:pos.x,y:pos.y,r:27,hp:6+Math.floor(rng()*2),speed:30+Math.floor(rng()*8),phase:rng()*6.28,required:true};
    if(g.fail.indexOf('hp')<0){ g.fail.push('hp'); if(!g.playerHp || g.playerHp>100) g.playerHp=3; }
    return '新增 BOSS：追击玩家，行动键射击，击败后达成目标';
  }
  function addPortal(g,rng){
    if(g.input==='platformer' || g.input==='orbit') return null;
    if((g.setup.portals||[]).length>=2) return 'existing';
    g.setup.portals=[];
    var placed=[], occ=occupied(g);
    for(var tries=0;tries<160 && placed.length<2;tries++){
      var pos=placeSpot(g,rng,'portal',95);
      var ok=true; for(var i=0;i<placed.length;i++){ if(dist(pos,placed[i])<120)ok=false; }
      if(ok)placed.push(pos);
    }
    if(placed.length<2) return null;
    g.setup.portals=[{x:placed[0].x,y:placed[0].y},{x:placed[1].x,y:placed[1].y}];
    if(g.modifiers.indexOf('portal')<0) g.modifiers.push('portal');
    return '新增成对传送门：进入一个从另一个出来';
  }
  function applyOp(g,id,rng,changes,text){
    function rec(label,note,code){ changes.push({op:id,label:label,note:note||'',code:code||id}); }
    if(id==='add_boss'){ var bn=addBoss(g,rng); rec('加 BOSS',bn,'boss'); return true; }
    if(id==='remove_boss'){
      if(!g.setup.boss) return false;
      delete g.setup.boss; rec('去掉 BOSS','BOSS 已移除，其余目标与布局保留','remove_boss'); return true;
    }
    if(id==='doublejump'){
      if(g.input!=='platformer'){ g.fail.indexOf('hp')<0&&g.fail.push('hp'); g.playerHp=(g.playerHp>100||!g.playerHp?3:g.playerHp)+1; rec('二段跳→护盾+1','当前不是平台跳跃，二段跳不适用；改为增加一条容错护盾','fallback'); return true; }
      if(g.modifiers.indexOf('doublejump')>=0){ g.player.speed=Math.min(210,g.player.speed+10); rec('二段跳强化','已具备二段跳；改为移速 +10','doublejump+'); return true; }
      g.modifiers.push('doublejump'); rec('加二段跳','空中可再跳一次','doublejump'); return true;
    }
    if(id==='magnet'){
      if(!g.setup.goods.length) addGoods(g,2,rng);
      if(g.modifiers.indexOf('magnet')>=0){ addGoods(g,1,rng); rec('磁吸强化','已有磁吸；额外增加 1 枚星核','magnet+'); return true; }
      g.modifiers.push('magnet'); rec('加磁吸','150px 内星核自动吸向玩家','magnet'); return true;
    }
    if(id==='portal'){
      var pn=addPortal(g,rng);
      if(pn==='existing'){ addGoods(g,2,rng); rec('传送门强化','已有成对传送门；额外增加 2 枚星核','portal+'); return true; }
      if(!pn){ g.fail.indexOf('hp')<0&&g.fail.push('hp'); g.playerHp=(g.playerHp>100||!g.playerHp?3:g.playerHp)+1; rec('传送门→护盾+1','当前操作方式不支持传送门；改为增加一条容错护盾','fallback'); return true; }
      rec('加传送门',pn,'portal'); return true;
    }
    if(id==='lowgrav'){
      if(g.input!=='platformer'){ g.fail.indexOf('hp')<0&&g.fail.push('hp'); g.playerHp=(g.playerHp>100||!g.playerHp?3:g.playerHp)+1; rec('低重力→护盾+1','当前不是平台跳跃，低重力不适用；改为增加一条容错护盾','fallback'); return true; }
      if(g.modifiers.indexOf('lowgrav')>=0){ g.player.speed=Math.min(210,g.player.speed+8); rec('低重力强化','已有低重力；改为移速 +8','lowgrav+'); return true; }
      g.modifiers.push('lowgrav'); rec('加低重力','重力与跳跃速度降低','lowgrav'); return true;
    }
    if(id==='wind'){
      if(g.input==='paddle'||g.input==='orbit'){ g.fail.indexOf('hp')<0&&g.fail.push('hp'); g.playerHp=(g.playerHp>100||!g.playerHp?3:g.playerHp)+1; rec('风力→护盾+1','当前操作方式不受风力影响；改为增加一条容错护盾','fallback'); return true; }
      if(g.modifiers.indexOf('wind')>=0){ g.setup.hazards.forEach(function(h){ h.speed*=1.06; }); rec('风力增强','已有周期风；危险体速度 +6%','wind+'); return true; }
      g.modifiers.push('wind'); rec('加周期风','玩家会受周期风力推动','wind'); return true;
    }
    if(id==='wrap'){
      if(['platformer','paddle','orbit'].indexOf(g.input)>=0){ g.fail.indexOf('hp')<0&&g.fail.push('hp'); g.playerHp=(g.playerHp>100||!g.playerHp?3:g.playerHp)+1; rec('边界回卷→护盾+1','当前操作方式不支持回卷；改为增加一条容错护盾','fallback'); return true; }
      if(g.modifiers.indexOf('wrap')>=0){ g.player.speed=Math.min(210,g.player.speed+10); rec('回卷强化','已有边界回卷；改为移速 +10','wrap+'); return true; }
      g.modifiers.push('wrap'); rec('加边界回卷','从一侧离开会从对侧出现','wrap'); return true;
    }
    if(id==='bounce'){
      if(['platformer','paddle','orbit'].indexOf(g.input)>=0){ g.fail.indexOf('hp')<0&&g.fail.push('hp'); g.playerHp=(g.playerHp>100||!g.playerHp?3:g.playerHp)+1; rec('边界弹跳→护盾+1','当前操作方式不支持弹跳边界；改为增加一条容错护盾','fallback'); return true; }
      if(g.modifiers.indexOf('bounce')>=0){ g.player.speed=Math.min(210,g.player.speed+10); rec('弹跳强化','已有边界弹跳；改为移速 +10','bounce+'); return true; }
      g.modifiers.push('bounce'); rec('加边界弹跳','撞到边界会反弹','bounce'); return true;
    }
    if(id==='shield'){
      var n=numFromText(text)||1; if(n>3)n=3;
      if(g.fail.indexOf('hp')<0){ g.fail.push('hp'); g.playerHp=2+n; rec('加护盾 +'+n,'启用护盾失败条件并给 '+g.playerHp+' 点护盾','shield'); return true; }
      g.playerHp=Math.min(9,g.playerHp+n); rec('加护盾 +'+n,'护盾上限提升到 '+g.playerHp,'shield'); return true;
    }
    if(id==='time_more'){
      if(g.win==='survive'){ g.surviveTime=Math.min(40,g.surviveTime+4); rec('生存时间 +4s','生存目标延长到 '+g.surviveTime+' 秒','time_more'); return true; }
      if(g.fail.indexOf('time')<0){ g.fail.push('time'); g.timeLimit=65; rec('加时限 65s','新增时限失败条件；时间更宽裕','time_more'); return true; }
      g.timeLimit=Math.min(150,(g.timeLimit||45)+10); rec('时限 +10s','时限延长到 '+g.timeLimit+' 秒','time_more'); return true;
    }
    if(id==='time_less'){
      if(g.win==='survive'){ g.surviveTime=Math.max(8,g.surviveTime-3); rec('生存时间 -3s','生存目标缩短到 '+g.surviveTime+' 秒','time_less'); return true; }
      if(g.fail.indexOf('time')>=0){ g.timeLimit=Math.max(22,(g.timeLimit||45)-6); rec('时限 -6s','时限缩短到 '+g.timeLimit+' 秒','time_less'); return true; }
      g.fail.push('time'); g.timeLimit=36; rec('加短时限 36s','新增较短时限','time_less'); return true;
    }
    if(id==='easier'){
      g.setup.hazards.forEach(function(h){ h.speed*=0.82; if(h.vx)h.vx*=0.82; if(h.vy)h.vy*=0.82; });
      if(g.setup.boss){ g.setup.boss.speed=Math.max(20,g.setup.boss.speed*0.8); g.setup.boss.hp=Math.max(3,g.setup.boss.hp-1); g.setup.boss.maxHp=g.setup.boss.hp; }
      if(g.win==='survive') g.surviveTime=Math.max(8,g.surviveTime-2);
      else if(g.timeLimit) g.timeLimit=Math.min(150,g.timeLimit+8);
      if(g.fail.indexOf('hp')>=0) g.playerHp=Math.min(9,g.playerHp+1);
      rec('难度降低','危险速度 -18%，时限/护盾更宽松','easier'); return true;
    }
    if(id==='harder'){
      if(!g.setup.hazards.length) addHazard(g,1,rng,'patrol');
      g.setup.hazards.forEach(function(h){ h.speed*=1.16; if(h.vx)h.vx*=1.16; if(h.vy)h.vy*=1.16; });
      if(g.setup.boss){ g.setup.boss.speed=Math.min(64,g.setup.boss.speed+6); }
      if(g.win==='survive') g.surviveTime=Math.min(40,g.surviveTime+3);
      else if(g.timeLimit) g.timeLimit=Math.max(22,g.timeLimit-5);
      rec('难度提高','危险速度 +16%，时间更紧','harder'); return true;
    }
    if(id==='speed_up'){ g.player.speed=Math.min(205,Math.round(g.player.speed*1.08)); rec('移速 +8%','玩家速度提升到 '+g.player.speed,'speed_up'); return true; }
    if(id==='slow_down'){ g.player.speed=Math.max(110,Math.round(g.player.speed*0.92)); rec('移速 -8%','玩家速度降到 '+g.player.speed,'slow_down'); return true; }
    if(id==='remove_hazard'){
      if(!g.setup.hazards.length) return false;
      g.setup.hazards.pop(); rec('减少 1 个危险体','保留其余实体与布局，当前剩 '+g.setup.hazards.length+' 个','remove_hazard'); return true;
    }
    if(id==='add_hazard'){
      var n=numFromText(text)||1; if(n>3)n=3;
      addHazard(g,n,rng, /追|追兵|追踪/.test(text)?'chase':/巡逻/.test(text)?'patrol':''); rec('加 '+n+' 个危险体','轨迹='+HMOTION[g.hazardMotion]+'，原有实体不动','add_hazard'); return true;
    }
    if(id==='add_goods'){
      var ng=numFromText(text)||1; if(ng>3)ng=3; addGoods(g,ng,rng); rec('加 '+ng+' 枚星核','收集物轨迹='+GMOTION[g.goodsMotion]+'，原有布局不变','add_goods'); return true;
    }
    if(id==='remove_goods'){
      var idx=-1; for(var i=g.setup.goods.length-1;i>=0;i--){ if(!g.setup.goods[i].isCore){ idx=i; break; } }
      if(idx<0) return false; g.setup.goods.splice(idx,1); rec('减少 1 枚星核','核心与目标不变，当前剩 '+g.setup.goods.length+' 枚','remove_goods'); return true;
    }
    if(id==='add_targets'){
      if(g.win!=='clear_targets'){ addHazard(g,1,rng,'patrol'); rec('加炮台→危险体+1','当前获胜规则不是清场，炮台改为新增危险体','fallback'); return true; }
      var pos=placeSpot(g,rng,'target',80); var tt={x:pos.x,y:pos.y,r:16,hp:2,motion:'patrol',phase:rng()*6.28,speed:0.9,range:30,axis:rng()<0.5?'h':'v',dead:false,px:pos.x,py:pos.y};
      g.setup.targets.push(tt); if(g.targetMotion==='none')g.targetMotion='patrol'; rec('加 1 个目标','清场目标增加到 '+g.setup.targets.length+' 个','add_targets'); return true;
    }
    if(id==='restyle'){
      var names=PAL_DEFS.map(function(p){return p.name;}); var pi=names.indexOf(g.palette&&g.palette.name);
      var np=(pi+1)%PAL_DEFS.length; var pn=PAL_DEFS[np];
      g.palette=clone(pn); g.render=clone(g.render||{}); g.render.palette=clone(pn);
      g.bgStyle=BG_STYLES[(BG_STYLES.indexOf(g.bgStyle)+1)%BG_STYLES.length]; g.render.bgStyle=g.bgStyle;
      rec('换配色/背景','配色切换为 '+pn.name+'，背景切换为 '+g.bgStyle,'restyle'); return true;
    }
    return false;
  }
  function relax(g){
    var did=false;
    g.setup.hazards.forEach(function(h){ h.speed*=0.86; if(h.vx)h.vx*=0.86; if(h.vy)h.vy*=0.86; did=true; });
    if(g.setup.boss){ g.setup.boss.speed=Math.max(20,g.setup.boss.speed*0.78); g.setup.boss.hp=Math.max(3,g.setup.boss.hp-2); g.setup.boss.maxHp=g.setup.boss.hp; did=true; }
    if(g.fail.indexOf('hp')>=0){ g.playerHp=Math.min(9,g.playerHp+1); did=true; }
    if(g.win==='survive'){ g.surviveTime=Math.max(8,g.surviveTime-2); did=true; }
    else if(g.timeLimit){ g.timeLimit+=6; did=true; }
    return did;
  }
  function refine(src, instruction, opts){
    opts=opts||{};
    var text=String(instruction||'').trim();
    if(!src || !src.setup) return {ok:false,recognized:false,rolledBack:false,reason:'没有可续作的游戏',g:src,changes:[]};
    var ops=parseOps(text);
    if(!ops.length) return {ok:false,recognized:false,rolledBack:false,reason:'没识别出要加/改的内容；可试「加两个敌人 / 加个Boss / 加二段跳 / 简单一点 / 换个配色」',g:src,changes:[]};
    var before=clone(src); delete before.html;
    var beforeSim=null;
    if(!opts.skipBeforeSim){ try{ beforeSim=GameGrower.simulate(before); }catch(e){ beforeSim=null; } }
    var g=clone(before);
    g.history=(src.history||[]).slice();
    g.rev=(g.rev||0)+1; if(!g.seriesId) g.seriesId='S'+(g.seed>>>0).toString(36).toUpperCase();
    var rng=mulberry32((hashStr((g.seed>>>0)+'|'+g.rev+'|'+text)>>>0));
    var changes=[], unsupported=[];
    for(var i=0;i<ops.length;i++){
      var ok=false;
      try{ ok=applyOp(g,ops[i],rng,changes,text); }catch(e){ ok=false; }
      if(!ok) unsupported.push(ops[i]);
    }
    if(!changes.length){
      return {ok:false,recognized:true,rolledBack:false,reason:'这条指令在当前游戏里没有可执行的内容（例如没有对应实体可删）',g:src,changes:[],ops:ops};
    }
    reindex(g,changes,text);
    buildHtml(g);
    var sim=GameGrower.simulate(g), repairs=0;
    while(!sim.win && repairs<4){
      if(!relax(g)) break;
      repairs++; changes.push({op:'auto_repair',label:'自动修复 ×'+repairs,note:'补丁后自动玩家未通关，放宽危险/护盾/时限后重试',code:'auto_repair'});
      reindex(g,changes,text); buildHtml(g);
      sim=GameGrower.simulate(g);
    }
    if(!sim.win){
      return {ok:false,recognized:true,rolledBack:true,reason:'补丁后自动试玩未通过（'+sim.reason+'），已回退上一版',g:src,changes:[],ops:ops,sim:sim};
    }
    var preserved=prefixPreserved(before,g);
    g.history.push({rev:g.rev,instruction:text,ops:ops.join(','),changes:changes.map(function(c){return c.label;}),repairs:repairs,t:sim.t,title:g.title,mechanicKey:g.mechanicKey});
    if(g.history.length>10) g.history=g.history.slice(-10);
    buildHtml(g);
    return {ok:true,recognized:true,rolledBack:false,g:g,before:before,changes:changes,notes:changes.map(function(c){return c.label+(c.note?'：'+c.note:'');}),ops:ops,sim:sim,beforeSim:beforeSim,preserved:preserved,repaired:repairs,revision:g.rev,seriesId:g.seriesId};
  }
  function batchPrompt(i){
    var words=GameGrower.words, suffixes=['游戏','小游戏','冒险游戏'];
    var aux=['','躲开危险','收集核心','抵达终点','带核心回家','坚持住','清除目标'];
    var verbs=['做一个','来一个','生长一个','给我做',''];
    return verbs[i%verbs.length]+words[i%words.length]+' '+aux[(i*3+1)%aux.length]+suffixes[i%suffixes.length];
  }
  function poolFor(g){
    var p=['加两个敌人','加一个Boss','难度高一点','难度降低一点','时间多一点','加个护盾','加两枚星核','换个配色','加速一点','磁吸收集'];
    if(g.input==='platformer') p.push('加二段跳','加低重力');
    else p.push('加一个追击怪','加传送门');
    if(g.setup.hazards.length) p.push('去掉一个敌人');
    if(g.setup.boss) p.push('去掉Boss');
    return p;
  }
  function runContinueBatch(nGames, turns, opts){
    opts=opts||{};
    nGames=Math.max(1,Math.min(5000,Number(nGames)||2000));
    turns=Math.max(1,Math.min(10,Number(turns)||4));
    var t0=performance.now();
    var R={games:nGames,turnsPerGame:turns,chainsValid:0,initialAutoWin:0,turnsTotal:0,recognized:0,unrecognized:0,applied:0,autoWinAfter:0,rollback:0,rejectedNoop:0,crashes:0,preserved:0,preservedChecked:0,historyOK:0,uniqueInitial:0,uniqueFinal:0,initialKeys:{},finalKeys:{},opStats:{},failureSamples:[],htmlSamples:0,htmlMin:1e9,htmlMax:0,repairRounds:0,mechanicChangedChains:0};
    for(var i=0;i<nGames;i++){
      var g=null;
      try{ g=GameGrower.generate(batchPrompt(i),(700001+i*104729)>>>0); }catch(e){ R.crashes++; continue; }
      if(!g || !g.setup) continue;
      R.chainsValid++;
      R.initialKeys[g.mechanicKey]=1;
      var initKey=g.mechanicKey, hist0=(g.history||[]).length;
      var sim0=null;
      try{ sim0=GameGrower.simulate(g); if(sim0.win)R.initialAutoWin++; }catch(e){ R.crashes++; continue; }
      var state=g, okCount=0;
      for(var t=0;t<turns;t++){
        var pool=poolFor(state), instr=pool[(i*5+t*7)%pool.length];
        var res;
        R.turnsTotal++;
        try{ res=refine(state,instr,{skipBeforeSim:true}); }
        catch(e){ R.crashes++; R.failureSamples.length<20 && R.failureSamples.push({phase:'exception',game:i,turn:t+1,instruction:instr,reason:String(e&&e.message||e),title:state.title,input:state.input,win:state.win}); continue; }
        var key=res.ops&&res.ops.length?res.ops.join('+'):'unrecognized';
        if(!R.opStats[key])R.opStats[key]={tried:0,applied:0,rollback:0,rejected:0};
        R.opStats[key].tried++;
        if(!res.recognized){ R.unrecognized++; R.opStats[key].rejected++; }
        else {
          R.recognized++;
          if(res.ok){
            R.applied++; okCount++; R.opStats[key].applied++;
            if(res.sim&&res.sim.win)R.autoWinAfter++;
            if(res.repaired){ R.repairRounds+=res.repaired; }
            R.preservedChecked++; if(res.preserved)R.preserved++;
            if(okCount===1){ R.htmlSamples++; R.htmlMin=Math.min(R.htmlMin,res.g.html.length); R.htmlMax=Math.max(R.htmlMax,res.g.html.length); }
            state=res.g;
          } else {
            if(res.rolledBack){ R.rollback++; R.opStats[key].rollback++; }
            else { R.rejectedNoop++; R.opStats[key].rejected++; }
            if(R.failureSamples.length<20) R.failureSamples.push({game:i+1,turn:t+1,instruction:instr,reason:res.reason,title:state.title,input:state.input,win:state.win,rolledBack:!!res.rolledBack});
          }
        }
      }
      if(state.mechanicKey!==initKey) R.mechanicChangedChains++;
      if((state.history||[]).length===hist0+okCount) R.historyOK++;
      R.finalKeys[state.mechanicKey]=1;
    }
    R.uniqueInitial=Object.keys(R.initialKeys).length; R.uniqueFinal=Object.keys(R.finalKeys).length;
    R.autoWinRate=Number((R.autoWinAfter/Math.max(1,R.applied)*100).toFixed(2));
    R.appliedRate=Number((R.applied/Math.max(1,R.turnsTotal)*100).toFixed(2));
    R.preservedRate=R.preservedChecked?Number((R.preserved/R.preservedChecked*100).toFixed(2)):0;
    R.elapsedMs=Math.round(performance.now()-t0);
    R.avgMs=R.turnsTotal?Number((R.elapsedMs/R.turnsTotal).toFixed(3)):0;
    R.pass=!!(R.chainsValid===nGames && R.crashes===0 && R.historyOK===R.chainsValid && R.preserved===R.preservedChecked && R.autoWinAfter===R.applied && R.applied>0);
    R.scope='真实生成+对话式补丁+自动玩家逐版试玩；共 '+nGames+' 款 × '+turns+' 轮 = '+R.turnsTotal+' 次续作指令，不是上亿/千亿次';
    R.version='5.72';
    delete R.initialKeys; delete R.finalKeys;
    return R;
  }
  function extractGenome(html){
    var m=String(html||'').match(/window\.__GENOME__=(\{[\s\S]*?\});function esc\(s\)/);
    if(!m) return null;
    try{ return JSON.parse(m[1]); }catch(e){ return null; }
  }
  return { version:'5.72', refine:refine, parseOps:parseOps, applyInstruction:function(g,text){ return refine(g,text,{skipBeforeSim:true}); }, runContinueBatch:runContinueBatch, selfTest:function(){return runContinueBatch(2000,4);}, extractGenome:extractGenome, poolFor:poolFor, _ops:OPS };
})();

/* ===== v5.72 Creator UI：试玩窗口内“继续说一句”续作 + 8000轮真实测试入口 ===== */
(function(){
  if(typeof window==='undefined' || typeof document==='undefined') return;
  function escH(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); }
  function ensureStyle(){
    if(document.getElementById('elbrus-v572-style')) return;
    var st=document.createElement('style'); st.id='elbrus-v572-style';
    st.textContent=''+
      '#grow-refine-box{border:1px solid #555;background:#101010;padding:7px 9px;display:flex;flex-direction:column;gap:5px;font-family:var(--mono),ui-monospace,monospace}'+
      '#grow-refine-head{display:flex;justify-content:space-between;gap:8px;font-size:11px;color:#ddd}'+
      '#grow-refine-head b{color:#fff}#grow-refine-rev{color:#9fd3ff}'+
      '#grow-refine-row{display:flex;gap:6px;align-items:center}'+
      '#grow-refine-input{flex:1;min-width:100px;background:#080808!important;color:#eee!important;border:1px solid #555!important;padding:6px 8px;font:12px var(--mono),monospace;outline:none}'+
      '#grow-refine-go{background:#dcdcdc!important;color:#111!important;border:1px solid #dcdcdc!important;font-weight:700;padding:6px 12px;cursor:pointer;font-family:var(--mono),monospace}'+
      '#grow-refine-chips{display:flex;gap:4px;flex-wrap:wrap}'+
      '#grow-refine-chips button{background:#191919!important;color:#ddd!important;border:1px solid #444!important;padding:3px 7px!important;font:10px var(--mono),monospace!important;cursor:pointer}'+
      '#grow-refine-chips button:hover{border-color:#aaa!important;color:#fff!important}'+
      '#grow-refine-status{font-size:10px;color:#b8c4d6;line-height:1.5;white-space:pre-wrap;max-height:48px;overflow:auto}'+
      '#grow-continue-box{margin-top:7px;border-top:1px dashed #3d3d3d;padding-top:7px}'+
      '#grow-continue-report{max-height:165px;overflow:auto;border:1px dashed #3a3a3a;padding:7px 9px;line-height:1.7;margin-top:6px}';
    document.head.appendChild(st);
  }
  function chip(label, text){ return '<button type="button" data-refine="'+escH(text)+'">'+escH(label)+'</button>'; }
  function attach(info){
    ensureStyle();
    var g=GameRefiner.extractGenome(info&&info.html);
    if(!g || !g.setup) return;
    window.__GROWER_ACTIVE__=g;
    var modal=document.getElementById('modal-creator-run'); var stage=document.getElementById('creator-run-stage'); if(!modal||!stage) return;
    var box=document.getElementById('grow-refine-box'); if(box) box.remove();
    var works=[]; try{ works=Creator.getWorks?Creator.getWorks():[]; }catch(_){}
    var matched=null; for(var wi=0;wi<works.length;wi++){ if(works[wi] && works[wi].title===g.title){ matched=works[wi]; break; } }
    var wid=window.__GROWER_PENDING_WORK_ID__ || (matched&&matched.id) || (works[0]&&works[0].id) || '';
    if(window.__GROWER_PENDING_WORK_ID__) window.__GROWER_PENDING_WORK_ID__='';
    window.__GROWER_WORK_ID__=wid;
    box=document.createElement('div'); box.id='grow-refine-box';
    var chips= chip('加敌人','加两个敌人')+chip('加Boss','加一个Boss')+chip(g.input==='platformer'?'二段跳':'护盾+1',g.input==='platformer'?'加二段跳':'加个护盾')+chip('磁吸','磁吸收集')+chip('难一点','难度高一点')+chip('简单一点','难度降低一点')+chip('换配色','换个配色');
    var grev=g.rev||0;
    box.innerHTML='<div id="grow-refine-head"><span><b>继续完善</b> · 固定这一款接着改 <span id="grow-refine-rev">R'+grev+'</span> · '+escH(g.title)+'</span><span>版本链 '+((g.history&&g.history.length)||0)+' 次续作</span></div>'+
      '<div id="grow-refine-row"><input id="grow-refine-input" maxlength="100" placeholder="继续说一句：加两个敌人 / 加个Boss / 加二段跳 / 难度低一点 / 换个配色"><button type="button" id="grow-refine-go">续作并试玩</button></div>'+
      '<div id="grow-refine-chips">'+chips+'</div>'+
      '<div id="grow-refine-status">每句只改你提到的部分；补丁后自动玩家先试玩，未通过自动修复或回退，不会把上一版改坏。</div>';
    stage.parentNode.insertBefore(box,stage);
    var input=document.getElementById('grow-refine-input'), go=document.getElementById('grow-refine-go'), st=document.getElementById('grow-refine-status');
    function apply(){
      var text=(input&&input.value||'').trim(); if(!text){ if(st)st.textContent='先说一句要怎么改，例如「加个Boss」。'; return; }
      if(go) go.disabled=true; if(st) st.textContent='正在解析补丁并让自动玩家试玩…';
      setTimeout(function(){
        try{
          var cur=window.__GROWER_ACTIVE__; var res=GameRefiner.refine(cur,text);
          window.__GROWER_LAST_REFINE__=res;
          if(res.ok){
            window.__GROWER_ACTIVE__=res.g; window.__GROWER_LAST_GEN__=res.g;
            if(addLog)try{ addLog('sys','GROWER REFINE R'+res.revision+' "'+text+'" -> '+res.changes.map(function(c){return c.code;}).join('+')+' autoWin t='+res.sim.t); }catch(_){}
            var infoG={name:res.g.title,desc:res.g.desc+' · 第 R'+(res.g.rev||0)+' 版 · 续作：'+text+(res.repaired?' · 自动修复×'+res.repaired:''),mode:'无模板生长',size:String(res.g.html.length),html:res.g.html};
            window.__GROWER_PENDING_WORK_ID__=window.__GROWER_WORK_ID__||wid;
            window.__GROWER_AFTER_OPEN_MSG__='已续作 → R'+res.revision+'：'+res.notes.join('；')+(res.repaired?'（自动修复×'+res.repaired+'）':'')+' · 自动试玩通过 '+res.sim.t+'s';
            try{ Creator.closeRunModal(); }catch(_){}
            Creator.openGamePreview(infoG,{workId:window.__GROWER_PENDING_WORK_ID__});
          } else {
            if(st) st.textContent='未采纳：'+res.reason+'。当前仍是 R'+(cur.rev||0)+'，没有改坏。';
            if(go) go.disabled=false;
          }
        }catch(e){ if(st)st.textContent='续作失败：'+((e&&e.message)||e); if(go)go.disabled=false; }
      },30);
    }
    if(go) go.addEventListener('click',apply);
    if(input) input.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); apply(); } });
    Array.prototype.forEach.call(box.querySelectorAll('button[data-refine]'),function(b){ b.addEventListener('click',function(){ if(input)input.value=b.getAttribute('data-refine'); apply(); }); });
    if(window.__GROWER_AFTER_OPEN_MSG__ && st){ st.textContent=window.__GROWER_AFTER_OPEN_MSG__; window.__GROWER_AFTER_OPEN_MSG__=''; }
  }
  function hookPreview(){
    try{
      if(!window.Creator || typeof Creator.openGamePreview!=='function' || Creator.__v572Hook) return;
      Creator.__v572Hook=true; var orig=Creator.openGamePreview;
      Creator.openGamePreview=function(info,opts){
        var r=orig.apply(this,arguments);
        setTimeout(function(){ try{ attach(info); }catch(e){} },40);
        return r;
      };
    }catch(_){}
  }
  function ensureContinueUI(){
    try{
      var growPane=document.querySelector('.c-pane[data-pane="grow"]'); var rep=document.getElementById('grow-report');
      if(!growPane||!rep||document.getElementById('grow-continue-box')) return;
      var box=document.createElement('div'); box.id='grow-continue-box';
      box.innerHTML='<div class="hint" style="line-height:1.65;margin-bottom:5px"><b>对话式续作（v5.72）</b>：生成一款后，在试玩窗里继续说「加两个敌人 / 加个Boss / 加二段跳 / 难度低一点 / 换个配色」，会固定同一款游戏打补丁继续长；每轮自动试玩验收，失败回退。</div>'+
        '<div class="c-row"><button type="button" id="grow-continue-batch">真实先测 2000 款 × 4 轮续作</button><span id="grow-continue-status" class="hint">待测试（共 8000 次续作指令）</span></div>'+
        '<div id="grow-continue-report" class="hint">还没有续作测试。点按钮会真实生成 2000 款初始游戏，每款连续下 4 条续作指令并逐版自动试玩，公开补丁应用率、自动通过率、回退与失败样本；不是模拟数据。</div>';
      rep.parentNode.insertBefore(box,rep.nextSibling);
      var btn=document.getElementById('grow-continue-batch');
      btn.addEventListener('click',function(){
        if(btn.disabled)return; btn.disabled=true;
        var st=document.getElementById('grow-continue-status'), out=document.getElementById('grow-continue-report');
        if(st)st.textContent='正在真实生成 2000 款并跑 8000 次续作…'; if(out)out.textContent='运行中：2000 款初始游戏 × 4 轮续作，每轮自动玩家试玩验收，请稍候…';
        setTimeout(function(){
          try{
            var r=GameRefiner.runContinueBatch(2000,4); window.__GROWER_LAST_REFINE_REPORT__=r;
            if(st)st.textContent='完成：'+r.applied+'/'+r.turnsTotal+' 补丁生效并自动通关 · 用时 '+(r.elapsedMs/1000).toFixed(2)+'s';
            var lines=[];
            lines.push('<b>真实对话式续作测试：'+r.chainsValid+' 款 × '+r.turnsPerGame+' 轮 = '+r.turnsTotal+' 条续作指令</b>');
            lines.push('补丁生效并自动通关：<b>'+r.applied+'/'+r.turnsTotal+'（'+r.appliedRate+'%）</b> · 自动试玩通过率 <b>'+r.autoWinRate+'%</b> · 回退 '+r.rollback+' · 无内容可改 '+r.rejectedNoop+' · 未识别 '+r.unrecognized+' · 崩溃 '+r.crashes);
            lines.push('未受影响的原有布局/操作/胜利条件保持：<b>'+r.preserved+'/'+r.preservedChecked+'（'+r.preservedRate+'%）</b> · 版本链记录正确 '+r.historyOK+'/'+r.chainsValid+' · 至少改动过机制的链 '+r.mechanicChangedChains+'/'+r.chainsValid);
            lines.push('初始 2000 款机制唯一 '+r.uniqueInitial+' · 4 轮续作后最终机制唯一 '+r.uniqueFinal+' · 自动修复放宽 '+r.repairRounds+' 次 · 平均 '+r.avgMs+'ms/轮 · 用时 '+r.elapsedMs+'ms');
            lines.push('范围：'+r.scope);
            if(r.failureSamples&&r.failureSamples.length){
              lines.push('<br><b>失败/回退样本（如实公开）：</b>');
              for(var i=0;i<Math.min(5,r.failureSamples.length);i++){ var f=r.failureSamples[i]; lines.push('· 局'+f.game+' 第'+f.turn+'轮「'+escH(f.instruction)+'」→ '+escH(f.reason)+' ['+escH(f.title)+']'); }
            } else { lines.push('本轮 8000 条续作没有需要公开的失败样本（未识别/无内容/回退均为 0）。'); }
            if(out)out.innerHTML=lines.join('<br>');
          }catch(e){ if(st)st.textContent='续作测试失败：'+((e&&e.message)||e); if(out)out.textContent='续作测试失败：'+((e&&e.message)||e); }
          btn.disabled=false;
        },40);
      });
    }catch(_){}
  }
  function watchPreview(){
    try{
      var modal=document.getElementById('modal-creator-run'); if(!modal || modal.hidden) return;
      if(document.getElementById('grow-refine-box')) return;
      var f=document.getElementById('creator-game-frame'); if(!f) return;
      var html=f.srcdoc || f.getAttribute('srcdoc') || ''; if(!html) return;
      if(html.indexOf('ELBRUS_ATOM_ENGINE')<0) return;
      attach({html:html});
    }catch(_){}
  }
  function boot(){
    hookPreview();
    var n=0,tm=setInterval(function(){ try{ hookPreview(); ensureContinueUI(); }catch(_){} if(document.getElementById('grow-continue-box')||++n>25) clearInterval(tm); },350);
    try{ hookPreview(); ensureContinueUI(); }catch(_){}
    setInterval(function(){ try{ watchPreview(); }catch(_){} },350);
  }
  if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',boot); else boot();
})();
