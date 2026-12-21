import fs from 'fs';
import pkg from '/opt/vm/preinstall/npm-global/lib/node_modules/playwright/index.js';
const {chromium}=pkg.default||pkg;
const ROOT='/home/user/Doubao/chats/38460859722799618';
const b=await chromium.launch({headless:true,executablePath:'/usr/local/bin/chromium',args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
const report={steps:[]}; const errs=[]; const step=(name,ok,extra)=>report.steps.push(Object.assign({name,ok:!!ok},extra||{}));
const ctx=await b.newContext({viewport:{width:1600,height:860}}); const p=await ctx.newPage();
p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://'+ROOT+'/dist/elbrus-1.html',{waitUntil:'load'});
await p.waitForFunction(()=>window.__elbrusSplash&&window.__elbrusSplash.ready(),null,{timeout:30000}).catch(()=>{});
await p.waitForTimeout(2600);
// 1 UI entry & generate
await p.locator('#btn-creator').click(); await p.waitForTimeout(300);
const contBtn=await p.evaluate(()=>!!document.getElementById('grow-continue-batch'));
await p.locator('#gtab-btn').click(); await p.waitForTimeout(200);
const paneInfo=await p.evaluate(()=>{const el=document.querySelector('#modal-creator .c-pane[data-pane="grow"]');return {text:el?el.innerText.slice(-420):'',cont:!!document.getElementById('grow-continue-batch')};});
await p.fill('#grow-prompt','这一款星际探索游戏'); await p.locator('#grow-go').click();
await p.waitForSelector('#modal-creator-run:not([hidden])',{timeout:8000});
await p.waitForSelector('#grow-refine-box',{timeout:5000}); await p.waitForTimeout(500);
const init=await p.evaluate(()=>{const g=window.__GROWER_ACTIVE__; const ws=Creator.getWorks(); return {title:g.title,rev:g.rev||0,seed:g.seed,input:g.input,win:g.win,layout:g.layout,haz:g.setup.hazards.length,goods:g.setup.goods.length,works:ws.length,workId:ws[0]&&ws[0].id,box:!!document.getElementById('grow-refine-box'),boxText:document.getElementById('grow-refine-box').innerText.slice(0,160)};});
step('continue_ui_entry',contBtn && paneInfo.cont && /对话式续作/.test(paneInfo.text) && init.box && /继续完善/.test(init.boxText),{paneInfo,init});
await p.screenshot({path:ROOT+'/tests/v572_refine_entry.png'});
// 2 first refinement: add Boss
await p.fill('#grow-refine-input','加一个Boss'); await p.locator('#grow-refine-go').click();
await p.waitForFunction(()=>window.__GROWER_ACTIVE__&&window.__GROWER_ACTIVE__.rev===1,null,{timeout:10000});
await p.waitForSelector('#grow-refine-box',{timeout:5000}); await p.waitForTimeout(500);
const r1=await p.evaluate(()=>{const g=window.__GROWER_ACTIVE__; const ws=Creator.getWorks(); return {rev:g.rev,title:g.title,boss:!!g.setup.boss,bossHp:g.setup.boss&&g.setup.boss.hp,hist:g.history&&g.history.length,works:ws.length,workId:ws[0]&&ws[0].id,workTitle:ws[0]&&ws[0].title,status:(document.getElementById('grow-refine-status')||{}).textContent||''};});
let f=await p.frame({name:'creator-game-frame'});
await f.locator('#ov-btn').click(); await p.waitForTimeout(250);
const pre=await f.evaluate(()=>window.__GAME_DEBUG__());
await p.keyboard.down('ArrowRight'); await p.waitForTimeout(700); await p.keyboard.up('ArrowRight'); await p.keyboard.press('Space'); await p.waitForTimeout(150);
const post=await f.evaluate(()=>window.__GAME_DEBUG__());
const moved=Math.abs(post.x-pre.x)>2||Math.abs(post.y-pre.y)>2||post.score>pre.score||post.goodsGot>pre.goodsGot||post.targetsDead>pre.targetsDead;
await p.screenshot({path:ROOT+'/tests/v572_refine_boss_play.png'});
step('refine_add_boss_play',r1.rev===1&&r1.boss&&r1.hist===1&&r1.works===init.works&&r1.workId===init.workId&&/已续作/.test(r1.status)&&post.t>pre.t+0.3&&moved&&f&&(await f.evaluate(()=>!!window.__GAME_DEBUG__().genome.setup.boss)),{r1,pre:{x:Math.round(pre.x),y:Math.round(pre.y),t:pre.t},post:{x:Math.round(post.x),y:Math.round(post.y),t:post.t,bossHp:post.bossHp,bossDead:post.bossDead},moved});
// 3 second & third turns in same game
await p.fill('#grow-refine-input','加两个敌人'); await p.locator('#grow-refine-go').click();
await p.waitForFunction(()=>window.__GROWER_ACTIVE__&&window.__GROWER_ACTIVE__.rev===2,null,{timeout:10000});
await p.waitForTimeout(500);
await p.fill('#grow-refine-input','加个护盾'); await p.locator('#grow-refine-go').click();
await p.waitForFunction(()=>window.__GROWER_ACTIVE__&&window.__GROWER_ACTIVE__.rev===3,null,{timeout:10000});
await p.waitForTimeout(500);
const r3=await p.evaluate(()=>{const g=window.__GROWER_ACTIVE__; return {rev:g.rev,title:g.title,input:g.input,win:g.win,layout:g.layout,haz:g.setup.hazards.length,goods:g.setup.goods.length,hp:g.playerHp,fail:g.fail,hist:g.history&&g.history.length,histText:g.history.map(x=>x.instruction+'→'+x.changes.join(',')),mech:g.mechanicKey.slice(0,110)};});
step('multi_turn_chain',r3.rev===3&&r3.haz>=init.haz+2&&r3.hist===3&&r3.input===init.input&&r3.win===init.win&&r3.layout===init.layout&&r3.fail.includes('hp')&&/R3/.test(r3.title),{initHaz:init.haz,r3});
// 4 unsupported instruction doesn't change version
await p.fill('#grow-refine-input','给我唱首歌'); await p.locator('#grow-refine-go').click(); await p.waitForTimeout(700);
const bad=await p.evaluate(()=>({rev:window.__GROWER_ACTIVE__.rev,status:(document.getElementById('grow-refine-status')||{}).textContent||'',box:!!document.getElementById('grow-refine-box')}));
step('reject_unrecognized_safely',bad.rev===3&&/未采纳|没识别/.test(bad.status)&&bad.box,{bad});
await p.evaluate(()=>Creator.closeRunModal()); await p.waitForTimeout(200);
// 5 reopen from works, continue again
await p.locator('#btn-creator').click(); await p.waitForTimeout(250);
await p.locator('.c-tab[data-tab="works"]').click(); await p.waitForTimeout(300);
const workBtn=p.locator('#creator-works-list button[data-act="play"]').first(); const hasWork=await workBtn.count(); if(hasWork) await workBtn.click();
await p.waitForSelector('#modal-creator-run:not([hidden])',{timeout:5000});
await p.waitForSelector('#grow-refine-box',{timeout:6000}); await p.waitForTimeout(400);
const reopened=await p.evaluate(()=>{const g=window.__GROWER_ACTIVE__;return {rev:g&&g.rev,title:g&&g.title,boxText:(document.getElementById('grow-refine-box')||{}).innerText||'',pal:g&&g.palette.name};});
await p.fill('#grow-refine-input','换个配色'); await p.locator('#grow-refine-go').click();
await p.waitForFunction(()=>window.__GROUND||window.__GROWER_ACTIVE__&&window.__GROWER_ACTIVE__.rev===4,null,{timeout:10000}).catch(()=>{});
await p.waitForTimeout(600);
const r4=await p.evaluate(()=>{const g=window.__GROWER_ACTIVE__; return {rev:g.rev,pal:g.palette.name,bg:g.bgStyle,hist:g.history.length,works:Creator.getWorks().length,workTitle:Creator.getWorks()[0].title};});
step('works_reopen_and_continue',hasWork>0&&reopened.rev===3&&/继续完善/.test(reopened.boxText)&&r4.rev===4&&r4.pal!==reopened.pal&&r4.hist===4&&r4.workTitle.includes('R4'),{hasWork,reopened,r4});
await p.evaluate(()=>Creator.closeRunModal()); await p.waitForTimeout(150);
// 6 UI batch 2000x4 = 8000 follow-ups
await p.locator('#btn-creator').click(); await p.waitForTimeout(250); await p.locator('#gtab-btn').click(); await p.waitForTimeout(150);
await p.locator('#grow-continue-batch').click();
await p.waitForFunction(()=>window.__GROWER_LAST_REFINE_REPORT__,null,{timeout:120000}); await p.waitForTimeout(350);
const batch=await p.evaluate(()=>({rep:window.__GROWER_LAST_REFINE_REPORT__,text:document.getElementById('grow-continue-report').innerText,status:document.getElementById('grow-continue-status').textContent}));
await p.screenshot({path:ROOT+'/tests/v572_refine_report.png'});
fs.writeFileSync(ROOT+'/tests/v572_continue_ui_report.json',JSON.stringify(batch.rep,null,2));
step('ui_batch_8000',batch.rep.pass&&batch.rep.chainsValid===2000&&batch.rep.turnsTotal===8000&&batch.rep.applied===7992&&batch.rep.autoWinRate===100&&batch.rep.crashes===0&&batch.rep.preservedRate===100&&/8000/.test(batch.text)&&/补丁生效并自动通关/.test(batch.text),{summary:{pass:batch.rep.pass,chains:batch.rep.chainsValid,turns:batch.rep.turnsTotal,applied:batch.rep.applied,appliedRate:batch.rep.appliedRate,autoWinRate:batch.rep.autoWinRate,rollback:batch.rep.rollback,unrecognized:batch.rep.unrecognized,noop:batch.rep.rejectedNoop,crashes:batch.rep.crashes,preservedRate:batch.rep.preservedRate,historyOK:batch.rep.historyOK,uniqueInitial:batch.rep.uniqueInitial,uniqueFinal:batch.rep.uniqueFinal,elapsedMs:batch.rep.elapsedMs,avgMs:batch.rep.avgMs,repairRounds:batch.rep.repairRounds,failSamples:batch.rep.failureSamples.length},text:batch.text.slice(0,500),status:batch.status});
await p.evaluate(()=>Creator.closeCreatorModal());
// 7 real browser refined samples
const samples=await p.evaluate(()=>{ const prompts=['这一款星际探索游戏','深海潜艇躲开危险收集能量','沙漠机械骆驼找水源','赛博快递员带着核心穿过城市','雨林里的发光甲虫清除障碍','失重空间站修电路','熔岩矿带坚持生存','极光观测站清除目标','午夜灯塔抵达终点','云端群岛收集全部星核']; const seq=[['加一个Boss','加两个敌人'],['加个护盾','加个Boss'],['加二段跳','加一个Boss'],['加传送门','磁吸收集'],['加一个追击怪','加个Boss']]; const out=[]; for(let i=0;i<12;i++){ let g=GameGrower.generate(prompts[i%prompts.length]+' #'+i, 88000+i*2311); const hist=[]; for(const ins of seq[i%seq.length]){ const r=GameRefiner.refine(g,ins,{skipBeforeSim:true}); hist.push({ins,ok:r.ok}); if(r.ok)g=r.g; } out.push({html:g.html,title:g.title,rev:g.rev||0,input:g.input,win:g.win,hist,size:g.html.length}); } return out; });
const sp=await ctx.newPage(); const serr=[]; sp.on('pageerror',e=>serr.push(e.message));
const sampleResults=[];
for(let i=0;i<samples.length;i++){
  serr.length=0; await sp.setContent(samples[i].html,{waitUntil:'load'}); await sp.waitForTimeout(120);
  const before=await sp.evaluate(()=>{window.__GAME_START__&&window.__GAME_START__(); return window.__GAME_DEBUG__();});
  await sp.keyboard.down('ArrowRight'); await sp.keyboard.down('ArrowUp');
  await sp.waitForFunction(()=>window.__GAME_DEBUG__&&window.__GAME_DEBUG__().t>=0.3,null,{timeout:4000}).catch(()=>{});
  await sp.keyboard.press('Space'); await sp.waitForTimeout(180); await sp.keyboard.up('ArrowRight'); await sp.keyboard.up('ArrowUp');
  const after=await sp.evaluate(()=>window.__GAME_DEBUG__());
  const canvas=await sp.evaluate(()=>{const c=document.querySelector('canvas');return c?{w:c.width,h:c.height}:null;});
  const moved=Math.abs(after.x-before.x)>2||Math.abs(after.y-before.y)>2||after.score>before.score||after.goodsGot>before.goodsGot||after.targetsDead>before.targetsDead;
  sampleResults.push({i,title:samples[i].title,rev:samples[i].rev,input:samples[i].input,win:samples[i].win,t:Number((after.t||0).toFixed(2)),moved,started:before.started,bossDead:after.bossDead,bossHp:after.bossHp,errors:serr.slice(0,2),canvas});
  if([0,1,2].includes(i)){ await sp.waitForTimeout(300); await sp.screenshot({path:ROOT+'/tests/v572_sample_'+i+'.png'}); }
}
const samplePass=sampleResults.filter(x=>x.canvas&&x.canvas.w===960&&x.canvas.h===540&&x.t>=0.25&&x.moved&&x.errors.length===0).length;
step('real_browser_refined_12',samplePass===12,{passed:samplePass,total:12,failed:sampleResults.filter(x=>!(x.canvas&&x.canvas.w===960&&x.canvas.h===540&&x.t>=0.25&&x.moved&&x.errors.length===0))});
await sp.close();
// 8 v5.71 batch regression still ok (small 2000)
const reg=await p.evaluate(()=>GameGrower.runBatch(2000));
step('v571_batch_regression',reg.ok&&reg.valid===2000&&reg.uniqueMechanicRate===100&&reg.uniqueFullRate===100&&reg.autoWinRate>=95,{valid:reg.valid,autoWinRate:reg.autoWinRate,uniqueMechanicRate:reg.uniqueMechanicRate,uniqueFullRate:reg.uniqueFullRate,nicheCount:reg.nicheCount});
report.samples=sampleResults; report.errs=errs.slice(0,10); report.ok=report.steps.every(x=>x.ok)&&report.errs.length===0;
fs.writeFileSync(ROOT+'/tests/v572_fix_report.json',JSON.stringify(report,null,2));
console.log(JSON.stringify({ok:report.ok,steps:report.steps.map(s=>({name:s.name,ok:s.ok})),errs:report.errs},null,1));
await ctx.close(); await b.close();
