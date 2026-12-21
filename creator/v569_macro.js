/* ===== v5.69 连点器：手动示范一遍 → 单次/循环复现 → 开关 → 保存操作 ===== */
(function(){
'use strict';
const KEY='elbrus_macro_v1';
const SLIDES=[
 {t:'星环边境 · 3D 开放世界',s:'示范点：点赞 / 下一条 / 在卡片上向上拖',bg:'linear-gradient(155deg,#07101c,#13283a 55%,#39251d)'},
 {t:'量子沙漠 · 引力折叠',s:'白色方块光标会按你示范的坐标复现',bg:'linear-gradient(155deg,#180b08,#3a1a10 55%,#7a3a1e)'},
 {t:'反重力深海 · 发光鲸群',s:'循环开关打开后反复执行，直到点「停止」',bg:'linear-gradient(155deg,#03121c,#0b3346 55%,#135a6b)'},
 {t:'机械森林 · 轨道工厂',s:'「保存操作」写入本机，刷新后仍可加载',bg:'linear-gradient(155deg,#06130d,#123221 55%,#2f5a35)'}
];
let st={recording:false,playing:false,loop:false,timer:null,runToken:0,steps:[],draft:[],down:null,lastTs:0,curId:'',pos:0,like:0,slide:0,cycles:0};
let modal=null,bound=false;
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function toastSafe(t){ try{ if(typeof toast==='function') toast(t); }catch(_){} }
function status(t){ const e=$('mc-status'); if(e) e.textContent=t; }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function loadSaved(){ try{ const a=JSON.parse(localStorage.getItem(KEY)||'[]'); return Array.isArray(a)?a:[]; }catch(_){ return []; } }
function writeSaved(a){ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(0,12))); return true; }catch(_){ return false; } }
function nowName(){ const d=new Date(); const p=function(n){return String(n).padStart(2,'0');}; return '操作 '+p(d.getHours())+':'+p(d.getMinutes())+':'+p(d.getSeconds()); }
function normX(x){ return clamp(x/window.innerWidth,0,1); }
function normY(y){ return clamp(y/window.innerHeight,0,1); }
function denormX(n){ return Math.round(n*window.innerWidth); }
function denormY(n){ return Math.round(n*window.innerHeight); }

function ensureModal(){
 if(document.getElementById('modal-macro')){ modal=document.getElementById('modal-macro'); return modal; }
 const w=document.createElement('div');
 w.id='modal-macro'; w.hidden=true;
 w.innerHTML=''+
  '<div class="mc-wrap">'+
   '<div class="mc-head" data-mc-ui><span>МАКРО / 连点器 · 先手动示范一遍 → 单次 / 循环 → 保存操作</span><button type="button" data-mc-ui id="mc-close">× 关闭</button></div>'+
   '<div class="mc-bar" data-mc-ui>'+
     '<button type="button" data-mc-ui id="mc-record" class="primary">● 开始示范</button>'+
     '<button type="button" data-mc-ui id="mc-run">▶ 开始</button>'+
     '<button type="button" data-mc-ui id="mc-loop">循环：关</button>'+
     '<button type="button" data-mc-ui id="mc-stop">■ 停止</button>'+
     '<button type="button" data-mc-ui id="mc-save">保存操作</button>'+
     '<button type="button" data-mc-ui id="mc-clear">清除重录</button>'+
   '</div>'+
   '<div class="mc-row" data-mc-ui>'+
     '<input id="mc-name" data-mc-ui maxlength="24" placeholder="操作名称（可不填）">'+
     '<select id="mc-saved" data-mc-ui><option value="">已保存操作（0）</option></select>'+
     '<button type="button" data-mc-ui id="mc-del">删除已选</button>'+
   '</div>'+
   '<div class="mc-statusrow" data-mc-ui><span id="mc-status">先点「开始示范」，在下面示范区里手动点一遍/拖一遍。</span><span id="mc-count">0 步</span></div>'+
   '<div class="mc-pad" id="mc-pad">'+
     '<div class="mc-feed" id="mc-feed" tabindex="0"><div class="mc-slide" id="mc-slide"></div><div class="mc-feedhint">示范区：点按钮，或在卡片上按住向上拖 = 滑动</div></div>'+
     '<div class="mc-btns">'+
       '<button type="button" id="mc-like">点赞 <b id="mc-like-n">0</b></button>'+
       '<button type="button" id="mc-next">下一条</button>'+
       '<button type="button" id="mc-shuffle">换色</button>'+
     '</div>'+
     '<div id="mc-steps" data-mc-ui>尚无步骤 · 示范时你点的按钮和拖过的滑动会按顺序列在这里</div>'+
   '</div>'+
   '<div class="mc-tip" data-mc-ui>说明：示范只记录本页里的点击/拖动坐标与间隔（忽略连点器自己的按钮）；「开始」会由白色方块光标按原坐标复现；「循环：开」会反复执行直到「停止」，关掉后「开始」= 单次执行；「保存操作」写入本机，刷新后仍可加载。</div>'+
  '</div>'+
  '<div id="mc-cursor" aria-hidden="true"></div>';
 document.body.appendChild(w); modal=w;
 const s=document.createElement('style'); s.id='elbrus-macro-style';
 s.textContent=''+
 '#modal-macro{position:fixed;inset:0;z-index:124;background:rgba(0,0,0,.55);display:flex;align-items:flex-start;justify-content:center;padding:56px 10px 12px;font-family:var(--mono),ui-monospace,monospace}'+
 '#modal-macro[hidden]{display:none!important}'+
 '#modal-macro .mc-wrap{width:640px;max-width:96vw;max-height:calc(100vh - 70px);overflow:auto;background:#141414;border:1px solid #888;color:#ddd;box-shadow:0 8px 30px rgba(0,0,0,.6)}'+
 '#modal-macro .mc-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;background:#202020;border-bottom:1px solid #555;font-size:12px;letter-spacing:.03em}'+
 '#modal-macro .mc-head button{background:#222;color:#ddd;border:1px solid #555;padding:4px 9px;cursor:pointer}'+
 '#modal-macro .mc-bar{display:flex;flex-wrap:wrap;gap:6px;padding:8px 10px;border-bottom:1px solid #333;background:#181818}'+
 '#modal-macro button{font-family:var(--mono),ui-monospace,monospace}'+
 '#modal-macro .mc-bar button,.mc-row button{background:#171717;color:#ddd;border:1px solid #555;padding:6px 10px;cursor:pointer;font-size:12px}'+
 '#modal-macro .mc-bar button.primary{background:#dcdcdc;color:#111;border-color:#fff;font-weight:700}'+
 '#modal-macro .mc-bar button.on{background:#fff;color:#111;border-color:#fff;font-weight:700}'+
 '#modal-macro .mc-bar button.rec{background:#fff;color:#111;border-color:#fff}'+
 '#modal-macro .mc-row{display:flex;gap:6px;padding:7px 10px;border-bottom:1px solid #333;flex-wrap:wrap}'+
 '#modal-macro .mc-row input{flex:1;min-width:120px;background:#0b0b0b;color:#eee;border:1px solid #444;padding:5px 8px;font-family:var(--mono);font-size:12px}'+
 '#modal-macro .mc-row select{background:#0b0b0b;color:#eee;border:1px solid #444;padding:5px 6px;font-family:var(--mono);font-size:11px;max-width:190px}'+
 '#modal-macro .mc-statusrow{display:flex;justify-content:space-between;gap:10px;padding:6px 10px;font-size:11px;color:#bcbcbc;border-bottom:1px solid #2c2c2c}'+
 '#modal-macro .mc-pad{padding:10px;display:flex;flex-direction:column;gap:8px}'+
 '#modal-macro .mc-feed{position:relative;height:150px;border:1px solid #555;overflow:hidden;touch-action:none;cursor:grab;user-select:none;background:#0b0b0b}'+
 '#modal-macro .mc-slide{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:12px 18px;color:#fff}'+
 '#modal-macro .mc-slide b{font-size:20px;letter-spacing:.03em;text-shadow:0 2px 10px rgba(0,0,0,.6)}'+
 '#modal-macro .mc-slide span{margin-top:6px;color:#d8e6ff;font-size:12px}'+
 '#modal-macro .mc-feedhint{position:absolute;left:8px;bottom:6px;color:#cfcfcf;font-size:10px;background:rgba(0,0,0,.5);padding:2px 6px;pointer-events:none}'+
 '#modal-macro .mc-btns{display:flex;gap:8px;flex-wrap:wrap}'+
 '#modal-macro .mc-btns button{flex:1;min-width:120px;background:#1b1b1b;color:#eee;border:1px solid #666;padding:10px 8px;font-size:13px;cursor:pointer}'+
 '#modal-macro .mc-btns button:active{background:#fff;color:#111}'+
 '#modal-macro .mc-btns b{display:inline-block;min-width:16px;color:#fff}'+
 '#modal-macro #mc-steps{padding:7px 9px;border:1px dashed #3d3d3d;background:#0d0d0d;color:#bdbdbd;font-size:11px;line-height:1.65;max-height:92px;overflow:auto;white-space:pre-wrap}'+
 '#modal-macro .mc-tip{padding:8px 11px 10px;border-top:1px solid #2c2c2c;color:#8f8f8f;font-size:10.5px;line-height:1.65}'+
 '#mc-cursor{position:fixed;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border:2px solid #fff;background:rgba(255,255,255,.15);box-shadow:0 0 0 2px #000,0 0 12px rgba(0,0,0,.6);z-index:2147483600;pointer-events:none;opacity:0}'+
 '#modal-macro.recording .mc-pad{outline:1px dashed #fff}'+
 '@media(max-width:760px){#modal-macro{padding:8px}#modal-macro .mc-wrap{max-height:96vh}#modal-macro .mc-feed{height:110px}#modal-macro .mc-slide b{font-size:16px}}';
 document.head.appendChild(s);
 wire();
 refreshFeed(); refreshSaved(''); refreshUI();
 return modal;
}

function wire(){
 if(bound) return; bound=true;
 $('mc-close').addEventListener('click', function(){ close(); });
 modal.addEventListener('click', function(e){ if(e.target===modal) close(); });
 $('mc-record').addEventListener('click', toggleRecord);
 $('mc-run').addEventListener('click', function(){ if(st.playing) stopPlayback(); else startPlayback(); });
 $('mc-loop').addEventListener('click', function(){ st.loop=!st.loop; updateLoopBtn(); status(st.loop?'循环已打开：点「开始」反复执行，直到点「停止」':'循环已关闭：点「开始」只执行一次'); });
 $('mc-stop').addEventListener('click', function(){ stopAll(); status('已停止'); });
 $('mc-clear').addEventListener('click', function(){ stopAll(); st.steps=[]; st.draft=[]; st.curId=''; st.like=0; st.slide=0; refreshFeed(); renderSteps(); refreshUI(); status('已清除步骤，点「开始示范」重新示范'); });
 $('mc-save').addEventListener('click', saveCurrent);
 $('mc-del').addEventListener('click', function(){ const id=$('mc-saved').value; if(!id){ status('先在下拉框里选一个已保存操作'); return; } const arr=loadSaved().filter(function(x){return x.id!==id;}); if(writeSaved(arr)){ if(st.curId===id) st.curId=''; refreshSaved(''); status('已删除选中的保存操作'); } else status('删除失败：本机存储不可用'); });
 $('mc-saved').addEventListener('change', function(){ loadById(this.value); });
 // demo pad interactions
 $('mc-like').addEventListener('click', function(){ st.like++; const e=$('mc-like-n'); if(e) e.textContent=String(st.like); });
 $('mc-next').addEventListener('click', function(){ st.slide=(st.slide+1)%SLIDES.length; refreshFeed(); });
 $('mc-shuffle').addEventListener('click', function(){ st.slide=Math.floor(Math.random()*SLIDES.length); refreshFeed(); });
 const feed=$('mc-feed'); let fd=null;
 feed.addEventListener('pointerdown', function(e){ fd={x:e.clientX,y:e.clientY,t:performance.now()}; });
 feed.addEventListener('pointerup', function(e){ if(!fd) return; const dx=e.clientX-fd.x, dy=e.clientY-fd.y; fd=null; if(Math.abs(dy)>24 || Math.abs(dx)>40){ st.slide=(st.slide+(dy<0||dx<0?1:-1)+SLIDES.length)%SLIDES.length; refreshFeed(); } });
 feed.addEventListener('pointercancel', function(){ fd=null; });
 // global recorder capture
 document.addEventListener('pointerdown', onPointerDown, true);
 document.addEventListener('pointerup', onPointerUp, true);
 document.addEventListener('pointercancel', function(){ st.down=null; }, true);
}

function refreshFeed(){
 const el=$('mc-slide'); if(!el) return;
 const c=SLIDES[st.slide%SLIDES.length];
 el.style.background=c.bg;
 el.innerHTML='<b>'+esc(c.t)+'</b><span>'+esc(c.s)+'</span><span style="font-size:10px;color:#aaa;margin-top:4px">示范卡片 '+(st.slide+1)+' / '+SLIDES.length+' · 点赞 '+st.like+'</span>';
}
function refreshSaved(selectId){
 const sel=$('mc-saved'); if(!sel) return;
 const arr=loadSaved(); const cur=selectId!=null?selectId:sel.value;
 let h='<option value="">已保存操作（'+arr.length+'）</option>';
 for(let i=0;i<arr.length;i++){ const a=arr[i]; h+='<option value="'+esc(a.id)+'">'+esc(a.name||'未命名')+' · '+(a.steps?a.steps.length:0)+' 步'+(a.loop?' · 循环':'')+'</option>'; }
 sel.innerHTML=h; if(cur) sel.value=cur;
}
function updateLoopBtn(){ const b=$('mc-loop'); if(!b) return; b.textContent=st.loop?'循环：开':'循环：关'; b.classList.toggle('on',!!st.loop); }
function updateRecBtn(){ const b=$('mc-record'); if(!b) return; b.textContent=st.recording?'■ 停止示范':'● 开始示范'; b.classList.toggle('rec',!!st.recording); if(modal) modal.classList.toggle('recording',!!st.recording); }
function refreshUI(){ updateLoopBtn(); updateRecBtn(); const c=$('mc-count'); if(c) c.textContent=st.steps.length+' 步'+(st.recording?' · 示范中':''); const r=$('mc-run'); if(r) r.textContent=st.playing?'⏸ 暂停/停止':'▶ 开始'; }
function renderSteps(){
 const box=$('mc-steps'); if(!box) return;
 const arr=st.recording?st.draft:st.steps;
 if(!arr.length){ box.textContent='尚无步骤 · 示范时你点的按钮和拖过的滑动会按顺序列在这里'; if($('mc-count')) $('mc-count').textContent='0 步'; return; }
 let lines=[]; for(let i=0;i<arr.length;i++){ const s=arr[i]; if(s.type==='swipe') lines.push(String(i+1).padStart(2,'0')+' 滑动 ('+Math.round(s.x1*100)+'%,'+Math.round(s.y1*100)+'%) → ('+Math.round(s.x2*100)+'%,'+Math.round(s.y2*100)+'%)'+(s.wait?' · 等 '+s.wait+'ms':'')); else lines.push(String(i+1).padStart(2,'0')+' 点击 ('+Math.round(s.x*100)+'%,'+Math.round(s.y*100)+'%)'+(s.wait?' · 等 '+s.wait+'ms':'')); }
 box.textContent=lines.join('\n'); const c=$('mc-count'); if(c) c.textContent=arr.length+' 步'+(st.recording?' · 示范中':'');
}

function toggleRecord(){
 if(st.recording) stopRecord(); else startRecord();
}
function startRecord(){
 stopPlayback(); st.draft=[]; st.steps=[]; st.curId=''; st.lastTs=0; st.recording=true;
 if($('mc-name')) $('mc-name').value='';
 status('示范中：请在下面示范区点击按钮、在卡片上拖动；完成后点「停止示范」');
 renderSteps(); refreshUI();
}
function stopRecord(){
 if(!st.recording) return;
 st.recording=false; st.down=null;
 st.steps=st.draft.slice(); st.draft=[]; st.lastTs=0;
 if(!st.steps.length){ status('没有录到操作：示范时请点一下示范区按钮，或在卡片上拖一下'); }
 else status('示范完成：共 '+st.steps.length+' 步 · 点「开始」复现（循环开关决定单次/循环），可点「保存操作」');
 renderSteps(); refreshUI();
}
function onPointerDown(e){
 if(!st.recording) return;
 const t=e.target; if(t && t.closest && t.closest('[data-mc-ui]')) return;
 if(e.pointerType==='mouse' && e.button!==0) return;
 st.down={x:e.clientX,y:e.clientY,t:performance.now()};
}
function onPointerUp(e){
 if(!st.recording) return;
 const t=e.target; if(t && t.closest && t.closest('[data-mc-ui]')){ st.down=null; return; }
 const d=st.down; st.down=null; if(!d) return;
 const now=performance.now(); const dt=now-d.t; const dx=e.clientX-d.x, dy=e.clientY-d.y;
 const dist=Math.sqrt(dx*dx+dy*dy);
 const wait=st.draft.length?clamp(Math.round(d.t-(st.lastTs||d.t)),0,5000):0;
 if(dist>12 || dt>520){
   st.draft.push({type:'swipe',x1:normX(d.x),y1:normY(d.y),x2:normX(e.clientX),y2:normY(e.clientY),duration:clamp(Math.round(dt),220,1400),wait:wait});
 } else {
   st.draft.push({type:'click',x:normX(d.x),y:normY(d.y),wait:wait});
 }
 st.lastTs=now; renderSteps();
}
function setCursor(x,y,show){ const c=$('mc-cursor'); if(!c) return; c.style.left=x+'px'; c.style.top=y+'px'; if(show) c.style.opacity='1'; }
function hideCursor(){ const c=$('mc-cursor'); if(c) c.style.opacity='0'; }
function fire(target,type,x,y,extra){
 const opt=Object.assign({bubbles:true,cancelable:true,composed:true,view:window,clientX:x,clientY:y,screenX:x,screenY:y,button:0,buttons:(type.indexOf('down')>=0||type==='pointermove'||type==='mousemove')?1:0,pointerId:77,pointerType:'mouse',isPrimary:true},extra||{});
 try{
   let ev;
   if(type.indexOf('pointer')===0 && typeof PointerEvent==='function') ev=new PointerEvent(type,opt);
   else ev=new MouseEvent(type.replace('pointer','mouse'),opt);
   target.dispatchEvent(ev);
 }catch(_){ try{ target.dispatchEvent(new MouseEvent(type.replace('pointer','mouse'),opt)); }catch(__){} }
}
function executeStep(step,done){
 const token=st.runToken;
 if(token!==st.runToken){ return; }
 if(step.type==='swipe'){
   const x1=denormX(step.x1), y1=denormY(step.y1), x2=denormX(step.x2), y2=denormY(step.y2);
   const target=document.elementFromPoint(x1,y1)||document.body;
   const dur=clamp(Number(step.duration)||420,160,1500); const t0=performance.now();
   setCursor(x1,y1,true);
   fire(target,'pointerdown',x1,y1); fire(target,'mousedown',x1,y1);
   (function move(){
     if(token!==st.runToken) return;
     const p=clamp((performance.now()-t0)/dur,0,1); const x=x1+(x2-x1)*p, y=y1+(y2-y1)*p;
     setCursor(x,y,true);
     fire(target,'pointermove',x,y); fire(target,'mousemove',x,y);
     if(p<1) requestAnimationFrame(move);
     else { fire(target,'pointerup',x2,y2); fire(target,'mouseup',x2,y2); setTimeout(function(){ if(token===st.runToken) done(); },60); }
   })();
 } else {
   const x=denormX(step.x), y=denormY(step.y);
   const target=document.elementFromPoint(x,y)||document.body;
   setCursor(x,y,true);
   fire(target,'pointerdown',x,y); fire(target,'mousedown',x,y);
   setTimeout(function(){ if(token!==st.runToken) return; fire(target,'pointerup',x,y); fire(target,'mouseup',x,y); fire(target,'click',x,y,{detail:1}); setTimeout(function(){ if(token===st.runToken) done(); },80); },60);
 }
}
function startPlayback(){
 if(st.recording) stopRecord();
 if(!st.steps.length){ status('还没有步骤：先点「开始示范」并在示范区里手动示范一遍'); return; }
 stopPlayback(); st.playing=true; st.cycles=0; st.runToken++; const token=st.runToken;
 status(st.loop?'循环播放中（循环：开）…':'单次播放中…'); refreshUI();
 let i=0;
 function next(){
   if(token!==st.runToken || !st.playing) return;
   if(i>=st.steps.length){
     st.cycles++;
     if(st.loop){ i=0; st.timer=setTimeout(next,450); status('循环播放中 · 已执行 '+st.cycles+' 轮 · 点「停止」结束'); }
     else { st.playing=false; st.timer=null; refreshUI(); setTimeout(function(){ if(token===st.runToken && !st.playing) hideCursor(); },260); status('单次播放完成（共 '+st.steps.length+' 步）'); }
     return;
   }
   const s=st.steps[i++];
   const run=function(){ if(token!==st.runToken) return; executeStep(s,function(){ if(token!==st.runToken) return; st.timer=setTimeout(next,40); }); };
   if(s.wait>0) st.timer=setTimeout(run,Math.min(5000,s.wait)); else run();
 }
 next();
}
function stopPlayback(){
 st.runToken++; st.playing=false; if(st.timer){ clearTimeout(st.timer); st.timer=null; } hideCursor(); refreshUI();
}
function stopAll(){ if(st.recording) stopRecord(); stopPlayback(); }
function saveCurrent(){
 if(!st.steps.length){ status('没有可保存的步骤：先示范一遍'); return; }
 const name=($('mc-name')&&$('mc-name').value||'').trim() || nowName();
 const arr=loadSaved(); let id=st.curId;
 if(id){ const k=arr.findIndex(function(x){return x.id===id;}); if(k>=0){ arr[k].name=name; arr[k].steps=st.steps.slice(); arr[k].loop=!!st.loop; arr[k].updatedAt=Date.now(); } else id=''; }
 if(!id){ id='m'+Date.now().toString(36)+Math.floor(Math.random()*99); arr.unshift({id:id,name:name,steps:st.steps.slice(),loop:!!st.loop,createdAt:Date.now()}); }
 st.curId=id;
 if(writeSaved(arr)){ if($('mc-name')) $('mc-name').value=name; refreshSaved(id); status('已保存「'+name+'」· '+st.steps.length+' 步 · 刷新后仍可加载'); toastSafe('操作已保存到本机'); }
 else status('保存失败：本机存储不可用或已满');
}
function loadById(id){
 if(!id) return;
 const a=loadSaved().find(function(x){return x.id===id;}); if(!a) return;
 stopAll(); st.steps=Array.isArray(a.steps)?a.steps.slice():[]; st.curId=a.id; st.loop=!!a.loop; if($('mc-name')) $('mc-name').value=a.name||''; refreshSaved(id); renderSteps(); refreshUI(); status('已加载「'+a.name+'」· '+st.steps.length+' 步'+(st.loop?' · 循环开启':' · 循环关闭'));
}
function open(){ ensureModal(); modal.hidden=false; refreshSaved(''); refreshUI(); }
function close(){ stopAll(); if(modal) modal.hidden=true; }
// topbar widget
function wireTop(){ const b=document.getElementById('btn-macro'); if(b && !b.__mcWired){ b.__mcWired=true; b.addEventListener('click', function(e){ e.preventDefault(); open(); }); } }
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', wireTop); else wireTop();
setTimeout(wireTop,700);
window.MacroLab={open:open,close:close,startRecord:startRecord,stopRecord:stopRecord,startPlayback:startPlayback,stopPlayback:stopPlayback,saveCurrent:saveCurrent,loadById:loadById,getState:function(){return {recording:st.recording,playing:st.playing,loop:st.loop,steps:st.steps.slice(),draft:st.draft.slice(),curId:st.curId,like:st.like,slide:st.slide,cycles:st.cycles};},getSaved:loadSaved};
})();