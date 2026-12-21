import fs from 'fs';
import pkg from '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
const { chromium } = pkg.default || pkg;
const ROOT='/home/user/Doubao/chats/38460859722799618';
const old=fs.readFileSync(ROOT+'/dist/elbrus-1.v5.76.bak.html','utf8');
const oldFav=(old.match(/<link rel="icon" type="image\/png" href="([^"]+)"/)||[])[1];
const out={ok:false,checks:[],errors:[],startedAt:new Date().toISOString()};
const chk=(name,ok,detail)=>{out.checks.push({name,ok:!!ok,detail});console.log(ok?'PASS':'FAIL',name,ok?'':JSON.stringify(detail));};
const b=await chromium.launch({headless:true,executablePath:'/usr/local/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1200,height:720}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.goto('file://'+ROOT+'/dist/elbrus-1.html');
await p.waitForFunction(()=>typeof GHSKILL!=='undefined' && !document.body.classList.contains('boot-lock'),null,{timeout:25000});
await p.evaluate(()=>{ window.__ghAutoOff=true; try{window.brainSync=function(){}}catch(_){}; if(window.BRAIN&&BRAIN.timer)clearInterval(BRAIN.timer); });
await p.waitForTimeout(250);
const snap=()=>p.evaluate(()=>{
  const brand=document.querySelector('#top .brand');
  const gear=brand.querySelector('.gear');
  const fav=document.querySelector('link[rel="icon"]');
  const sid=document.getElementById('sid-avatar');
  const call=document.getElementById('call-avatar');
  return {
    fav:fav?fav.getAttribute('href'):'',
    gearText:gear?gear.textContent.trim():'', gearOpacity:gear?getComputedStyle(gear).opacity:'', gearW:gear?gear.offsetWidth:0, gearH:gear?gear.offsetHeight:0,
    brandImg:!!brand.querySelector('img'), brandName:(document.getElementById('brand-name')||{}).textContent||'',
    sidSvg:!!(sid&&sid.querySelector('svg')), sidCore:!!(sid&&sid.innerHTML.includes('sidAvCore')), sidImg:!!(sid&&sid.querySelector('img')),
    callSvg:!!(call&&call.querySelector('svg')), callCore:!!(call&&call.innerHTML.includes('callAvCore')), callImg:!!(call&&call.querySelector('img')), callW:call&&call.querySelector('svg')?call.querySelector('svg').getBoundingClientRect().width:0
  };
});
const r=await snap();
chk('favicon_exact_v576_old', r.fav===oldFav, {now:(r.fav||'').slice(0,60),old:(oldFav||'').slice(0,60),sameLen:r.fav===oldFav});
chk('brand_gear_visible_as_before', r.gearText==='⚙' && r.gearOpacity==='1' && r.gearW>=8 && r.gearH>=12 && !r.brandImg, r);
chk('brand_name_kept', r.brandName==='ЭЛЬБРУС-1', r.brandName);
chk('self_id_old_sapphire_svg_restored', r.sidSvg && r.sidCore && !r.sidImg, r);
await p.screenshot({path:ROOT+'/tests/v578_avatar_ui.png'});
await p.evaluate(()=>{ try{if(typeof openCall==='function') openCall('phone');}catch(_){} });
await p.waitForTimeout(350);
const rc=await snap();
chk('call_old_sapphire_svg_restored', rc.callSvg && rc.callCore && !rc.callImg && rc.callW===150, rc);
await p.screenshot({path:ROOT+'/tests/v578_call_avatar.png'});
const noVar=await p.evaluate(()=>typeof window.__ELBRUS_AVATAR__==='undefined' && !document.getElementById('brand-avatar') && !document.getElementById('sid-avatar-img'));
chk('v577_chip_avatar_code_removed', noVar, noVar);
out.errors=errs; out.ok=out.checks.every(c=>c.ok)&&errs.length===0; out.finishedAt=new Date().toISOString();
fs.writeFileSync(ROOT+'/tests/v578_avatar_revert_report.json',JSON.stringify(out,null,2));
console.log(`${out.ok?'ALL PASS':'FAILED'} ${out.checks.filter(c=>c.ok).length}/${out.checks.length} errors=${errs.length}`);
await b.close(); process.exit(out.ok?0:1);
