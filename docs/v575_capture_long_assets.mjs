import fs from 'fs';
import pw from '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pw;
const ROOT='/home/user/Doubao/chats/38460859722799618';
const OUT=ROOT+'/tests/v575_long_assets';
const b=await chromium.launch({headless:true,executablePath:'/usr/local/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const errs=[];
// ---------- left: real 3D neural network frames 640x720 ----------
{
  const ctx=await b.newContext({viewport:{width:640,height:720},deviceScaleFactor:1});
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push('net:'+e));
  await p.goto('file://'+ROOT+'/dist/elbrus-1.html',{waitUntil:'load'});
  await p.waitForFunction(()=>typeof BRAIN!=='undefined' && !document.body.classList.contains('boot-lock'),null,{timeout:25000});
  await p.addStyleTag({content:'#rotate{display:none!important} #app{display:flex!important}'});
  await p.evaluate(()=>{
    window.__ghAutoOff=true;
    try{ window.brainSync=function(){}; }catch(_){}
    if(window.BRAIN && BRAIN.timer) clearInterval(BRAIN.timer);
    const top=document.getElementById('top'); if(top) top.style.display='none';
    document.querySelector('main').style.gridTemplateColumns='1fr 0px';
    const right=document.getElementById('right'); if(right) right.style.display='none';
    const left=document.getElementById('left'); if(left){ left.style.width='100%'; left.style.gridColumn='1 / -1'; left.style.height='720px'; left.style.minHeight='720px'; overflow='hidden'; }
    const log=document.getElementById('log'); if(log) log.style.display='none';
    const bp=document.getElementById('brain-panel'); if(bp){ bp.style.flex='1 1 auto'; bp.style.height='670px'; }
    try { BRAIN.graph=brainBuildPure(120,20261222,null,[]); BRAIN.growFrom=0; BRAIN.growAt=0; BRAIN.selected=null; BRAIN.zoom=1.25; BRAIN.panX=-15; BRAIN.panY=-5; } catch(e){ console.log('BRAIN setup err',String(e)); }
  });
  await p.waitForTimeout(650);
  for(let i=0;i<36;i++){
    const yaw=-0.85 + i*(Math.PI*2/36);
    const pitch=0.12 + 0.16*Math.sin(i*(Math.PI*2/36)*2);
    const px=-25 + 35*Math.cos(i*(Math.PI*2/36));
    const py=-8 + 16*Math.sin(i*(Math.PI*2/36)*1.5);
    await p.evaluate(({yaw,pitch,px,py})=>{ const d=BRAIN.drawCount||0; BRAIN.yaw=yaw; BRAIN.pitch=pitch; BRAIN.panX=px; BRAIN.panY=py; BRAIN.lastInputAt=performance.now(); window.__netNeed=(window.__netNeed||0)+1; }, {yaw,pitch,px,py});
    await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    await p.waitForTimeout(35);
    await p.screenshot({path:OUT+'/net_'+String(i).padStart(2,'0')+'.png'});
  }
  await ctx.close();
}
// ---------- right: real GitHub fuzzy search / download / evolve frames 640x720 ----------
{
  const ctx=await b.newContext({viewport:{width:640,height:720},deviceScaleFactor:1});
  const p=await ctx.newPage(); p.on('pageerror',e=>errs.push('gh:'+e));
  await p.goto('file://'+ROOT+'/dist/elbrus-1.html',{waitUntil:'load'});
  await p.waitForFunction(()=>typeof GHSKILL!=='undefined' && !document.body.classList.contains('boot-lock'),null,{timeout:25000});
  await p.waitForTimeout(2500);
  await p.evaluate(()=>{ window.__ghAutoOff=true; });
  await p.evaluate(()=>GHSKILL.reset());
  await p.evaluate(()=>GHSKILL.syncNow());
  await p.evaluate(()=>{ document.getElementById('btn-foundation').click(); document.getElementById('ghskills-open').click(); });
  await p.waitForTimeout(400);
  await p.addStyleTag({content:`
    #top{display:none!important}
    #ghskills-modal{padding:0!important;align-items:stretch!important;justify-content:flex-start!important;background:#0a0a0a!important;display:block!important}
    #ghskills-modal[hidden]{display:none!important}
    #ghskills-modal .gbox{width:640px!important;max-width:640px!important;height:720px!important;max-height:720px!important;border:0!important;overflow:hidden!important}
    #ghskills-modal .modal-head{padding:9px 12px!important}
    #ghskills-modal .gbody{padding:9px 10px!important;font-size:12px!important;line-height:1.58!important;height:676px!important;overflow:hidden!important}
    #ghskills-modal .gstat{padding:7px 9px!important;font-size:11.5px!important}
    #ghskills-modal .gsearch input{padding:6px 8px!important}
    #ghskills-modal .glist{max-height:255px!important;overflow:hidden!important}
    #ghskills-modal .gitem{padding:5px 7px!important}
    #ghskills-modal .glog{margin-top:5px!important;max-height:70px;overflow:hidden}
  `});
  await p.waitForTimeout(500);
  await p.screenshot({path:OUT+'/gh_00_synced.png'});
  const queries=[
    ['gh_01_mitnc','反对claude的许可证'],
    ['gh_02_python','python 忽略规则'],
    ['gh_03_java','java 忽略文件'],
    ['gh_04_access','无障碍'],
    ['gh_05_repo','the-shop/mitnc'],
    ['gh_06_raw','https://raw.githubusercontent.com/the-shop/mitnc/main/LICENSE'],
    ['gh_07_docs','最大开源网站 开源文档']
  ];
  for(const [name,q] of queries){
    await p.fill('#ghskills-query',''); await p.fill('#ghskills-query',q);
    await p.click('#ghskills-search-btn');
    await p.waitForFunction(()=>/已找到并下载|未找到|下载失败/.test((document.getElementById('ghskills-search-result')||{}).textContent||''),null,{timeout:20000}).catch(()=>{});
    await p.waitForTimeout(400);
    const txt=await p.evaluate(()=>(document.getElementById('ghskills-search-result')||{}).textContent||'');
    console.log(name, txt.slice(0,90));
    await p.screenshot({path:OUT+'/'+name+'.png'});
  }
  await p.evaluate(()=>{ const b=document.getElementById('ghskills-evolve'); if(b) b.click(); });
  await p.waitForTimeout(400);
  await p.screenshot({path:OUT+'/gh_08_evolved.png'});
  // also capture a list scrolled mid view
  await p.evaluate(()=>{ const l=document.getElementById('ghskills-list'); if(l) l.scrollTop=180; });
  await p.waitForTimeout(250);
  await p.screenshot({path:OUT+'/gh_09_list.png'});
  await ctx.close();
}
await b.close();
fs.writeFileSync(OUT+'/capture_report.json',JSON.stringify({ok:errs.length===0,errors:errs,frames:fs.readdirSync(OUT).filter(x=>x.endsWith('.png')).length},null,2));
console.log('captured',fs.readdirSync(OUT).filter(x=>x.endsWith('.png')).length,'frames errors',errs.length,errs.slice(0,3));
