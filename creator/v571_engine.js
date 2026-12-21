/* ===== v5.71 原子规则引擎：不是玩法模板，只提供世界/实体/规则/输入/渲染原子 ===== */
function ELBRUS_ATOM_ENGINE(G, opts){
  opts = opts || {};
  var HEADLESS = !!opts.headless;
  var W = 960, H = 540, DT = 1/60;
  var B0 = G.setup.bounds, groundY0 = B0.y + B0.h - 12;
  var MODS = {}; (G.modifiers || []).forEach(function(m){ MODS[m] = true; });
  var st = null;
  function clamp(v,a,b){ return v<a?a:(v>b?b:v); }
  function wcoord(v,min,max){ var span=max-min; if(span<=0)return min; v=(v-min)%span; if(v<0)v+=span; return min+v; }
  function dist(a,b){ var dx=a.x-b.x, dy=a.y-b.y; return Math.sqrt(dx*dx+dy*dy); }
  function initState(){
    var S = G.setup;
    var p = { x:S.player.x, y:S.player.y, r:11, vx:0, vy:0, ang:S.player.ang||0, rad:S.player.rad||140, hp:(G.fail||[]).indexOf('hp')>=0?(G.playerHp||3):999, inv:0, grounded:true, jumps:0, portalCd:0, fireCd:0 };
    var goods = (S.goods||[]).map(function(g){ var o={}; for(var k in g)o[k]=g[k]; o.got=false; o.ox=0; o.oy=0; o.px=o.x; o.py=o.y; return o; });
    var hazards = (S.hazards||[]).map(function(h){ var o={}; for(var k in h)o[k]=h[k]; o.ox=o.x; o.oy=o.y; o.px=o.x; o.py=o.y; o.cr=o.r; return o; });
    var targets = (S.targets||[]).map(function(t){ var o={}; for(var k in t)o[k]=t[k]; o.dead=false; o.px=o.x; o.py=o.y; return o; });
    var portals = (S.portals||[]).map(function(q){ return {x:q.x,y:q.y}; });
    var boss = S.boss ? {x:S.boss.x,y:S.boss.y,r:S.boss.r||26,hp:S.boss.hp||7,maxHp:S.boss.hp||7,dead:false,px:S.boss.x,py:S.boss.y,ox:S.boss.x,oy:S.boss.y,speed:S.boss.speed||34,phase:S.boss.phase||0,required:S.boss.required!==false,touchCd:0} : null;
    return { t:0, over:false, win:false, reason:'', score:0, carrying:false, player:p, goods:goods, hazards:hazards, targets:targets, boss:boss, exit:S.exit?{x:S.exit.x,y:S.exit.y,r:S.exit.r||22}:null, portals:portals, bullets:[], timePenalty:0, hits:0, steps:0, inset:0 };
  }
  st = initState();
  function boundsNow(){
    if(!MODS.shrink) return B0;
    var ins = Math.min(55, st.t*3.0);
    return { x:B0.x+ins, y:B0.y+ins*0.45, w:B0.w-ins*2, h:B0.h-ins*0.45 };
  }
  function applyBounds(o,isPlayer,rad){
    var B = boundsNow(), r = rad || o.r || 11;
    if(MODS.wrap){
      if(o.x < B.x-r) o.x += B.w; else if(o.x > B.x+B.w+r) o.x -= B.w;
      if(o.y < B.y-r) o.y += B.h; else if(o.y > B.y+B.h+r) o.y -= B.h;
      return;
    }
    if(isPlayer && MODS.bounce){
      if(o.x < B.x+r){ o.x=B.x+r; if(o.vx<0)o.vx=-o.vx*0.72; }
      if(o.x > B.x+B.w-r){ o.x=B.x+B.w-r; if(o.vx>0)o.vx=-o.vx*0.72; }
      if(o.y < B.y+r){ o.y=B.y+r; if(o.vy<0)o.vy=-o.vy*0.72; }
      if(o.y > B.y+B.h-r){ o.y=B.y+B.h-r; if(o.vy>0)o.vy=-o.vy*0.72; }
      return;
    }
    if(o.x < B.x+r){ o.x=B.x+r; if(isPlayer && o.vx<0)o.vx=0; }
    if(o.x > B.x+B.w-r){ o.x=B.x+B.w-r; if(isPlayer && o.vx>0)o.vx=0; }
    if(o.y < B.y+r){ o.y=B.y+r; if(isPlayer && o.vy<0)o.vy=0; }
    if(o.y > B.y+B.h-r){ o.y=B.y+B.h-r; if(isPlayer && o.vy>0)o.vy=0; }
  }
  function updatePlayer(inp){
    var p=st.player, B=boundsNow(), mode=G.input, speed=G.player.speed||155;
    var L=!!inp.left,R=!!inp.right,U=!!inp.up,D=!!inp.down,A=!!inp.action;
    var dx=(R?1:0)-(L?1:0), dy=(D?1:0)-(U?1:0);
    if(p.inv>0)p.inv-=DT; if(p.portalCd>0)p.portalCd-=DT;
    if(mode==='platformer'){
      var g=1600*(MODS.lowgrav?0.55:1), jv=560*(MODS.lowgrav?0.86:1);
      p.vx += dx*speed*10*DT; p.vx=clamp(p.vx,-speed,speed); if(!dx)p.vx*=0.84;
      if(MODS.wind)p.vx += Math.sin(st.t*1.15+G.seed)*58*DT;
      if(A && (p.grounded || (MODS.doublejump && p.jumps<2))){ if(p.grounded)p.jumps=1; else p.jumps++; p.vy=-jv; p.grounded=false; }
      p.vy += g*DT; p.x += p.vx*DT; p.y += p.vy*DT;
      p.x=clamp(p.x,B.x+p.r,B.x+B.w-p.r);
      if(p.y>=groundY0-p.r){ p.y=groundY0-p.r; p.vy=0; p.grounded=true; p.jumps=0; } else p.grounded=false;
      p.ang = 0;
    } else if(mode==='orbit'){
      var cx=B.x+B.w/2, cy=B.y+B.h/2;
      if(L||R)p.ang += (R?1:-1)*1.78*DT;
      if(U)p.rad += 82*DT; if(D)p.rad -= 82*DT;
      p.rad=clamp(p.rad,75,Math.min(B.w,B.h)/2-34);
      p.x=cx+Math.cos(p.ang)*p.rad; p.y=cy+Math.sin(p.ang)*p.rad*0.82; p.vx=0; p.vy=0;
    } else if(mode==='paddle'){
      p.x += dx*speed*DT; p.x=clamp(p.x,B.x+p.r,B.x+B.w-p.r);
      p.y=B.y+B.h-26; p.vx=dx*speed; p.vy=0;
    } else {
      if(mode==='pointer' && inp.px!=null){ var ax=inp.px-p.x, ay=inp.py-p.y, dd=Math.sqrt(ax*ax+ay*ay)||1; if(dd>3){ dx=ax/dd; dy=ay/dd; } else { dx=0; dy=0; } }
      if(mode==='dir4'){ if(Math.abs(dx)>=Math.abs(dy))dy=0; else dx=0; }
      var acc=mode==='drift'?4.4:12.5, drag=mode==='drift'?0.986:0.82;
      p.vx += dx*speed*acc*DT; p.vy += dy*speed*acc*DT;
      if(!dx)p.vx*=drag; if(!dy)p.vy*=drag;
      if(MODS.wind){ p.vx += Math.sin(st.t*1.15+G.seed)*55*DT; p.vy += Math.cos(st.t*0.85+G.seed)*28*DT; }
      var sp=Math.sqrt(p.vx*p.vx+p.vy*p.vy), maxs=speed*(mode==='drift'?1.32:1.08); if(sp>maxs){ p.vx*=maxs/sp; p.vy*=maxs/sp; }
      p.x += p.vx*DT; p.y += p.vy*DT;
      applyBounds(p,true,p.r);
    }
    if(MODS.portal && mode!=='platformer' && mode!=='orbit' && st.portals.length===2 && p.portalCd<=0){
      for(var i=0;i<2;i++){ if(dist(p,st.portals[i])<20){ var o=st.portals[1-i]; p.x=o.x; p.y=o.y; p.vx=0; p.vy=0; p.portalCd=1.6; break; } }
    }
  }
  function updateGoods(){
    var p=st.player, B=boundsNow(), t=st.t, mo=G.goodsMotion;
    for(var i=0;i<st.goods.length;i++){
      var g=st.goods[i]; if(g.got)continue;
      var nx=g.x, ny=g.y;
      if(mo==='bob'){ ny = g.y + Math.sin(t*2.5+(g.phase||0))*10; }
      else if(mo==='drift'){ nx = wcoord(g.x + Math.cos(g.ang||0)*(g.speed||24)*t, B.x+14, B.x+B.w-14); ny = wcoord(g.y + Math.sin(g.ang||0)*(g.speed||24)*t, B.y+14, B.y+B.h-14); }
      else if(mo==='orbit'){ nx = g.x + Math.cos(t*(g.speed||1.2)+(g.phase||0))*(g.range||34); ny = g.y + Math.sin(t*(g.speed||1.2)+(g.phase||0))*(g.range||34)*0.8; }
      else if(mo==='patrol'){ if(g.axis==='v') ny = g.y + Math.sin(t*(g.speed||1.2)+(g.phase||0))*(g.range||32); else nx = g.x + Math.sin(t*(g.speed||1.2)+(g.phase||0))*(g.range||32); }
      else if(mo==='fall'){ ny = B.y + wcoord(g.y-B.y + (g.speed||58)*t, 0, B.h); nx = g.x + Math.sin(t*1.3+(g.phase||0))*14; }
      if(MODS.magnet){ var d0=Math.sqrt((p.x-nx)*(p.x-nx)+(p.y-ny)*(p.y-ny)); if(d0<150 && d0>1){ var pull=(150-d0)/150*240*DT; g.ox += (p.x-nx)/d0*pull; g.oy += (p.y-ny)/d0*pull; } }
      nx=clamp(nx+g.ox, B.x+12, B.x+B.w-12); ny=clamp(ny+g.oy, B.y+12, B.y+B.h-12);
      g.px=nx; g.py=ny;
      var rr=p.r+(g.r||12)+4;
      if((p.x-nx)*(p.x-nx)+(p.y-ny)*(p.y-ny) < rr*rr){ g.got=true; st.score+=(g.val||1); if(g.isCore)st.carrying=true; }
    }
  }
  function updateHazards(){
    var p=st.player, B=boundsNow(), t=st.t, mo=G.hazardMotion;
    for(var i=0;i<st.hazards.length;i++){
      var h=st.hazards[i]; var nx=h.ox, ny=h.oy;
      if(mo==='patrol'){ if(h.axis==='v') ny=h.oy+Math.sin(t*(h.speed||1.1)+(h.phase||0))*(h.range||55); else nx=h.ox+Math.sin(t*(h.speed||1.1)+(h.phase||0))*(h.range||55); }
      else if(mo==='chase'){ var dx=p.x-h.ox, dy=p.y-h.oy, dd=Math.sqrt(dx*dx+dy*dy)||1; var cs=h.speed||50; h.ox+=dx/dd*cs*DT; h.oy+=dy/dd*cs*DT; if(G.input==='platformer')h.oy=h.y; nx=h.ox; ny=h.oy; }
      else if(mo==='orbit'){ nx=h.x+Math.cos(t*(h.speed||0.8)+(h.phase||0))*(h.range||80); ny=h.y+Math.sin(t*(h.speed||0.8)+(h.phase||0))*(h.range||80)*0.8; }
      else if(mo==='drift' || mo==='bounce'){ h.ox+=h.vx*DT; h.oy+=h.vy*DT; if(h.ox<B.x+14||h.ox>B.x+B.w-14){ h.vx*=-1; h.ox=clamp(h.ox,B.x+14,B.x+B.w-14); } if(h.oy<B.y+14||h.oy>B.y+B.h-14){ h.vy*=-1; h.oy=clamp(h.oy,B.y+14,B.y+B.h-14); } nx=h.ox; ny=h.oy; }
      else if(mo==='pulse'){ nx=h.x; ny=h.y; }
      else { nx=h.ox; ny=h.oy; }
      h.px=clamp(nx,B.x+10,B.x+B.w-10); h.py=clamp(ny,B.y+10,B.y+B.h-10);
      var rr=h.r + (mo==='pulse'?Math.sin(t*3+(h.phase||0))*7:0); h.cr=Math.max(7,rr);
      var pr=p.r+h.cr+2;
      if((p.x-h.px)*(p.x-h.px)+(p.y-h.py)*(p.y-h.py) < pr*pr){
        if(p.inv<=0){
          st.hits++; p.inv=1.2;
          var ax=p.x-h.px, ay=p.y-h.py, ad=Math.sqrt(ax*ax+ay*ay)||1;
          p.vx=(ax/ad)*230; p.vy=(ay/ad)*230;
          if(G.input==='platformer'){ p.vy=-250; p.grounded=false; }
          if((G.fail||[]).indexOf('hp')>=0) p.hp--;
          else if((G.fail||[]).indexOf('time')>=0) st.timePenalty += 1.2;
        }
      }
    }
  }
  function updateTargets(inp){
    var p=st.player, B=boundsNow(), t=st.t;
    if(st.boss && !st.boss.dead){
      var bs=st.boss, bdx=p.x-bs.ox, bdy=p.y-bs.oy, bdd=Math.sqrt(bdx*bdx+bdy*bdy)||1;
      bs.ox += bdx/bdd*bs.speed*DT; bs.oy += bdy/bdd*bs.speed*DT;
      if(G.input==='platformer') bs.oy = Math.min(B.y+B.h-bs.r-8, Math.max(B.y+bs.r+8, bs.oy));
      bs.px=clamp(bs.ox,B.x+bs.r+4,B.x+B.w-bs.r-4); bs.py=clamp(bs.oy,B.y+bs.r+4,B.y+B.h-bs.r-4);
      if(bs.touchCd>0)bs.touchCd-=DT;
      var bp=bs.r+p.r-6;
      if((p.x-bs.px)*(p.x-bs.px)+(p.y-bs.py)*(p.y-bs.py)<bp*bp && p.inv<=0 && bs.touchCd<=0){
        bs.touchCd=0.35; st.hits++; p.inv=1.2;
        var bax=p.x-bs.px, bay=p.y-bs.py, bad=Math.sqrt(bax*bax+bay*bay)||1;
        p.vx=(bax/bad)*260; p.vy=(bay/bad)*260; if(G.input==='platformer'){p.vy=-280;p.grounded=false;}
        if((G.fail||[]).indexOf('hp')>=0)p.hp--; else if((G.fail||[]).indexOf('time')>=0)st.timePenalty+=1.5;
      }
    }
    for(var i=0;i<st.targets.length;i++){
      var tg=st.targets[i]; if(tg.dead){ tg.px=tg.x; tg.py=tg.y; continue; }
      var nx=tg.x, ny=tg.y;
      if(tg.motion==='patrol'){ if(tg.axis==='v') ny=tg.y+Math.sin(t*(tg.speed||1.2)+(tg.phase||0))*(tg.range||45); else nx=tg.x+Math.sin(t*(tg.speed||1.2)+(tg.phase||0))*(tg.range||45); }
      else if(tg.motion==='orbit'){ nx=tg.x+Math.cos(t*(tg.speed||1)+(tg.phase||0))*(tg.range||35); ny=tg.y+Math.sin(t*(tg.speed||1)+(tg.phase||0))*(tg.range||35)*0.8; }
      tg.px=clamp(nx,B.x+12,B.x+B.w-12); tg.py=clamp(ny,B.y+12,B.y+B.h-12);
    }
    if(st.targets.length || (st.boss && !st.boss.dead)){
      if(p.fireCd>0)p.fireCd-=DT;
      if(inp.action && p.fireCd<=0){
        var near=null,nd=1e9;
        for(var j=0;j<st.targets.length;j++){ var q=st.targets[j]; if(q.dead)continue; var d=Math.sqrt((q.px-p.x)*(q.px-p.x)+(q.py-p.y)*(q.py-p.y)); if(d<nd){nd=d;near=q;} }
        if(st.boss && !st.boss.dead){ var bd2=Math.sqrt((st.boss.px-p.x)*(st.boss.px-p.x)+(st.boss.py-p.y)*(st.boss.py-p.y)); if(bd2<nd){nd=bd2;near={px:st.boss.px,py:st.boss.py};} }
        if(near){ var a=Math.atan2(near.py-p.y,near.px-p.x); st.bullets.push({x:p.x,y:p.y,vx:Math.cos(a)*430,vy:Math.sin(a)*430,life:2.4}); p.fireCd=0.36; }
      }
    }
    for(var b=0;b<st.bullets.length;b++){
      var bu=st.bullets[b]; bu.x+=bu.vx*DT; bu.y+=bu.vy*DT; bu.life-=DT;
      for(var k=0;k<st.targets.length;k++){ var tg2=st.targets[k]; if(tg2.dead||bu.dead)continue; if(Math.hypot(bu.x-tg2.px,bu.y-tg2.py)<tg2.r+5){ tg2.hp--; bu.dead=true; if(tg2.hp<=0)tg2.dead=true; } }
      if(st.boss && !st.boss.dead && !bu.dead && Math.hypot(bu.x-st.boss.px,bu.y-st.boss.py)<st.boss.r+7){ st.boss.hp--; bu.dead=true; if(st.boss.hp<=0)st.boss.dead=true; }
    }
    st.bullets=st.bullets.filter(function(bu){ return !bu.dead && bu.life>0 && bu.x>B.x-60 && bu.x<B.x+B.w+60 && bu.y>B.y-60 && bu.y<B.y+B.h+60; });
  }
  function finish(win,reason){ if(!st.over){ st.over=true; st.win=!!win; st.reason=reason||''; } }
  function checkEnd(){
    var p=st.player, t=st.t;
    var bossGate = !(st.boss && st.boss.required && !st.boss.dead);
    if((G.fail||[]).indexOf('hp')>=0 && p.hp<=0){ finish(false,'护盾耗尽'); return; }
    if(G.win==='survive'){ if(t>=(G.surviveTime||15) && bossGate) finish(true,'坚持 '+Number(G.surviveTime||15).toFixed(0)+' 秒'); return; }
    if((G.fail||[]).indexOf('time')>=0){ var lim=(G.timeLimit||45)-st.timePenalty; if(t>lim){ finish(false,'超时'); return; } }
    if(!bossGate) return;
    if(G.win==='collect_all'){ if(st.goods.length && st.goods.every(function(g){return g.got;})) finish(true,'全部收集'); }
    else if(G.win==='score_goal'){ if(st.score>=(G.scoreTarget||1)) finish(true,'达到目标分数'); }
    else if(G.win==='reach_exit'){ if(st.exit && Math.hypot(p.x-st.exit.x,p.y-st.exit.y)<p.r+st.exit.r) finish(true,'抵达终点'); }
    else if(G.win==='deliver'){ if(st.carrying && st.exit && Math.hypot(p.x-st.exit.x,p.y-st.exit.y)<p.r+st.exit.r) finish(true,'送达终点'); }
    else if(G.win==='clear_targets'){ if(st.targets.length && st.targets.every(function(tg){return tg.dead;})) finish(true,'目标清除'); }
  }
  function step(inp){
    inp=inp||{};
    if(st.over)return st;
    st.steps++; st.t+=DT;
    // Keep r dynamic for pulse hazard (recomputed below)
    updatePlayer(inp);
    updateGoods();
    updateHazards();
    updateTargets(inp);
    checkEnd();
    return st;
  }
  function bot(){
    var p=st.player, mode=G.input, t=st.t, B=boundsNow();
    var inp={left:false,right:false,up:false,down:false,action:false,px:null,py:null};
    var target=null, vx=0, vy=0, i, h, ax, ay, hd;
    var bossAlive=!!(st.boss && !st.boss.dead);
    if(G.win==='collect_all'||G.win==='score_goal'){
      var best=null,bd=1e9;
      for(i=0;i<st.goods.length;i++){ var g=st.goods[i]; if(g.got)continue; var d=Math.hypot((g.px||g.x)-p.x,(g.py||g.y)-p.y); if(d<bd){bd=d;best=g;} }
      if(best) target={x:best.px||best.x,y:best.py||best.y};
    } else if(G.win==='reach_exit'){ if(st.exit)target={x:st.exit.x,y:st.exit.y}; }
    else if(G.win==='deliver'){ if(st.carrying && st.exit)target={x:st.exit.x,y:st.exit.y}; else { for(i=0;i<st.goods.length;i++){ var c=st.goods[i]; if(c.isCore && !c.got){ target={x:c.px||c.x,y:c.py||c.y}; break; } } } }
    if(target){
      var dx=target.x-p.x, dy=target.y-p.y, dd=Math.sqrt(dx*dx+dy*dy)||1; vx=dx/dd; vy=dy/dd;
    } else if(G.win==='survive'){
      var cx=B.x+B.w/2, cy=B.y+B.h/2, ang=Math.atan2(p.y-cy,p.x-cx)+0.95, tx=cx+Math.cos(ang)*160, ty=cy+Math.sin(ang)*160;
      var sdx=tx-p.x, sdy=ty-p.y, sd=Math.sqrt(sdx*sdx+sdy*sdy)||1; vx=sdx/sd; vy=sdy/sd;
    } else {
      var cx2=B.x+B.w/2, cy2=B.y+B.h/2, ang2=Math.atan2(p.y-cy2,p.x-cx2)+0.65, tx2=cx2+Math.cos(ang2)*150, ty2=cy2+Math.sin(ang2)*150;
      var ndx=tx2-p.x, ndy=ty2-p.y, ndd=Math.sqrt(ndx*ndx+ndy*ndy)||1; if(ndd>12){vx=ndx/ndd;vy=ndy/ndd;}
    }
    if(G.win==='clear_targets') inp.action=true;
    // boss repulsion (keep distance while shooting)
    if(st.boss && !st.boss.dead){ var bs=st.boss; var bx=p.x-bs.px, by=p.y-bs.py, bd=Math.sqrt(bx*bx+by*by)||1; if(bd<118){ var bw=(118-bd)/118*2.0; vx+=bx/bd*bw; vy+=by/bd*bw; } }
    // hazard repulsion
    for(i=0;i<st.hazards.length;i++){
      h=st.hazards[i]; var hx=(h.px!=null?h.px:h.x), hy=(h.py!=null?h.py:h.y);
      ax=p.x-hx; ay=p.y-hy; hd=Math.sqrt(ax*ax+ay*ay)||1;
      var rad=G.win==='survive'?145:84;
      if(hd<rad){ var w=(rad-hd)/rad*(G.win==='survive'?3.2:1.45); vx+=ax/hd*w; vy+=ay/hd*w; }
    }
    if(mode==='platformer'){
      if(vx>0.12)inp.right=true; else if(vx<-0.12)inp.left=true;
      var jump=false;
      if(target && target.y < p.y-12 && Math.abs(target.x-p.x)<140 && p.grounded) jump=true;
      var nearHz=null, nearHd=1e9;
      for(i=0;i<st.hazards.length;i++){ h=st.hazards[i]; var hhx=(h.px||h.x), hhy=(h.py||h.y); var hdist=Math.abs(hhx-p.x); if(hdist<nearHd){ nearHd=hdist; nearHz={x:hhx,y:hhy}; } if(hdist<96 && p.grounded) jump=true; }
      // 在边界被追踪危险体堵住时，反向跳过它，而不是一直顶着墙
      if(G.win==='survive' && nearHz && nearHd<135 && p.grounded){
        if(p.x<B.x+72){ inp.left=false; inp.right=true; jump=true; }
        else if(p.x>B.x+B.w-72){ inp.right=false; inp.left=true; jump=true; }
      }
      if((G.fail||[]).indexOf('time')>=0 && (G.timeLimit||45)-st.timePenalty-st.t<8 && p.grounded) jump=true;
      inp.action=jump || G.win==='clear_targets' || bossAlive;
      return inp;
    }
    if(mode==='orbit'){
      var danger=false;
      for(i=0;i<st.hazards.length;i++){ h=st.hazards[i]; if(target && Math.hypot(target.x-p.x,target.y-p.y)<72) continue; if(Math.hypot(p.x-(h.px!=null?h.px:h.x),p.y-(h.py!=null?h.py:h.y))<80){ danger=true; break; } }
      var aimx, aimy;
      if(danger || !target){ aimx=p.x+vx*150; aimy=p.y+vy*150; }
      else { aimx=target.x; aimy=target.y; }
      var ocx=B.x+B.w/2, ocy=B.y+B.h/2, otx=aimx-ocx, oty=(aimy-ocy)/0.82, oang=Math.atan2(oty,otx), orad=Math.hypot(otx,oty);
      var da=oang-p.ang; while(da>Math.PI)da-=2*Math.PI; while(da<-Math.PI)da+=2*Math.PI;
      if(da>0.05)inp.right=true; else if(da<-0.05)inp.left=true;
      if(orad>p.rad+8)inp.up=true; else if(orad<p.rad-8)inp.down=true;
      if(G.win==='clear_targets' || bossAlive)inp.action=true;
      return inp;
    }
    if(mode==='paddle'){
      // 若危险体贴近底部或横向逼近，优先横向躲开，而不是硬对着目标
      var nearH=null, nHD=1e9;
      for(i=0;i<st.hazards.length;i++){ h=st.hazards[i]; var hpx=(h.px!=null?h.px:h.x), hpy=(h.py!=null?h.py:h.y); if(hpy>B.y+B.h-190){ var dxx=Math.abs(hpx-p.x), dyy=Math.abs(hpy-p.y); var dh=Math.hypot(dxx,dyy); if(dh<nHD){nHD=dh;nearH={x:hpx,y:hpy};} } }
      if(nearH && nHD<105){
        if(nearH.x>=p.x)inp.left=true; else inp.right=true;
        if(p.x<B.x+50)inp.right=true; else if(p.x>B.x+B.w-50)inp.left=true;
      } else {
        if(vx>0.12)inp.right=true; else if(vx<-0.12)inp.left=true;
      }
      if(G.win==='clear_targets' || bossAlive)inp.action=true;
      return inp;
    }
    if(mode==='pointer'){ inp.px=p.x+vx*120; inp.py=p.y+vy*120; if(G.win==='clear_targets' || bossAlive)inp.action=true; return inp; }
    if(mode==='dir4'){
      if(Math.abs(vx)>Math.abs(vy)){ if(vx>0.18)inp.right=true; else if(vx<-0.18)inp.left=true; }
      else { if(vy>0.18)inp.down=true; else if(vy<-0.18)inp.up=true; }
    } else {
      if(vx>0.16)inp.right=true; else if(vx<-0.16)inp.left=true;
      if(vy>0.16)inp.down=true; else if(vy<-0.16)inp.up=true;
    }
    if(G.win==='clear_targets' || bossAlive)inp.action=true;
    return inp;
  }
  // Simulation API (used by GameGrower headless tests)
  var api={ W:W, H:H, DT:DT, get state(){return st;}, reset:function(){ st=initState(); return st; }, step:step, bot:bot, boundsNow:boundsNow };
  if(HEADLESS || typeof document==='undefined') return api;

  // ---------- Browser runtime & renderer ----------
  var cv=document.getElementById('cv'), ctx=cv.getContext('2d');
  var hudTitle=document.getElementById('hud-title'), hudObj=document.getElementById('hud-obj'), hudStats=document.getElementById('hud-stats');
  var overlay=document.getElementById('overlay'), ovTitle=document.getElementById('ov-title'), ovText=document.getElementById('ov-text'), ovBtn=document.getElementById('ov-btn');
  var keys={}; var pointer={active:false,x:0,y:0}; var touch={left:false,right:false,up:false,down:false,action:false}; var started=false, last=0, acc=0;
  function inputNow(){
    var B=boundsNow();
    var o={ left:!!keys['ArrowLeft']||!!keys['a']||!!keys['A']||touch.left, right:!!keys['ArrowRight']||!!keys['d']||!!keys['D']||touch.right, up:!!keys['ArrowUp']||!!keys['w']||!!keys['W']||touch.up, down:!!keys['ArrowDown']||!!keys['s']||!!keys['S']||touch.down, action:!!keys[' ']||!!keys['Enter']||!!keys['e']||!!keys['E']||touch.action };
    if(G.input==='pointer' && pointer.active){ o.px=pointer.x; o.py=pointer.y; }
    return o;
  }
  function start(){ if(started && !st.over)return; st=initState(); started=true; overlay.hidden=true; last=performance.now(); acc=0; requestAnimationFrame(loop); }
  function pauseOverlay(title,text,btnLabel){
    ovTitle.textContent=title; ovText.textContent=text||''; ovBtn.textContent=btnLabel||'再玩一次'; overlay.hidden=false;
  }
  function loop(now){
    if(!started)return;
    var dt=Math.min(0.05,(now-last)/1000||0); last=now; acc+=dt;
    while(acc>=DT){ if(!st.over) step(inputNow()); acc-=DT; }
    draw(); updateHud();
    if(st.over){ started=false; pauseOverlay(st.win?'挑战成功':'挑战失败',(st.reason||'')+' · 用时 '+st.t.toFixed(1)+' 秒 · 得分 '+st.score, '再玩一次'); return; }
    requestAnimationFrame(loop);
  }
  function shapePath(c,x,y,r,kind,ang){
    c.beginPath();
    if(kind==='square'){ c.rect(x-r*0.86,y-r*0.86,r*1.72,r*1.72); }
    else if(kind==='diamond'){ c.moveTo(x,y-r); c.lineTo(x+r,y); c.lineTo(x,y+r); c.lineTo(x-r,y); c.closePath(); }
    else if(kind==='triangle'){ var a=ang||0; c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r); c.lineTo(x+Math.cos(a+2.2)*r*0.9,y+Math.sin(a+2.2)*r*0.9); c.lineTo(x+Math.cos(a-2.2)*r*0.9,y+Math.sin(a-2.2)*r*0.9); c.closePath(); }
    else if(kind==='hex'){ for(var i=0;i<6;i++){ var aa=i*Math.PI/3; var px=x+Math.cos(aa)*r, py=y+Math.sin(aa)*r; if(i===0)c.moveTo(px,py); else c.lineTo(px,py); } c.closePath(); }
    else { c.arc(x,y,r,0,Math.PI*2); }
  }
  function draw(){
    var pal=G.render.palette, bg=G.render.bgStyle, t=st.t, B=boundsNow();
    ctx.clearRect(0,0,W,H); ctx.fillStyle=pal.bg; ctx.fillRect(0,0,W,H);
    // background atoms
    if(bg==='grid'){ ctx.strokeStyle=pal.grid; ctx.lineWidth=1; for(var x=0;x<W;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke();} for(var y=0;y<H;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke();} }
    else if(bg==='stars'){ for(var i=0;i<70;i++){ var sx=(i*137+G.seed*31)%W, sy=(i*211+G.seed*17)%H; ctx.fillStyle=i%9===0?pal.accent2:pal.grid; ctx.globalAlpha=0.3+0.5*Math.abs(Math.sin(t*0.5+i)); ctx.fillRect(sx,sy,i%13===0?2:1,i%13===0?2:1); } ctx.globalAlpha=1; }
    else if(bg==='waves'){ ctx.strokeStyle=pal.grid; ctx.lineWidth=1; for(var k=0;k<8;k++){ ctx.beginPath(); for(var wx=0;wx<=W;wx+=20){ var wy=70+k*56+Math.sin(wx*0.018+t*0.8+k)*10; if(wx===0)ctx.moveTo(wx,wy); else ctx.lineTo(wx,wy); } ctx.stroke(); } }
    else if(bg==='scan'){ for(var sy2=0;sy2<H;sy2+=4){ ctx.fillStyle=pal.grid; ctx.globalAlpha=0.16; ctx.fillRect(0,sy2,W,1); } ctx.globalAlpha=1; }
    else { var gr=ctx.createRadialGradient(W/2,H/2,30,W/2,H/2,480); gr.addColorStop(0,pal.grid); gr.addColorStop(1,pal.bg); ctx.fillStyle=gr; ctx.fillRect(0,0,W,H); }
    // bounds
    ctx.strokeStyle=pal.grid; ctx.lineWidth=1.5; ctx.strokeRect(B.x,B.y,B.w,B.h);
    if(st.inset>0){ }
    // portals
    for(var pi=0;pi<st.portals.length;pi++){ var po=st.portals[pi]; ctx.strokeStyle=pal.accent2; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(po.x,po.y,17,0,Math.PI*2); ctx.stroke(); ctx.beginPath(); ctx.arc(po.x,po.y,8+Math.sin(t*4+pi)*3,0,Math.PI*2); ctx.stroke(); }
    // exit
    if(st.exit){ var ex=st.exit; ctx.strokeStyle=pal.accent2; ctx.lineWidth=3; shapePath(ctx,ex.x,ex.y,ex.r||22,'hex',0); ctx.stroke(); ctx.fillStyle=pal.accent2; ctx.globalAlpha=0.18+0.12*Math.sin(t*3); shapePath(ctx,ex.x,ex.y,(ex.r||22)*0.8,'hex',0); ctx.fill(); ctx.globalAlpha=1; if(G.win==='deliver'&&!st.carrying){ ctx.strokeStyle=pal.fg; ctx.setLineDash([4,4]); ctx.beginPath(); ctx.moveTo(ex.x-10,ex.y); ctx.lineTo(ex.x+10,ex.y); ctx.stroke(); ctx.setLineDash([]); } }
    // goods
    for(var gi=0;gi<st.goods.length;gi++){ var g=st.goods[gi]; if(g.got)continue; var gx=(g.px!=null?g.px:g.x), gy=(g.py!=null?g.py:g.y); ctx.fillStyle=pal.good; shapePath(ctx,gx,gy,(g.r||12)*(1+0.06*Math.sin(t*4+(g.phase||0))),g.isCore?'diamond':G.goodsShape,0); ctx.fill(); ctx.strokeStyle=pal.fg; ctx.lineWidth=1; ctx.globalAlpha=0.35; shapePath(ctx,gx,gy,(g.r||12)+4,'circle',0); ctx.stroke(); ctx.globalAlpha=1; if(g.isCore){ ctx.strokeStyle=pal.fg; ctx.lineWidth=2; shapePath(ctx,gx,gy,(g.r||12)+5,'diamond',0); ctx.stroke(); } }
    // targets
    for(var ti=0;ti<st.targets.length;ti++){ var tg=st.targets[ti]; if(tg.dead)continue; var tx=(tg.px!=null?tg.px:tg.x), ty=(tg.py!=null?tg.py:tg.y); ctx.strokeStyle=pal.hazard; ctx.lineWidth=2; ctx.beginPath(); ctx.arc(tx,ty,tg.r+5,0,Math.PI*2); ctx.stroke(); ctx.fillStyle=pal.hazard; shapePath(ctx,tx,ty,tg.r,'diamond',0); ctx.fill(); ctx.fillStyle=pal.bg; ctx.font='10px monospace'; ctx.fillText(String(tg.hp),tx-3,ty+3); }
    // boss
    if(st.boss && !st.boss.dead){ var bo=st.boss; ctx.save(); ctx.strokeStyle=pal.hazard; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(bo.px,bo.py,bo.r+8+Math.sin(t*4)*3,0,Math.PI*2); ctx.stroke(); ctx.fillStyle=pal.hazard; ctx.globalAlpha=0.9; shapePath(ctx,bo.px,bo.py,bo.r,'diamond',0); ctx.fill(); ctx.globalAlpha=1; ctx.fillStyle='#fff'; ctx.font='bold 16px monospace'; ctx.fillText('B',bo.px-6,bo.py+6); ctx.fillStyle='#151515'; ctx.fillRect(bo.px-30,bo.py+bo.r+12,60,5); ctx.fillStyle=pal.accent2; ctx.fillRect(bo.px-30,bo.py+bo.r+12,60*Math.max(0,bo.hp/bo.maxHp),5); ctx.restore(); }
    // hazards
    for(var hi=0;hi<st.hazards.length;hi++){ var h=st.hazards[hi]; var hx=(h.px!=null?h.px:h.x), hy=(h.py!=null?h.py:h.y); ctx.save(); ctx.translate(hx,hy); ctx.rotate(t*(G.hazardMotion==='orbit'?1.4:0.5)+(h.phase||0)); ctx.fillStyle=pal.hazard; shapePath(ctx,0,0,h.cr||h.r,G.hazardShape,0); ctx.fill(); ctx.restore(); }
    // bullets
    ctx.fillStyle=pal.fg; for(var bi=0;bi<st.bullets.length;bi++){ var bu=st.bullets[bi]; ctx.beginPath(); ctx.arc(bu.x,bu.y,3,0,Math.PI*2); ctx.fill(); }
    // player
    var p=st.player; ctx.save(); ctx.translate(p.x,p.y); if(p.inv>0 && Math.floor(t*14)%2===0) ctx.globalAlpha=0.35; ctx.fillStyle=pal.fg; if(G.input==='platformer'||G.input==='orbit') shapePath(ctx,0,0,p.r+2,'triangle',G.input==='orbit'?p.ang+Math.PI/2:0); else shapePath(ctx,0,0,p.r+2,G.playerShape||'circle',0); ctx.fill(); ctx.restore(); ctx.globalAlpha=1;
    if(MODS.magnet){ ctx.strokeStyle=pal.accent1; ctx.globalAlpha=0.18; ctx.beginPath(); ctx.arc(p.x,p.y,150,0,Math.PI*2); ctx.stroke(); ctx.globalAlpha=1; }
    // ground for platformer
    if(G.input==='platformer'){ ctx.fillStyle=pal.grid; ctx.fillRect(B.x,groundY0,B.w,B.y+B.h-groundY0); ctx.fillStyle=pal.accent1; ctx.fillRect(B.x,groundY0,B.w,2); }
  }
  function updateHud(){
    hudTitle.textContent=G.title;
    hudObj.textContent=G.objectiveText||'';
    var arr=[]; if((G.fail||[]).indexOf('hp')>=0)arr.push('护盾 '+Math.max(0,st.player.hp)+'/'+(G.playerHp||3)); if(st.targets.length)arr.push('目标 '+(st.targets.filter(function(x){return x.dead;}).length)+'/'+st.targets.length); if(st.boss && !st.boss.dead)arr.push('BOSS '+st.boss.hp+'/'+st.boss.maxHp); if(G.win==='collect_all')arr.push('收集 '+st.goods.filter(function(x){return x.got;}).length+'/'+st.goods.length); if(G.win==='score_goal')arr.push('分数 '+st.score+'/'+G.scoreTarget); if(G.win==='survive')arr.push('坚持 '+Math.min(G.surviveTime||15,st.t).toFixed(1)+'/'+Number(G.surviveTime||15).toFixed(0)+'s'); if((G.fail||[]).indexOf('time')>=0 && G.win!=='survive')arr.push('时限 '+Math.max(0,(G.timeLimit||45)-st.timePenalty-st.t).toFixed(0)+'s'); if(st.carrying)arr.push('已携带核心'); arr.push('t='+st.t.toFixed(1)); hudStats.textContent=arr.join(' · ');
  }
  window.addEventListener('keydown',function(e){ keys[e.key]=true; if([' ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].indexOf(e.key)>=0)e.preventDefault(); if(!started && (e.key===' '||e.key==='Enter')) start(); });
  window.addEventListener('keyup',function(e){ keys[e.key]=false; });
  document.querySelectorAll('[data-atom-key]').forEach(function(b){ var k=b.getAttribute('data-atom-key'); var on=function(e){ e.preventDefault(); touch[k]=true; }; var off=function(e){ e.preventDefault(); touch[k]=false; }; b.addEventListener('pointerdown',on); b.addEventListener('pointerup',off); b.addEventListener('pointercancel',off); b.addEventListener('pointerleave',off); });
  cv.addEventListener('pointerdown',function(e){ var r=cv.getBoundingClientRect(); pointer.x=(e.clientX-r.left)/r.width*W; pointer.y=(e.clientY-r.top)/r.height*H; pointer.active=true; if(!started)start(); });
  cv.addEventListener('pointermove',function(e){ if(!pointer.active)return; var r=cv.getBoundingClientRect(); pointer.x=(e.clientX-r.left)/r.width*W; pointer.y=(e.clientY-r.top)/r.height*H; });
  cv.addEventListener('pointerup',function(){ pointer.active=false; });
  ovBtn.addEventListener('click',start);
  window.__GAME_START__=start;
  window.__GAME_DEBUG__=function(){ return { genome:G, state:st, over:st.over, win:st.win, started:started, t:st.t, score:st.score, hp:st.player.hp, x:st.player.x, y:st.player.y, goodsGot:st.goods.filter(function(g){return g.got;}).length, targetsDead:st.targets.filter(function(x){return x.dead;}).length, bossDead:st.boss?st.boss.dead:null, bossHp:st.boss?st.boss.hp:null }; };
  window.__AUTO_PLAY__=function(maxFrames){ started=true; overlay.hidden=true; st=initState(); var n=maxFrames||3600; for(var i=0;i<n&&!st.over;i++) step(bot()); draw(); updateHud(); pauseOverlay(st.win?'自动试玩：成功':'自动试玩：未完成',(st.reason||('用时 '+st.t.toFixed(1)+' 秒')), '再玩一次'); return {win:st.win,over:st.over,t:st.t,reason:st.reason,score:st.score,steps:st.steps}; };
  draw(); updateHud();
  pauseOverlay('READY / 准备开始', G.title+' · '+G.objectiveText, '开始游戏');
  return api;
}
