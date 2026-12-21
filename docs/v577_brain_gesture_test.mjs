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
  BRAIN.lastInputAt=performance.now();
});
await p.waitForTimeout(500);
await p.evaluate(()=>{ BRAIN.graph=brainBuildPure(120,20261222,null,[]); BRAIN.growFrom=0; BRAIN.growAt=0; BRAIN.selected=null; BRAIN.yaw=-0.38; BRAIN.pitch=0.15; BRAIN.panX=0; BRAIN.panY=0; BRAIN.zoom=1; BRAIN.lastInputAt=performance.now(); });
await p.waitForTimeout(300);
const reset=()=>p.evaluate(()=>{ BRAIN.yaw=-0.38; BRAIN.pitch=0.15; BRAIN.panX=0; BRAIN.panY=0; BRAIN.zoom=1; BRAIN.selected=null; BRAIN.lastInputAt=performance.now(); try{brainUpdateZoom();}catch(_){} });
const snap=()=>p.evaluate(()=>({yaw:BRAIN.yaw,pitch:BRAIN.pitch,zoom:BRAIN.zoom,panX:BRAIN.panX,panY:BRAIN.panY,pts:(BRAIN.lastPts||[]).length}));
const waitFrames=async(n=2)=>{ const d=await p.evaluate(()=>BRAIN.drawCount||0); await p.waitForFunction(([d0,k])=>((BRAIN.drawCount||0)>=d0+k),[d,n],{timeout:10000}); };
const refresh=async()=>{ await p.waitForTimeout(70); await waitFrames(2); };
const rect=await p.evaluate(()=>{ const r=document.getElementById('brain-canvas').getBoundingClientRect(); return {x:r.x,y:r.y,w:r.width,h:r.height}; });
const cx=rect.x+rect.w*0.5, cy=rect.y+rect.h*0.6;
async function drag(dx,dy,record=false){ const steps=[]; await p.mouse.move(cx,cy); await p.mouse.down(); for(let i=1;i<=10;i++){ await p.mouse.move(cx+dx*i/10,cy+dy*i/10); await p.waitForTimeout(8); if(record) steps.push(await p.evaluate(()=>({yaw:BRAIN.yaw,pitch:BRAIN.pitch}))); } await p.mouse.up(); await refresh(); return steps; }
const wrap=d=>{ while(d>Math.PI)d-=Math.PI*2; while(d<-Math.PI)d+=Math.PI*2; return d; };

// 1 UI
const ui=await p.evaluate(()=>({pan:document.querySelectorAll('#brain-pan button[data-dir]').length, rot:!!document.getElementById('brain-rot-toggle'), rst:!!document.getElementById('brain-view-reset'), hint:document.getElementById('brain-hint')?.textContent||''}));
out.ui=ui;
chk('ui_4_arrow_buttons_no_obsolete_rotate_toggle_reset_present', ui.pan===4 && !ui.rot && ui.rst, ui);
chk('hint_defines_single_finger_360_pinch_zoom_arrows_pan', ui.hint.includes('单指拖动=360° 无死角旋转') && ui.hint.includes('双指捏合=缩放大小') && ui.hint.includes('↑↓←→=上下左右平移'), ui.hint);

// 2 single finger horizontal & vertical = rotate, no pan/zoom
await reset(); await refresh(); const h0=await snap(); await drag(120,0); const h1=await snap();
chk('single_finger_horizontal_rotates_yaw_without_pan_zoom', Math.abs(wrap(h1.yaw-h0.yaw))>0.6 && Math.abs(h1.pitch-h0.pitch)<0.03 && Math.abs(h1.panX)<0.01 && Math.abs(h1.panY)<0.01 && Math.abs(h1.zoom-1)<0.001, {dYaw:wrap(h1.yaw-h0.yaw),dp:h1.pitch-h0.pitch,pan:[h1.panX,h1.panY],zoom:h1.zoom});
await reset(); await refresh(); const v0=await snap(); await drag(0,100); const v1=await snap();
chk('single_finger_vertical_rotates_pitch_without_pan_zoom', Math.abs(wrap(v1.pitch-v0.pitch))>0.45 && Math.abs(wrap(v1.yaw-v0.yaw))<0.03 && Math.abs(v1.panX)<0.01 && Math.abs(v1.panY)<0.01 && Math.abs(v1.zoom-1)<0.001, {dPitch:wrap(v1.pitch-v0.pitch),dYaw:wrap(v1.yaw-v0.yaw),pan:[v1.panX,v1.panY],zoom:v1.zoom});

// 3 full 360 degree yaw and pitch without dead zone; smooth step sizes
await reset(); await refresh(); let prev=await snap(), accY=0, accP=0, maxStep=0, finite=true;
for(let r=0;r<8;r++){ await drag(300,0); const cur=await snap(); const d=wrap(cur.yaw-prev.yaw); accY+=d; maxStep=Math.max(maxStep,Math.abs(d)); finite=finite&&isFinite(cur.yaw)&&isFinite(cur.pitch); prev=cur; }
chk('single_finger_yaw_traverses_full_720_deg_no_dead_zone', Math.abs(accY)>Math.PI*4 && finite, {accumulatedYaw:accY, maxStep});
await reset(); await refresh(); prev=await snap(); maxStep=0; accP=0; finite=true;
for(let r=0;r<8;r++){ const steps=await drag(0,300,true); let prevS=prev; for(const st of steps){ const dd=wrap(st.pitch-prevS.pitch); accP+=dd; maxStep=Math.max(maxStep,Math.abs(dd)); finite=finite&&isFinite(st.yaw)&&isFinite(st.pitch); prevS=st; } const cur=await snap(); const dd=wrap(cur.pitch-prevS.pitch); accP+=dd; maxStep=Math.max(maxStep,Math.abs(dd)); finite=finite&&isFinite(cur.yaw)&&isFinite(cur.pitch); prev=cur; }
chk('single_finger_pitch_traverses_full_720_deg_no_dead_zone', Math.abs(accP)>Math.PI*4 && finite, {accumulatedPitch:accP, maxStep});
chk('single_finger_rotation_steps_stay_smooth_small', maxStep < 0.45, {maxStep, accumulatedPitch:accP});

// screenshot mid-rotation
await reset(); await refresh(); await drag(150,40); await p.screenshot({path:ROOT+'/tests/v577_single_finger_rotate.png'});

// helper pointer events
const twoFinger=({startDist,endDist,startAng,endAng,steps=10})=>p.evaluate(({cx,cy,startDist,endDist,startAng,endAng,steps})=>{
  const cv=document.getElementById('brain-canvas');
  const fire=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,isPrimary:id===61}));
  const x=(d,a,side)=>cx+side*(d/2)*Math.cos(a), y=(d,a,side)=>cy+side*(d/2)*Math.sin(a);
  fire('pointerdown',61,x(startDist,startAng,-1),y(startDist,startAng,-1));
  fire('pointerdown',62,x(startDist,startAng,1),y(startDist,startAng,1));
  for(let i=1;i<=steps;i++){
    const d=startDist+(endDist-startDist)*i/steps, a=startAng+(endAng-startAng)*i/steps;
    fire('pointermove',61,x(d,a,-1),y(d,a,-1)); fire('pointermove',62,x(d,a,1),y(d,a,1));
  }
  fire('pointerup',61,x(endDist,endAng,-1),y(endDist,endAng,-1)); fire('pointerup',62,x(endDist,endAng,1),y(endDist,endAng,1));
},{cx,cy,startDist,endDist,startAng,endAng,steps});

// 4 pinch outward/inward zoom only
await reset(); await refresh(); const p0=await snap(); await twoFinger({startDist:130,endDist:235,startAng:0,endAng:0}); await refresh(); const p1=await snap();
chk('two_finger_spread_zooms_in_only', p1.zoom>1.7 && p1.zoom<2.1 && Math.abs(wrap(p1.yaw-p0.yaw))<0.001 && Math.abs(wrap(p1.pitch-p0.pitch))<0.001 && Math.abs(p1.panX)<0.01 && Math.abs(p1.panY)<0.01, {before:p0,after:p1});
await reset(); await refresh(); const q0=await snap(); await twoFinger({startDist:235,endDist:130,startAng:0,endAng:0}); await refresh(); const q1=await snap();
chk('two_finger_pinch_zooms_out_only', q1.zoom>0.48 && q1.zoom<0.65 && Math.abs(wrap(q1.yaw-q0.yaw))<0.001 && Math.abs(wrap(q1.pitch-q0.pitch))<0.001, {before:q0,after:q1});

// 5 two-finger twist constant distance must not rotate or zoom
await reset(); await refresh(); const t0=await snap(); await twoFinger({startDist:160,endDist:160,startAng:0,endAng:Math.PI*0.75,steps:12}); await refresh(); const t1=await snap();
chk('two_finger_twist_does_not_rotate_or_zoom', Math.abs(wrap(t1.yaw-t0.yaw))<0.001 && Math.abs(wrap(t1.pitch-t0.pitch))<0.001 && Math.abs(t1.zoom-1)<0.001, {before:t0,after:t1});

// 6 four arrows pan literal directions only
const arrows=[['left',-1,0],['right',1,0],['up',0,-1],['down',0,1]]; const arrowRes=[];
for(const [dir,sx,sy] of arrows){
  await reset(); await refresh(); const a=await snap();
  await p.evaluate(d=>{ const b=document.querySelector(`#brain-pan button[data-dir="${d}"]`); b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:91,pointerType:'touch'})); b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,cancelable:true,pointerId:91,pointerType:'touch'})); },dir);
  await refresh(); const c=await snap();
  const ok=Math.sign(c.panX-a.panX)===sx && Math.sign(c.panY-a.panY)===sy && (sx?Math.abs(c.panX-a.panX)>=20:Math.abs(c.panX-a.panX)<0.01) && (sy?Math.abs(c.panY-a.panY)>=20:Math.abs(c.panY-a.panY)<0.01) && Math.abs(wrap(c.yaw-a.yaw))<0.001 && Math.abs(wrap(c.pitch-a.pitch))<0.001 && Math.abs(c.zoom-a.zoom)<0.001;
  arrowRes.push({dir,dx:c.panX-a.panX,dy:c.panY-a.panY,ok});
}
out.arrows=arrowRes;
chk('four_arrows_pan_literal_left_right_up_down_only', arrowRes.every(x=>x.ok), arrowRes);

// 7 reset button
await reset(); await refresh(); await drag(180,90);
await p.evaluate(()=>document.getElementById('brain-view-reset').click()); await refresh(); const rr=await snap();
chk('reset_button_restores_yaw_pitch_zoom_pan', Math.abs(rr.yaw+0.38)<0.001 && Math.abs(rr.pitch-0.15)<0.001 && Math.abs(rr.zoom-1)<0.001 && Math.abs(rr.panX)<0.001 && Math.abs(rr.panY)<0.001, rr);
await p.screenshot({path:ROOT+'/tests/v577_after_reset.png'});
// 8 single finger touch path via pointer events also rotates (mobile)
await reset(); await refresh(); const m0=await snap();
await p.evaluate(({cx,cy})=>{ const cv=document.getElementById('brain-canvas'); const fire=(type,id,x,y)=>cv.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',clientX:x,clientY:y,isPrimary:true})); fire('pointerdown',71,cx,cy); for(let i=1;i<=10;i++) fire('pointermove',71,cx+120*i/10,cy+40*i/10); fire('pointerup',71,cx+120,cy+40); },{cx,cy});
await refresh(); const m1=await snap();
chk('single_touch_pointer_events_rotate_360', Math.abs(wrap(m1.yaw-m0.yaw))>0.6 && Math.abs(wrap(m1.pitch-m0.pitch))>0.15 && Math.abs(m1.panX)<0.01 && Math.abs(m1.zoom-1)<0.001, {before:m0,after:m1});

out.errors=errs; out.ok=out.checks.every(c=>c.ok)&&errs.length===0; out.finishedAt=new Date().toISOString();
fs.writeFileSync(ROOT+'/tests/v577_brain_gesture_report.json',JSON.stringify(out,null,2));
console.log(`${out.ok?'ALL PASS':'FAILED'} ${out.checks.filter(c=>c.ok).length}/${out.checks.length} errors=${errs.length}`);
await b.close(); process.exit(out.ok?0:1);
