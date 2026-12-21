import fs from 'fs';
import pkg from '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pkg.default || pkg;
const ROOT='/home/user/Doubao/chats/38460859722799618';
const out={ok:false, checks:[], errors:[], startedAt:new Date().toISOString()};
function chk(name, ok, detail){ out.checks.push({name, ok:!!ok, detail}); console.log(ok?'PASS':'FAIL', name, ok?'':JSON.stringify(detail)); }
const b=await chromium.launch({headless:true,executablePath:'/usr/local/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:1200,height:720}});
const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+ROOT+'/dist/elbrus-1.html');
await p.waitForFunction(()=>typeof GHSKILL!=='undefined' && !document.body.classList.contains('boot-lock'),null,{timeout:25000});
await p.evaluate(()=>{
  window.__ghAutoOff=true;
  try { window.brainSync=function(){}; } catch(_){}
  if (window.BRAIN && BRAIN.timer) clearInterval(BRAIN.timer);
  document.getElementById('left').classList.add('brain-expanded');
  const lg=document.getElementById('log'); if(lg) lg.style.display='none';
  const bp=document.getElementById('brain-panel'); if(bp) bp.style.flex='1 1 auto';
  BRAIN.singleRotate=false; try{localStorage.removeItem('elbrus_brain_single_rot');}catch(_){}
  BRAIN.lastInputAt=performance.now();
});
await p.waitForTimeout(500);
await p.evaluate(()=>{ BRAIN.graph=brainBuildPure(120,20261222,null,[]); BRAIN.growFrom=0; BRAIN.growAt=0; BRAIN.selected=null; BRAIN.yaw=-0.38; BRAIN.pitch=0.15; BRAIN.panX=0; BRAIN.panY=0; BRAIN.zoom=1; BRAIN.lastInputAt=performance.now(); });
await p.waitForTimeout(300);
const reset=()=>p.evaluate(()=>{ BRAIN.yaw=-0.38; BRAIN.pitch=0.15; BRAIN.panX=0; BRAIN.panY=0; BRAIN.zoom=1; BRAIN.selected=null; BRAIN.lastInputAt=performance.now(); try{brainUpdateZoom();}catch(_){} });
const snap=()=>p.evaluate(()=>{ const pts=BRAIN.lastPts||[]; let sx=0,sy=0,minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9,n=0; for(const q of pts){ if(!isFinite(q.x)||!isFinite(q.y)) continue; sx+=q.x; sy+=q.y; minX=Math.min(minX,q.x); maxX=Math.max(maxX,q.x); minY=Math.min(minY,q.y); maxY=Math.max(maxY,q.y); n++; } const cr=document.getElementById('brain-canvas').getBoundingClientRect(); return {avgX:sx/n,avgY:sy/n,minX,maxX,minY,maxY,n,xs:pts.map(q=>q.x),ys:pts.map(q=>q.y),zs:pts.map(q=>q.z),yaw:BRAIN.yaw,pitch:BRAIN.pitch,zoom:BRAIN.zoom,panX:BRAIN.panX,panY:BRAIN.panY,w:BRAIN.w,h:BRAIN.h,zoomTxt:document.getElementById('brain-zoom').textContent,rot:BRAIN.singleRotate}; });
const waitFrames=async(n=2)=>{ const d=await p.evaluate(()=>BRAIN.drawCount||0); await p.waitForFunction(([d0,k])=>((BRAIN.drawCount||0)>=d0+k),[d,n],{timeout:10000}); };
const refresh=async()=>{ await p.waitForTimeout(70); await waitFrames(2); };
const rect=await p.evaluate(()=>{ const r=document.getElementById('brain-canvas').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; });

// UI buttons
const ui=await p.evaluate(()=>({pan:document.querySelectorAll('#brain-pan button[data-dir]').length, rot:!!document.getElementById('brain-rot-toggle'), rst:!!document.getElementById('brain-view-reset'), rotPressed:document.getElementById('brain-rot-toggle')?.getAttribute('aria-pressed'), hint:document.getElementById('brain-hint')?.textContent||''}));
out.ui=ui;
chk('ui_has_4_pan_plus_rotate_toggle_and_reset', ui.pan===4 && ui.rot && ui.rst && ui.rotPressed==='false', ui);

// 1 default single-finger drag = literal pan
await reset(); await refresh(); const a0=await snap();
await p.mouse.move(rect.x+rect.w*0.5,rect.y+rect.h*0.62); await p.mouse.down(); for(let i=1;i<=10;i++){ await p.mouse.move(rect.x+rect.w*0.5-100*i/10,rect.y+rect.h*0.62); await p.waitForTimeout(8); } await p.mouse.up(); await refresh(); const a1=await snap();
const panOK=Math.abs((a1.avgX-a0.avgX)-(-100))<12 && Math.abs(a1.avgY-a0.avgY)<8 && Math.abs(a1.yaw-a0.yaw)<0.03 && Math.abs(a1.zoom-1)<0.001;
out.defaultDrag={before:a0,after:a1};
chk('default_single_finger_drag_pans_left_no_rotation', panOK, {dx:a1.avgX-a0.avgX,dy:a1.avgY-a0.avgY,dyaw:a1.yaw-a0.yaw});

// 2 toggle single-finger rotate
await p.evaluate(()=>document.getElementById('brain-rot-toggle').click()); await p.waitForTimeout(100); await reset(); await refresh(); const r0=await snap();
const toggle=await p.evaluate(()=>({on:BRAIN.singleRotate,pressed:document.getElementById('brain-rot-toggle').getAttribute('aria-pressed'),ls:localStorage.getItem('elbrus_brain_single_rot')}));
out.toggle=toggle;
chk('rotate_toggle_on_visible_and_persisted', toggle.on===true && toggle.pressed==='true' && toggle.ls==='1', toggle);
await p.mouse.move(rect.x+rect.w*0.5,rect.y+rect.h*0.6); await p.mouse.down(); for(let i=1;i<=10;i++){ await p.mouse.move(rect.x+rect.w*0.5+100*i/10,rect.y+rect.h*0.6); await p.waitForTimeout(8); } await p.mouse.up(); await refresh(); const r1=await snap();
const rotOK=Math.abs(r1.yaw-r0.yaw)>0.4 && Math.abs(r1.pitch-r0.pitch)<0.05 && Math.abs(r1.zoom-1)<0.001 && Math.abs(r1.panX)<0.01 && Math.abs(r1.panY)<0.01;
out.singleRotateH={before:r0,after:r1};
chk('single_finger_rotate_horizontal_changes_yaw_only', rotOK, {dyaw:r1.yaw-r0.yaw,dpitch:r1.pitch-r0.pitch,zoom:r1.zoom,pan:[r1.panX,r1.panY]});
// horizontal drag right -> front nodes should move right? just record avgX change and assert finite, direction natural positive
const _fi0=r0.zs.indexOf(Math.max(...r0.zs)); const _frontDx=r1.xs[_fi0]-r0.xs[_fi0]; out.frontDx=_frontDx; chk('single_finger_rotate_right_moves_front_node_right_naturally', _frontDx>0.5, {frontDx:_frontDx,avgDx:r1.avgX-r0.avgX});
await reset(); await refresh(); const v0=await snap();
await p.mouse.move(rect.x+rect.w*0.5,rect.y+rect.h*0.6); await p.mouse.down(); for(let i=1;i<=8;i++){ await p.mouse.move(rect.x+rect.w*0.5,rect.y+rect.h*0.6+70*i/8); await p.waitForTimeout(8); } await p.mouse.up(); await refresh(); const v1=await snap();
chk('single_finger_rotate_vertical_changes_pitch', Math.abs(v1.pitch-v0.pitch)>0.15 && Math.abs(v1.yaw-v0.yaw)<0.06, {dyaw:v1.yaw-v0.yaw,dpitch:v1.pitch-v0.pitch});
await p.screenshot({path:ROOT+'/tests/v576_rotation_on.png'});

// 3 imperfect one-hand two-finger twist (distance changes ~10%) must rotate, not zoom
await p.evaluate(()=>document.getElementById('brain-rot-toggle').click());
await reset(); await refresh(); const t0=await snap();
await p.evaluate(({cx,cy})=>{
  const cv=document.getElementById('brain-canvas');
  const fire=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,isPrimary:id===51}));
  const mx=cx,my=cy; const r0=30;
  fire('pointerdown',51,mx-r0,my); fire('pointerdown',52,mx+r0,my);
  for(let i=1;i<=8;i++){ const ang=(Math.PI/4)*i/8; const rr=30+3*i/8; fire('pointermove',51,mx-rr*Math.cos(ang),my-rr*Math.sin(ang)); fire('pointermove',52,mx+rr*Math.cos(ang),my+rr*Math.sin(ang)); }
  fire('pointerup',51,mx-33*Math.cos(Math.PI/4),my-33*Math.sin(Math.PI/4)); fire('pointerup',52,mx+33*Math.cos(Math.PI/4),my+33*Math.sin(Math.PI/4));
},{cx:rect.x+rect.w*0.5,cy:rect.y+rect.h*0.6});
await refresh(); const t1=await snap();
out.twist={before:t0,after:t1};
const twistOK=Math.abs(t1.yaw-t0.yaw)>0.3 && Math.abs(t1.zoom-1)<0.001 && Math.abs(t1.pitch-t0.pitch)<0.05;
chk('two_finger_twist_with_10pct_distance_change_rotates_without_zoom_jump', twistOK, {dyaw:t1.yaw-t0.yaw,zoom:t1.zoom,dpitch:t1.pitch-t0.pitch});
const inBounds=(s)=>s.minX>=-1 && s.maxX<=s.w+1 && s.minY>=-1 && s.maxY<=s.h+1;
chk('after_twist_network_still_fully_inside_canvas', inBounds(t1), {minX:t1.minX,maxX:t1.maxX,minY:t1.minY,maxY:t1.maxY,w:t1.w,h:t1.h});

// 4 clear pinch still zooms
await reset(); await refresh(); const z0=await snap();
await p.evaluate(({cx,cy})=>{
  const cv=document.getElementById('brain-canvas');
  const fire=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,isPrimary:id===61}));
  const mx=cx,my=cy;
  fire('pointerdown',61,mx-30,my); fire('pointerdown',62,mx+30,my);
  for(let i=1;i<=6;i++){ const rr=30+36*i/6; fire('pointermove',61,mx-rr,my); fire('pointermove',62,mx+rr,my); }
  fire('pointerup',61,mx-66,my); fire('pointerup',62,mx+66,my);
},{cx:rect.x+rect.w*0.5,cy:rect.y+rect.h*0.6});
await refresh(); const z1=await snap();
chk('two_finger_pinch_zooms_and_does_not_rotate', z1.zoom>1.4 && Math.abs(z1.yaw-z0.yaw)<0.03 && Math.abs(z1.pitch-z0.pitch)<0.03, {zoom:z1.zoom,dyaw:z1.yaw-z0.yaw});

// 5 reset button and touch double-tap reset
await p.evaluate(()=>document.getElementById('brain-view-reset').click()); await refresh(); const rs=await snap();
chk('reset_button_restores_view_and_zoom_label', Math.abs(rs.yaw+0.38)<0.001 && Math.abs(rs.pitch-0.15)<0.001 && Math.abs(rs.zoom-1)<0.001 && Math.abs(rs.panX)<0.01 && Math.abs(rs.panY)<0.01 && rs.zoomTxt.includes('1.00') && inBounds(rs), {yaw:rs.yaw,pitch:rs.pitch,zoom:rs.zoom,zoomTxt:rs.zoomTxt});
await p.evaluate(()=>{ BRAIN.yaw=1.1; BRAIN.pitch=-0.7; BRAIN.zoom=2.2; BRAIN.panX=120; BRAIN.panY=-40; });
await refresh();
const cx=rect.x+rect.w*0.5, cy=rect.y+rect.h*0.6;
await p.mouse.click(cx,cy); await p.waitForTimeout(80); await p.mouse.click(cx,cy); await refresh(); const dt=await snap();
chk('double_tap_resets_view_even_without_dblclick', Math.abs(dt.yaw+0.38)<0.001 && Math.abs(dt.zoom-1)<0.001 && Math.abs(dt.panX)<0.01 && inBounds(dt), {yaw:dt.yaw,zoom:dt.zoom,panX:dt.panX});
await p.screenshot({path:ROOT+'/tests/v576_after_reset.png'});

out.errors=errs; chk('no_pageerror', errs.length===0, errs.slice(0,5));
out.ok=out.checks.every(c=>c.ok); out.finishedAt=new Date().toISOString();
fs.writeFileSync(ROOT+'/tests/v576_pointer_gesture_report.json',JSON.stringify(out,null,2));
console.log('SUMMARY',out.checks.filter(c=>c.ok).length+'/'+out.checks.length,'ok',out.ok);
await b.close(); process.exit(out.ok?0:1);
