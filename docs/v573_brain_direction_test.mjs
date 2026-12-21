import pkg from '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
import fs from 'fs';
const { chromium } = pkg.default || pkg;
const ROOT = '/home/user/Doubao/chats/38460859722799618';
const out = { ok:false, steps:{}, report:{} };
const b = await chromium.launch({ headless:true, executablePath:'/usr/local/bin/chromium', args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport:{ width:1200, height:720 } });
const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+ROOT+'/dist/elbrus-1.html'); await p.waitForFunction(()=>!document.body.classList.contains('boot-lock'),null,{timeout:15000}); await p.waitForTimeout(200);
await p.evaluate(()=>{
  window.__ghAutoOff = true;
  // fully freeze background sync so the 121-node fixture stays stable during measurements
  try { window.brainSync = function(){}; } catch(_){}
  if (window.BRAIN && BRAIN.timer) clearInterval(BRAIN.timer);
  document.getElementById('left').classList.add('brain-expanded');
  // freeze the streaming log panel so the 3D stage/button rect stays constant during measurement
  const _lg=document.getElementById('log'); if(_lg){ _lg.style.display='none'; }
  const _bp=document.getElementById('brain-panel'); if(_bp){ _bp.style.flex='1 1 auto'; }
});
await p.waitForTimeout(600);
await p.evaluate(()=>{ BRAIN.graph = brainBuildPure(120, 20261222, null, []); BRAIN.growFrom = 0; BRAIN.growAt = 0; BRAIN.selected = null; BRAIN.yaw=-0.38; BRAIN.pitch=0.15; BRAIN.panX=0; BRAIN.panY=0; BRAIN.lastInputAt=performance.now(); });
await p.waitForTimeout(350);
const reset = ()=>p.evaluate(()=>{ BRAIN.yaw=-0.38; BRAIN.pitch=0.15; BRAIN.panX=0; BRAIN.panY=0; BRAIN.zoom=1; BRAIN.lastInputAt=performance.now(); });
const snap = ()=>p.evaluate(()=>{ const pts=BRAIN.lastPts||[]; let sx=0,sy=0,minX=1e9,maxX=-1e9,n=0; for(const q of pts){ if(!isFinite(q.x)||!isFinite(q.y)) continue; sx+=q.x; sy+=q.y; minX=Math.min(minX,q.x); maxX=Math.max(maxX,q.x); n++; } const rawX=sx/Math.max(1,n), rawY=sy/Math.max(1,n); const ww=BRAIN.w||1, hh=BRAIN.h||1; return { n, w:+ww.toFixed(1), h:+hh.toFixed(1), panX:+BRAIN.panX.toFixed(2), panY:+BRAIN.panY.toFixed(2), yaw:+BRAIN.yaw.toFixed(4), pitch:+BRAIN.pitch.toFixed(4), zoom:+BRAIN.zoom.toFixed(3), avgX:+(rawX-ww/2).toFixed(2), avgY:+(rawY-hh/2).toFixed(2), rawX:+rawX.toFixed(2), rawY:+rawY.toFixed(2) }; });
const wait = ms=>p.waitForTimeout(ms);
const waitFrames = async(n=2)=>{ const d=await p.evaluate(()=>BRAIN.drawCount||0); await p.waitForFunction(([d0,k])=>((BRAIN.drawCount||0)>=d0+k),[d,n],{timeout:8000}); };
const refresh = async()=>{ await p.waitForTimeout(60); await waitFrames(2); };
const canvasBox = ()=>p.evaluate(()=>{ const r=document.getElementById('brain-canvas').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; });
const rect=await canvasBox();
console.log('canvas',rect);

// ---- 1. four pan buttons: literal screen direction ----
const btnRes={};
for (const dir of ['left','right','up','down']) {
  await reset(); await refresh(); const a=await snap();
  const r=await p.evaluate(d=>{ const e=document.querySelector('#brain-pan button[data-dir="'+d+'"]').getBoundingClientRect(); return [e.x+e.width/2,e.y+e.height/2]; },dir);
  await p.mouse.move(r[0],r[1]); await p.mouse.down(); await wait(45); await p.mouse.up(); await refresh(); const c=await snap();
  const dx=+(c.avgX-a.avgX).toFixed(2), dy=+(c.avgY-a.avgY).toFixed(2);
  const ok = dir==='left' ? dx < -5 : dir==='right' ? dx > 5 : dir==='up' ? dy < -5 : dy > 5;
  btnRes[dir]={ ok, before:a, after:c, dx, dy };
}
out.steps.buttons = btnRes;
console.log('buttons', Object.fromEntries(Object.entries(btnRes).map(([k,v])=>[k,[v.ok,v.dx,v.dy]])));

// ---- 2. single-finger drag: 1:1 screen-space literal translation ----
const dragRes={};
const cx=rect.x+rect.w*0.5, cy=rect.y+rect.h*0.66;
for (const [dir,dx,dy] of [['left',-100,0],['right',100,0],['up',0,-55],['down',0,55]]) {
  await reset(); await refresh(); const a=await snap();
  await p.mouse.move(cx,cy); await p.mouse.down();
  for(let i=1;i<=10;i++){ await p.mouse.move(cx+dx*i/10, cy+dy*i/10); await wait(8); }
  await p.mouse.up(); await refresh(); const c=await snap();
  const mx=+(c.avgX-a.avgX).toFixed(2), my=+(c.avgY-a.avgY).toFixed(2);
  const wantX=dx, wantY=dy, tolX=Math.max(6,Math.abs(dx)*0.12), tolY=Math.max(6,Math.abs(dy)*0.12);
  const ok = Math.abs(mx-wantX)<=tolX && Math.abs(my-wantY)<=tolY && Math.abs(c.yaw-a.yaw)<0.02 && Math.abs(c.pitch-a.pitch)<0.02;
  dragRes[dir]={ ok, before:a, after:c, shiftX:mx, shiftY:my, expectX:wantX, expectY:wantY };
  if (dir==='left') await p.screenshot({ path: ROOT+'/tests/v573_drag_left.png' });
}
out.steps.drag = dragRes;
console.log('drag', Object.fromEntries(Object.entries(dragRes).map(([k,v])=>[k,[v.ok,v.shiftX,v.shiftY]])));

// screenshots before and after drag left (reset then before, then same drag)
await reset(); await refresh(); await p.screenshot({ path: ROOT+'/tests/v573_drag_before.png' });
await p.mouse.move(cx,cy); await p.mouse.down(); for(let i=1;i<=10;i++){ await p.mouse.move(cx-150*i/10, cy); await wait(8); } await p.mouse.up(); await refresh(); await p.screenshot({ path: ROOT+'/tests/v573_drag_after_left.png' });

// ---- 3. two-finger twist still rotates 360 without limits ----
await reset(); await refresh(); const r0=await snap();
await p.evaluate(({cx,cy})=>{
  const cv=document.getElementById('brain-canvas');
  const fire=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,isPrimary:id===51}));
  const mx=cx, my=cy;
  fire('pointerdown',51,mx-30,my); fire('pointerdown',52,mx+30,my); // angle 0
  fire('pointermove',51,mx-24,my-24); fire('pointermove',52,mx+24,my+24); // twist to ~45deg
  fire('pointerup',51,mx-24,my-24); fire('pointerup',52,mx+24,my+24);
},{cx,cy});
await refresh(); const r1=await snap();
// two-finger vertical drag changes pitch
await p.evaluate(({cx,cy})=>{
  const cv=document.getElementById('brain-canvas');
  const fire=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,isPrimary:id===61}));
  const mx=cx, my=cy;
  fire('pointerdown',61,mx-30,my); fire('pointerdown',62,mx+30,my);
  for(let i=1;i<=6;i++){ fire('pointermove',61,mx-30,my+50*i/6); fire('pointermove',62,mx+30,my+50*i/6); }
  fire('pointerup',61,mx-30,my+50); fire('pointerup',62,mx+30,my+50);
},{cx,cy});
await refresh(); const r2=await snap();
const twistOK=Math.abs(r1.yaw-r0.yaw)>0.05 && Math.abs(r2.pitch-r1.pitch)>0.05 && isFinite(r2.yaw)&&isFinite(r2.pitch);
out.steps.twoFingerRotate={ ok:twistOK, before:r0, afterTwist:r1, afterVertical:r2 };
console.log('twofinger', twistOK, r0.yaw, r1.yaw, r1.pitch, r2.pitch);

// ---- 4. reset by dblclick remains valid ----
await p.mouse.dblclick(cx,cy); await refresh(); const rr=await snap();
const resetOK=Math.abs(rr.panX)<0.5 && Math.abs(rr.panY)<0.5 && Math.abs(rr.yaw+0.38)<0.05 && Math.abs(rr.zoom-1)<0.01;
out.steps.reset={ok:resetOK, state:rr};
console.log('reset',resetOK,rr);

// ---- 5. 3D openworld sample: A/D/W/S movement directions still literal ----
await p.close();
const q = await b.newPage({ viewport:{ width:800, height:450 } });
await q.goto('file://'+ROOT+'/creator/test_creator_openworld.html'); await q.waitForTimeout(1800);
const ow={};
for (const [key,axis,sign] of [['a','x',-1],['d','x',1],['w','z',-1],['s','z',1]]) {
  await q.evaluate(()=>__WORLD_DEBUG.teleport(0,6)); await q.waitForTimeout(500);
  const a=await q.evaluate(()=>{const d=__WORLD_DEBUG.get();return {x:d.x,z:d.z};});
  await q.keyboard.down(key); await q.waitForTimeout(600); await q.keyboard.up(key); await q.waitForTimeout(150);
  const c=await q.evaluate(()=>{const d=__WORLD_DEBUG.get();return {x:d.x,z:d.z};});
  const delta=axis==='x'?c.x-a.x:c.z-a.z;
  ow[key]={ok:delta*sign>0.3, delta:+delta.toFixed(2)};
}
await q.close();
out.steps.openworldKeys={ ok:Object.values(ow).every(v=>v.ok), detail:ow };
console.log('ow keys',ow);

out.report={ version:'v5.73', source:'dist/elbrus-1.html', viewport:{width:1200,height:720}, nodes:r0.n,
  buttonSummary:Object.fromEntries(Object.entries(btnRes).map(([k,v])=>[k,{ok:v.ok,dx:v.dx,dy:v.dy}])),
  dragSummary:Object.fromEntries(Object.entries(dragRes).map(([k,v])=>[k,{ok:v.ok,shiftX:v.shiftX,shiftY:v.shiftY,expectX:v.expectX,expectY:v.expectY}])),
  twoFingerRotate:out.steps.twoFingerRotate, reset:out.steps.reset, openworldKeys:out.steps.openworldKeys, pageErrors:errs };
out.ok = Object.values(btnRes).every(v=>v.ok) && Object.values(dragRes).every(v=>v.ok) && twistOK && resetOK && out.steps.openworldKeys.ok && errs.length===0;
fs.writeFileSync(ROOT+'/tests/v573_brain_direction_report.json', JSON.stringify(out,null,2));
console.log('OVERALL',out.ok,'errs',errs.length);
await b.close();
process.exit(out.ok?0:1);
