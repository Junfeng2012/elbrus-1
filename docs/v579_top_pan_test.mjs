import fs from 'fs';
import pkg from '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pkg.default || pkg;
const ROOT='/home/user/Doubao/chats/38460859722799618';
const out={ok:false,checks:[],errors:[],startedAt:new Date().toISOString()};
const chk=(name,ok,detail)=>{out.checks.push({name,ok:!!ok,detail});console.log(ok?'PASS':'FAIL',name,ok?'':JSON.stringify(detail));};
const b=await chromium.launch({headless:true,executablePath:'/usr/local/bin/chromium',args:['--no-sandbox']});
async function openPage(ctx,url){
 const p=await ctx.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.goto(url); await p.waitForFunction(()=>typeof GHSKILL!=='undefined' && !document.body.classList.contains('boot-lock'),null,{timeout:25000});
 await p.evaluate(()=>{window.__ghAutoOff=true;try{window.brainSync=function(){}}catch(_){};if(window.BRAIN&&BRAIN.timer)clearInterval(BRAIN.timer);try{document.getElementById('cover-enter').click()}catch(_){}});
 await p.waitForTimeout(350); return {p,errs};
}
const ctx=await b.newContext({viewport:{width:800,height:360},deviceScaleFactor:2});
const {p,errs}=await openPage(ctx,'file://'+ROOT+'/dist/elbrus-1.html');
const top=await p.evaluate(()=>{
 const dot=document.querySelector('#top .top-link .ch-dot'), tv=document.querySelector('#top-ver'), nm=document.querySelector('#top-ai-name'), t=document.querySelector('#top'), tl=document.querySelector('#top-link');
 const cs=getComputedStyle(dot), r=dot.getBoundingClientRect();
 return {dot:{w:r.width,h:r.height,br:cs.borderRadius,bg:cs.backgroundColor},before:getComputedStyle(tv,'::before').content,ver:tv.textContent,nameDisp:getComputedStyle(nm).display,nameW:nm.getBoundingClientRect().width,tlW:tl.getBoundingClientRect().width,tlX:tl.getBoundingClientRect().x,topScroll:t.scrollWidth,topClient:t.clientWidth};
});
chk('top_dot_is_round_6px_not_square_tofu', top.dot.w===6&&top.dot.h===6&&top.dot.br==='50%'&&top.dot.bg==='rgb(183, 183, 183)', top.dot);
chk('top_version_has_AI_prefix', top.before.includes('AI ')&&/^v\d+\.\d+$/.test(top.ver), top);
chk('top_ai_name_shown_without_overflow', top.nameDisp!=='none'&&top.nameW>40&&top.topScroll<=top.topClient+1&&top.tlX>=0, top);
await p.screenshot({path:ROOT+'/tests/v579_topbar_fixed.png'});
const snap=()=>p.evaluate(()=>{const pts=BRAIN.lastPts||[];let sx=0,sy=0;for(const q of pts){sx+=q.x;sy+=q.y;}return {cx:sx/pts.length,cy:sy/pts.length,px:BRAIN.panX,py:BRAIN.panY};});
async function press(pg,dir){ const r=await pg.evaluate(d=>{const e=document.querySelector(`#brain-pan button[data-dir="${d}"]`).getBoundingClientRect();return {x:e.x+e.width/2,y:e.y+e.height/2};},dir); await pg.mouse.move(r.x,r.y); await pg.mouse.down(); await pg.waitForTimeout(45); await pg.mouse.up(); await pg.waitForTimeout(60); }
async function measure(pg,dir){ await pg.evaluate(()=>{BRAIN.panX=0;BRAIN.panY=0;BRAIN.yaw=-0.38;BRAIN.pitch=0.15;BRAIN.lastInputAt=performance.now();}); await pg.waitForTimeout(70); const a=await snap(); await press(pg,dir); const c=await snap(); return {dx:c.cx-a.cx,dy:c.cy-a.cy,px:c.px,py:c.py}; }
for(const [dir,ok] of [['up',m=>m.dy<-15&&Math.abs(m.dx)<2],['down',m=>m.dy>15&&Math.abs(m.dx)<2],['left',m=>m.dx<-15&&Math.abs(m.dy)<2],['right',m=>m.dx>15&&Math.abs(m.dy)<2]]){
 const m=await measure(p,dir); chk('pan_normal_'+dir,ok(m),m);
}
// Simulate a 180-degree flipped canvas layer: visual direction must still match arrow
await p.evaluate(()=>{const st=document.createElement('style');st.id='v579-flip-sim';st.textContent='#brain-canvas{transform:rotate(180deg)!important}';document.head.appendChild(st);});
for(const [dir,ok] of [['up',m=>-m.dy<-15],['down',m=>-m.dy>15],['left',m=>-m.dx<-15],['right',m=>-m.dx>15]]){
 const m=await measure(p,dir); chk('pan_flipped_canvas_visual_'+dir,ok(m),m);
}
await p.evaluate(()=>{const st=document.getElementById('v579-flip-sim'); if(st) st.remove();});
await p.screenshot({path:ROOT+'/tests/v579_pan_after.png'});
// Touch context
const ctx2=await b.newContext({viewport:{width:800,height:360},deviceScaleFactor:2,hasTouch:true,isMobile:true});
const {p:p2,errs:e2}=await openPage(ctx2,'file://'+ROOT+'/dist/elbrus-1.html');
for(const dir of ['up','down','left','right']){
 await p2.evaluate(()=>{BRAIN.panX=0;BRAIN.panY=0;BRAIN.yaw=-0.38;BRAIN.pitch=0.15;BRAIN.lastInputAt=performance.now();}); await p2.waitForTimeout(70);
 const a=await p2.evaluate(()=>{const pts=BRAIN.lastPts||[];let sx=0,sy=0;for(const q of pts){sx+=q.x;sy+=q.y;}return {cx:sx/pts.length,cy:sy/pts.length};});
 const r=await p2.evaluate(d=>{const e=document.querySelector(`#brain-pan button[data-dir="${d}"]`).getBoundingClientRect();return {x:e.x+e.width/2,y:e.y+e.height/2};},dir);
 await p2.touchscreen.tap(r.x,r.y); await p2.waitForTimeout(120);
 const c=await p2.evaluate(()=>{const pts=BRAIN.lastPts||[];let sx=0,sy=0;for(const q of pts){sx+=q.x;sy+=q.y;}return {cx:sx/pts.length,cy:sy/pts.length};});
 const dx=c.cx-a.cx, dy=c.cy-a.cy; const ok=dir==='up'?dy<-15:dir==='down'?dy>15:dir==='left'?dx<-15:dx>15;
 chk('touch_pan_'+dir,ok,{dx,dy});
}
out.errors=[...errs,...e2]; out.ok=out.checks.every(c=>c.ok)&&out.errors.length===0; out.finishedAt=new Date().toISOString();
fs.writeFileSync(ROOT+'/tests/v579_top_pan_report.json',JSON.stringify(out,null,2));
console.log(`${out.ok?'ALL PASS':'FAILED'} ${out.checks.filter(c=>c.ok).length}/${out.checks.length} errors=${out.errors.length}`);
await b.close(); process.exit(out.ok?0:1);
