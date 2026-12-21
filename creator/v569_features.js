/* ===== v5.69 接管滑动（方块光标）+ 邮箱更新日志 ===== */
(function(){
'use strict';
function esc(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

/* ---------- AutoSwipe: square cursor auto swipe demo + Android bridge ---------- */
window.AutoSwipe=(function(){
 const CARDS=[
  {t:'星环边境 · 3D 开放世界',s:'非火柴人精细主角 · AI NPC · 小地图 · 传送门',tag:'01 / OPEN WORLD',bg:'linear-gradient(155deg,#07101c 0%,#13283a 48%,#39251d 100%)',ac:'#ffb45e'},
  {t:'量子沙漠 · 引力折叠',s:'未来城市与环形行星 · 本机程序化概念图',tag:'02 / QUANTUM DESERT',bg:'linear-gradient(155deg,#180b08 0%,#3a1a10 55%,#7a3a1e 100%)',ac:'#ff8a4c'},
  {t:'反重力深海 · 发光鲸群',s:'生物发光森林与海底轨道站 · 1280×720',tag:'03 / ABYSS',bg:'linear-gradient(155deg,#03121c 0%,#0b3346 55%,#135a6b 100%)',ac:'#5fe3ff'},
  {t:'机械森林 · 轨道工厂',s:'本机 Canvas 程序化短片 · 离线可下载',tag:'04 / MACHINE FOREST',bg:'linear-gradient(155deg,#06130d 0%,#123221 58%,#2f5a35 100%)',ac:'#8fe36b'},
  {t:'硅基雪原 · 极光观测站',s:'未来题材 30 世界 × 20 玩法 × 10 风格 × 12 氛围',tag:'05 / SILICON SNOW',bg:'linear-gradient(155deg,#071521 0%,#16354d 58%,#3a6073 100%)',ac:'#9fe6ff'},
  {t:'曲率飞船 · 穿越星门',s:'WebM 程序化动画 · 可下载到本地',tag:'06 / WARP GATE',bg:'linear-gradient(155deg,#0a0618 0%,#211540 58%,#4a2a6b 100%)',ac:'#b79bff'}
 ];
 let modal=null, state={auto:false,interval:6000,idx:0,nextAt:0,timer:null,pauseUntil:0,token:0,drag:null,lastWheel:0,androidRunning:false};
 function $(id){ return document.getElementById(id); }
 function bridge(){ return window.AndroidAutoSwipe||null; }
 function setStatus(t){ const e=$('as-status'); if(e) e.textContent=t; }
 function renderCards(){
   const track=$('as-track'); if(!track) return;
   let h='';
   for(let i=0;i<CARDS.length;i++){ const c=CARDS[i];
     h+='<div class="as-card" style="background:'+c.bg+';--ac:'+c.ac+'">'+
        '<div class="as-stars"></div>'+
        '<div class="as-gridbg"></div>'+
        '<div class="as-card-inner"><div class="as-tag">'+esc(c.tag)+'</div><div class="as-title">'+esc(c.t)+'</div><div class="as-sub">'+esc(c.s)+'</div>'+
        '<div class="as-play"><span>▶</span> 播放中 · 方块光标自动上滑接管</div></div>'+
        '<div class="as-cardbar"><span id="as-count">'+(i+1)+' / '+CARDS.length+'</span><span class="as-pbar"><i id="as-progress"></i></span><span>手动滑动 = 自动让路 8s</span></div>'+
        '</div>';
   }
   track.innerHTML=h; render();
 }
 function render(){ const track=$('as-track'); const cursor=$('as-cursor'); if(track) track.style.transform='translateY(-'+(state.idx*100)+'%)'; const c=$('as-count'); if(c) c.textContent=(state.idx+1)+' / '+CARDS.length; if(cursor && !state.auto) cursor.style.opacity='0'; }
 function advance(dir){ state.idx=(state.idx+(dir||1)+CARDS.length)%CARDS.length; render(); state.lastAdvance=performance.now(); }
 function progressLoop(){
   try{
     const bar=$('as-progress'); if(bar){
       const now=performance.now(); let p=0;
       if(state.auto && now>=state.pauseUntil && state.nextAt>0){ p=Math.max(0,Math.min(1,1-(state.nextAt-now)/state.interval)); }
       bar.style.width=(p*100).toFixed(1)+'%';
       if(state.pauseUntil && now>=state.pauseUntil){ state.pauseUntil=0; if(state.auto) setStatus('自动接管恢复：方块光标继续上滑'); }
     }
   }catch(_){}
   requestAnimationFrame(progressLoop);
 }
 function arm(ms){ clearTimeout(state.timer); state.nextAt=performance.now()+ms; state.timer=setTimeout(onTick,ms); }
 function onTick(){
   if(!state.auto) return;
   if(performance.now()<state.pauseUntil){ arm(Math.max(100,state.pauseUntil-performance.now())); return; }
   autoSwipe(); arm(state.interval);
 }
 function autoSwipe(){
   const cursor=$('as-cursor'); if(!cursor) return;
   const tok=++state.token;
   cursor.style.transition='none'; cursor.style.top='76%'; cursor.style.opacity='1';
   requestAnimationFrame(function(){ requestAnimationFrame(function(){ if(tok!==state.token) return; cursor.style.transition='top .34s cubic-bezier(.2,.8,.2,1),opacity .2s'; cursor.style.top='22%'; }); });
   setTimeout(function(){
     if(tok!==state.token) return;
     advance(1); setStatus('方块光标上滑完成 → 下一条');
     setTimeout(function(){ if(tok===state.token) cursor.style.opacity='0'; },220);
   },350);
 }
 function manualSwipe(dir,source){
   if(state.drag===null && source==='wheel'){ const now=performance.now(); if(now-state.lastWheel<360) return; state.lastWheel=now; }
   state.token++; const cursor=$('as-cursor'); if(cursor){ cursor.style.transition='opacity .12s'; cursor.style.opacity='0'; }
   advance(dir||1);
   state.pauseUntil=performance.now()+8000;
   if(state.auto) arm(8000);
   setStatus('手动滑动（'+((dir||1)>0?'下一条':'上一条')+'）：自动接管让路 8 秒，之后自动恢复 · 不冲突');
 }
 function startDemo(){
   state.auto=true; state.pauseUntil=0; const btn=$('as-toggle'); if(btn){ btn.textContent='暂停自动接管'; btn.classList.add('on'); }
   setStatus('自动接管中：方块光标每 '+(state.interval/1000)+' 秒上滑一次；你随时可以手动滑动');
   arm(600);
 }
 function stopDemo(quiet){
   state.auto=false; clearTimeout(state.timer); state.nextAt=0; state.pauseUntil=0; state.token++;
   const cursor=$('as-cursor'); if(cursor) cursor.style.opacity='0';
   const btn=$('as-toggle'); if(btn){ btn.textContent='开始自动接管'; btn.classList.remove('on'); }
   if(!quiet) setStatus('已暂停自动接管（可随时重新开始；手动滑动仍可切换视频）');
 }
 function refreshAndroid(){
   const b=bridge(), btn=$('as-android'); if(!btn) return;
   if(!b){ btn.textContent='系统接管（仅安卓 APK）'; return; }
   let en=false,run=false; try{ en=b.isEnabled(); run=b.isRunning&&b.isRunning(); }catch(_){}
   state.androidRunning=!!run; btn.textContent=run?'停止系统接管':'系统接管抖音/快手';
   if(en&&!run&&$('as-status') && /无障碍/.test($('as-status').textContent||'')) setStatus('无障碍已开启，可点「系统接管抖音/快手」');
 }
 window.__elbrusAutoSwipeState=refreshAndroid;
 function toggleAndroid(){
   const b=bridge(); if(!b){ setStatus('网页版没有系统无障碍权限，不能直接控制抖音；先在上方演示流体验方块光标自动滑动，安卓 APK 可用系统接管。'); return; }
   let en=false; try{ en=b.isEnabled(); }catch(_){}
   if(!en){ try{ b.openSettings(); }catch(_){} setStatus('请到系统「无障碍」里开启「ЭЛЬБРУС-1 接管滑动」，返回后再点「系统接管抖音/快手」'); return; }
   if(state.androidRunning){ try{ b.stop(); }catch(_){} state.androidRunning=false; refreshAndroid(); setStatus('系统接管已停止'); return; }
   let r=''; try{ r=b.start(state.interval); }catch(_){ r='err'; }
   if(r==='ok'){ state.androidRunning=true; refreshAndroid(); setStatus('系统已接管：方块光标会在抖音/快手等应用里自动上滑；你手动滑动后让路 8 秒再恢复'); }
   else setStatus('系统接管启动失败：'+r);
 }
 function ensure(){
   if(modal){ return modal; }
   const wrap=document.createElement('div');
   wrap.innerHTML=''+
   '<div id="modal-autoswipe"><div class="as-box">'+
     '<div class="as-head"><span>АВТО-СВАЙП / 接管滑动 · 方块光标</span><button type="button" id="as-close">× 关闭</button></div>'+
     '<div class="as-body">'+
       '<div class="as-row">'+
         '<button type="button" id="as-toggle" class="primary">开始自动接管</button>'+
         '<label>间隔 <select id="as-interval"><option value="4000">4 秒</option><option value="6000" selected>6 秒</option><option value="10000">10 秒</option><option value="15000">15 秒</option></select></label>'+
         '<button type="button" id="as-android">系统接管抖音/快手</button>'+
         '<span id="as-status" class="as-status">待机：点「开始自动接管」看方块光标上滑</span>'+
       '</div>'+
       '<div class="as-feed" id="as-feed" tabindex="0" aria-label="接管滑动演示视频流"><div class="as-track" id="as-track"></div><div id="as-cursor" aria-hidden="true"></div></div>'+
       '<div class="as-hint">演示流可直接试：点击「开始自动接管」后白色方块光标会自动上滑切换视频；你也可以用鼠标滚轮、拖动或方向键 ↑↓ 手动滑动——手动操作时自动接管立刻让路 8 秒，然后自动恢复，两者不冲突。安卓 APK 中可由系统无障碍接管抖音/快手等应用，方块光标悬浮在屏幕上自动上滑，你手动滑动同样优先。</div>'+
     '</div>'+
   '</div></div>';
   document.body.appendChild(wrap); modal=document.getElementById('modal-autoswipe');
   const st=document.createElement('style'); st.id='autoswipe-style'; st.textContent=''+
   '#modal-autoswipe{position:fixed;inset:0;z-index:124;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:12px;font-family:var(--mono),ui-monospace,monospace}'+
   '#modal-autoswipe[hidden]{display:none!important}'+
   '#modal-autoswipe .as-box{width:760px;max-width:96vw;max-height:94vh;background:#141414;border:1px solid #777;color:#ddd;display:flex;flex-direction:column;overflow:hidden}'+
   '#modal-autoswipe .as-head{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#202020;border-bottom:1px solid #555;font-size:12px;letter-spacing:.04em}'+
   '#modal-autoswipe .as-head button{background:#222;color:#ddd;border:1px solid #555;padding:4px 9px;cursor:pointer}'+
   '#modal-autoswipe .as-body{padding:10px 12px;display:flex;flex-direction:column;gap:8px;overflow:auto}'+
   '#modal-autoswipe .as-row{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11.5px;color:#bbb}'+
   '#modal-autoswipe .as-row select{background:#0c0c0c;color:#eee;border:1px solid #444;font-family:inherit;font-size:11.5px;padding:5px 6px}'+
   '#modal-autoswipe button{background:#171717;color:#ddd;border:1px solid #4a4a4a;padding:6px 10px;cursor:pointer;font-family:inherit;font-size:11.5px}'+
   '#modal-autoswipe button.primary{background:#dcdcdc;color:#111;border-color:#fff;font-weight:700}'+
   '#modal-autoswipe button.on{background:#f0f0f0;color:#111;border-color:#fff}'+
   '#modal-autoswipe .as-status{flex:1;min-width:160px;color:#a9a9a9;font-size:11px;line-height:1.5}'+
   '#modal-autoswipe .as-hint{color:#9a9a9a;font-size:11px;line-height:1.7}'+
   '#modal-autoswipe .as-feed{position:relative;height:min(430px,52vh);min-height:280px;border:1px solid #4a4a4a;background:#05070b;overflow:hidden;touch-action:none;outline:none;cursor:grab}'+
   '#modal-autoswipe .as-feed:active{cursor:grabbing}'+
   '#modal-autoswipe .as-track{height:100%;transition:transform .36s cubic-bezier(.2,.8,.2,1);will-change:transform}'+
   '#modal-autoswipe .as-card{position:relative;height:100%;overflow:hidden;color:#fff}'+
   '#modal-autoswipe .as-stars{position:absolute;inset:0;background-image:radial-gradient(1.4px 1.4px at 12% 18%,#fff 50%,transparent 52%),radial-gradient(1.6px 1.6px at 78% 24%,#fff 50%,transparent 52%),radial-gradient(1.2px 1.2px at 34% 68%,#fff 50%,transparent 52%),radial-gradient(1.8px 1.8px at 66% 78%,#fff 50%,transparent 52%),radial-gradient(1.1px 1.1px at 88% 52%,#fff 50%,transparent 52%),radial-gradient(1.3px 1.3px at 22% 42%,#fff 50%,transparent 52%);opacity:.55;animation:as-twinkle 3.6s ease-in-out infinite alternate}'+
   '@keyframes as-twinkle{from{opacity:.32}to{opacity:.72}}'+
   '#modal-autoswipe .as-gridbg{position:absolute;left:-10%;right:-10%;bottom:-8%;height:44%;background:repeating-linear-gradient(90deg,transparent 0 34px,rgba(255,255,255,.075) 34px 35px),repeating-linear-gradient(0deg,transparent 0 26px,rgba(255,255,255,.06) 26px 27px);transform:perspective(340px) rotateX(58deg);opacity:.8}'+
   '#modal-autoswipe .as-card-inner{position:absolute;left:26px;right:26px;top:24px;z-index:2}'+
   '#modal-autoswipe .as-tag{font-size:10px;letter-spacing:.2em;color:var(--ac);opacity:.95;margin-bottom:10px}'+
   '#modal-autoswipe .as-title{font-size:clamp(22px,3.4vw,36px);font-weight:800;letter-spacing:.02em;text-shadow:0 4px 24px rgba(0,0,0,.65);line-height:1.15}'+
   '#modal-autoswipe .as-sub{margin-top:10px;font-size:12.5px;color:#e2e7ea;text-shadow:0 2px 10px #000}'+
   '#modal-autoswipe .as-play{display:inline-flex;align-items:center;gap:6px;margin-top:18px;padding:5px 10px;border:1px solid rgba(255,255,255,.45);background:rgba(0,0,0,.35);font-size:11px;color:#f2f2f2}'+
   '#modal-autoswipe .as-play span{color:var(--ac)}'+
   '#modal-autoswipe .as-cardbar{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;gap:10px;padding:9px 12px;background:linear-gradient(0deg,rgba(0,0,0,.72),rgba(0,0,0,0));font-size:10.5px;color:#d5dde2;z-index:2}'+
   '#modal-autoswipe .as-pbar{flex:1;height:3px;background:rgba(255,255,255,.25);display:block;overflow:hidden}'+
   '#modal-autoswipe .as-pbar i{display:block;height:100%;width:0;background:#fff}'+
   '#as-cursor{position:absolute;left:50%;top:72%;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid #fff;background:rgba(255,255,255,.18);box-shadow:0 0 0 2px #000,0 0 14px rgba(0,0,0,.65);z-index:5;pointer-events:none;opacity:0}'+
   '@media(max-width:760px){#modal-autoswipe .as-feed{height:38vh;min-height:220px}#modal-autoswipe .as-card-inner{left:16px;right:16px;top:16px}#modal-autoswipe .as-title{font-size:22px}}';
   document.head.appendChild(st);
   renderCards(); progressLoop();
   $('as-close').addEventListener('click', function(){ modal.hidden=true; stopDemo(true); });
   modal.addEventListener('click', function(e){ if(e.target===modal){ modal.hidden=true; stopDemo(true); } });
   $('as-toggle').addEventListener('click', function(){ if(state.auto) stopDemo(); else startDemo(); });
   $('as-interval').addEventListener('change', function(){ state.interval=Math.max(2000,Number(this.value)||6000); const b=bridge(); if(state.androidRunning&&b){ try{ b.start(state.interval); }catch(_){} } if(state.auto){ arm(state.interval); setStatus('间隔已改为 '+(state.interval/1000)+' 秒'); } });
   $('as-android').addEventListener('click', toggleAndroid);
   const feed=$('as-feed');
   feed.addEventListener('wheel', function(e){ e.preventDefault(); if(Math.abs(e.deltaY)>4) manualSwipe(e.deltaY>0?1:-1,'wheel'); }, {passive:false});
   feed.addEventListener('pointerdown', function(e){ state.drag={id:e.pointerId,y:e.clientY,x:e.clientX}; try{ feed.setPointerCapture(e.pointerId); }catch(_){} });
   feed.addEventListener('pointerup', function(e){ if(!state.drag||state.drag.id!==e.pointerId) return; const dy=e.clientY-state.drag.y; state.drag=null; if(Math.abs(dy)>32) manualSwipe(dy<0?1:-1,'drag'); });
   feed.addEventListener('pointercancel', function(){ state.drag=null; });
   feed.addEventListener('keydown', function(e){ if(e.key==='ArrowDown'){ e.preventDefault(); manualSwipe(1,'key'); } else if(e.key==='ArrowUp'){ e.preventDefault(); manualSwipe(-1,'key'); } });
   document.addEventListener('visibilitychange', function(){ if(!document.hidden) refreshAndroid(); });
   return modal;
 }
 function open(){ ensure(); modal.hidden=false; refreshAndroid(); setTimeout(function(){ try{ $('as-feed').focus(); }catch(_){} },60); }
 function stop(){ stopDemo(true); const b=bridge(); if(b){ try{ b.stop(); }catch(_){} state.androidRunning=false; refreshAndroid(); } }
 function wireTop(){ const b=document.getElementById('btn-autoswipe'); if(b&&!b.__asWired){ b.__asWired=true; b.addEventListener('click', function(){ open(); }); } }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', wireTop); else wireTop();
 setTimeout(wireTop,700);
 return {open:open, stop:stop, startDemo:startDemo, stopDemo:stopDemo, manualSwipe:manualSwipe, _state:function(){return {auto:state.auto,idx:state.idx,interval:state.interval,pauseUntil:state.pauseUntil,androidRunning:state.androidRunning};}};
})();

/* ---------- Mailbox / changelog next to left big names ---------- */
(function(){
 const UPDATES=[
  {v:'v5.72',date:'2026-12-22',title:'对话式续作：同一款游戏固定长大 + 每句自动试玩验收',items:[
   '试玩窗口里新增「继续完善」：生成初版后继续说「加两个敌人 / 加个Boss / 加二段跳 / 磁吸收集 / 难度低一点 / 换个配色」，会固定同一款 Genome 打补丁继续生长，不再重抽换游戏。',
   '每轮只改你提到的部分：新增敌人/星核/护盾/Boss/规则或调难度，保留原有操作、胜利条件、布局和已放置实体；新增可击败 BOSS 原子。',
   '补丁后自动玩家先试玩；未通关会先自动放宽修复，仍不过就回退上一版，不会把已能玩的游戏改坏；版本链自动记录并沿用同一作品记录。',
   '新增「2000 款 × 4 轮 = 8000 条续作指令」真实测试按钮，公开补丁应用率、自动通通过、回退与失败样本；版本保持 1.0.0（内部 v5.72，安卓 versionCode 2817）。'
  ]},
  {v:'v5.71',date:'2026-12-22',title:'无固定玩法模板游戏生长器 + 10000 候选真实自动试玩',items:[
   '创作工坊新增「无模板生长」：不套 11 类 2D / 3D 开放世界模板，从原子规则生长：7 种操作方式 × 6 种获胜规则 × 6 种布局 × 实体轨迹 × 规则子集 × 视觉原子；共享的只是渲染/碰撞/输入/存档底层。',
   '先自动试玩验收再交给你：每个候选都由同一原子规则引擎里的自动玩家真实跑通；点「生长并试玩」生成当前这一款，点「真实试玩 10000 个候选」可现场看指标和失败样本。',
   '真实测试口径（不是上亿/千亿次空喊）：本地真实生成 10000 个候选，有效生成 10000/10000；机制结构指纹去重 10000/10000（100%）；完整布局去重 10000/10000；自动试玩通过 9923/10000（99.23%），失败 64、自动玩家未完成 13；7 种操作 × 6 种获胜规则 = 42/42 生态位全覆盖；24 个真实浏览器页面样本全部可启动并响应按键。',
   '无模板生长作品同样自动存入「我的作品」，关闭/刷新后可继续游玩；原 11 类模板创作与 v5.70 修复保留不变。',
   '版本保持 1.0.0（内部 v5.71，安卓 versionCode 2816）。'
  ]},
  {v:'v5.70',date:'2026-12-22',title:'修复星际探索误判 + 顶栏收拢 + 游戏提示条不遮画面',items:[
   '修复题材误判：输入“这一款星际探索游戏”等星际/星系/宇宙/太空/银河探索类描述，现在直接生成 3D 开放世界探索游戏，不再降级为 2D 资源采集。',
   '修复标题残留：自动去掉“这一款/这款/一个/做”等口语前缀，标题只保留题材本身。',
   '顶栏收拢：把手册、AI底座、致敬、人民引擎收进“更多 ▾”下拉菜单；顶栏保留 接管、连点、创作、设置、＋新对话，宽屏不再挤满，手机端同步收紧。',
   '2D 游戏提示条改为底部固定半透明信息栏，不再悬在画面中央遮挡角色；触屏虚拟按键上移避开提示条；开场提示缩小并上移。',
   '版本保持 1.0.0（内部 v5.70，安卓 versionCode 2815）。'
  ]},
  {v:'v5.69',date:'2026-12-21',title:'修复保存/题材/显示 + 接管滑动 + 连点器 + 独立安装包',items:[
   '修复「保存到应用工坊无效果」：保存按钮直接写入本机「我的作品」，不再每次弹存储授权框；关闭预览、刷新或重启后都能点「继续游玩」。',
   '修复不同题材生成不正确：新增塔防、经营、卡牌、格斗、球赛 5 类真正可玩的玩法，共 11 类 2D + 3D 开放世界；修正“轨道”误判成竞速的问题。',
   '修复显示不完全：预览窗口加入「全屏」，手机横屏/小屏自动收紧标题与 HUD，虚拟按键不再遮挡提示条。',
   '传统连点器「连点」：先手动示范一遍点击/拖动，再由白色方块光标按原坐标复现；支持单次播放、循环开关、停止、保存操作/加载/删除，刷新后仍保留。',
   '方块光标「接管滑动」：内置演示视频流自动上滑；安卓 APK 可开启系统无障碍，在抖音/快手等应用里由悬浮方块光标自动上滑。',
   '手动优先、不冲突：你手动滑动/滚轮/拖动时，自动接管立即让路 8 秒，之后自动恢复。',
   '独立安装包：新增 android-app/creator-shell 构建模块；示例《平行镜海 · 跃迁平台》已打出独立 APK，并按“安装包 + 游玩视频 + 截图说明”交付。',
   '左侧大名字旁新增邮箱「✉ 更新」：打开就是更新日志（当前这一页）。',
   '版本保持 1.0.0（内部 v5.69，安卓 versionCode 2814）。'
  ]},
  {v:'v5.68',date:'2026-12-21',title:'本机创作工坊：游戏 / 照片 / 视频 / 网站',items:[
   '3D 开放世界：WebGL 第三人称、非火柴人精细人形主角、小地图、任务、传送门、AI NPC 接入主应用知识桥。',
   '另有 6 类 2D 玩法；未来题材目录 30 世界 × 20 玩法 × 10 风格 × 12 氛围 = 72,000 种组合。',
   '本机照片 1280×800 PNG、本机视频 1280×720 WebM；网站登录外开官方页面，不保存账号密码。',
   '6000 条未来题材批量实测全部成功（5000 条 2D + 1000 条 3D 开放世界，失败 0）。'
  ]},
  {v:'v5.67',date:'2026-12-21',title:'三维网络四向平移 + 批量绘制提速',items:[
   '三维网络右上角横排 4 个方块按钮 ↑ ↓ ← →：整体上下左右平移，不改旋转/俯仰/缩放；按住连续平移、轻点小步、双击复位。',
   '连线/节点/记忆改为 6 桶批量绘制；1500 节点 / 13283 连线 / 1200 记忆压测平均帧耗时 24.07ms → 12.74ms（约 1.89×）。'
  ]},
  {v:'v5.66',date:'2026-12-21',title:'问答兜底修复与国内外常识回归',items:[
   '修复历史/时代人物题敷衍回避与通用兜底模板；补齐国内外历史、地理、科学、文化、AI 日常知识。',
   '内置自检 176/176；466 + 426 + 1137 + 764 题与 134 条事实校验通过。'
  ]},
  {v:'v5.65',date:'2026-12-21',title:'时代知识守卫',items:[
   '「1941 年最强大的科学家是谁」等问题改为给出可核验的当时代背景与候选，不再用「我不懂/没查到」敷衍。'
  ]},
  {v:'v5.60',date:'2026-12-20',title:'黑白极简界面 · 记忆六角形 · 离线语音输入',items:[
   '纯黑白老式计算机风界面，三维代码意识空间与六角形记忆节点。',
   'APK 内置 Vosk 离线中文语音识别模型，本机采集与识别，不调用系统语音服务。'
  ]}
 ];
 function ensureMail(){
  let m=document.getElementById('modal-elbrus-mail'); if(m) return m;
  const wrap=document.createElement('div');
  wrap.innerHTML='<div id="modal-elbrus-mail"><div class="mail-box"><div class="mail-head"><span>ПОЧТА / 邮箱 · 更新了什么</span><button type="button" id="mail-close">× 关闭</button></div><div class="mail-body" id="mail-list"></div></div></div>';
  document.body.appendChild(wrap); m=document.getElementById('modal-elbrus-mail');
  const st=document.createElement('style'); st.id='elbrus-mail-style'; st.textContent=''+
  '#modal-elbrus-mail{position:fixed;inset:0;z-index:126;background:rgba(0,0,0,.88);display:flex;align-items:center;justify-content:center;padding:12px;font-family:var(--mono),ui-monospace,monospace}'+
  '#modal-elbrus-mail[hidden]{display:none!important}'+
  '#modal-elbrus-mail .mail-box{width:640px;max-width:96vw;max-height:90vh;background:#141414;border:1px solid #777;color:#ddd;display:flex;flex-direction:column;overflow:hidden}'+
  '#modal-elbrus-mail .mail-head{display:flex;justify-content:space-between;align-items:center;padding:8px 12px;background:#202020;border-bottom:1px solid #555;font-size:12px;letter-spacing:.04em}'+
  '#modal-elbrus-mail .mail-head button{background:#222;color:#ddd;border:1px solid #555;padding:4px 9px;cursor:pointer}'+
  '#modal-elbrus-mail .mail-body{padding:10px 12px;overflow:auto;display:flex;flex-direction:column;gap:8px}'+
  '#modal-elbrus-mail .mail-item{border:1px solid #3d3d3d;background:#101010;padding:9px 11px}'+
  '#modal-elbrus-mail .mail-item.new{border-color:#d0d0d0;background:#181818}'+
  '#modal-elbrus-mail .mail-top{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}'+
  '#modal-elbrus-mail .mail-ver{background:#e4e4e4;color:#111;font-weight:700;font-size:11px;padding:1px 6px}'+
  '#modal-elbrus-mail .mail-title{font-size:12.5px;color:#f0f0f0;font-weight:700}'+
  '#modal-elbrus-mail .mail-date{font-size:10px;color:#8d8d8d;margin-left:auto}'+
  '#modal-elbrus-mail .mail-item ul{margin:6px 0 0;padding-left:17px;color:#c4c4c4;font-size:11.5px;line-height:1.72}'+
  '#modal-elbrus-mail .mail-item li{margin:2px 0}'+
  '#modal-elbrus-mail .mail-foot{font-size:10.5px;color:#8d8d8d;line-height:1.6}'+
  '.mail-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:#fff;margin-left:2px;vertical-align:super;box-shadow:0 0 4px #fff}'+
  '.mail-btn{background:#1b1b1b;color:#f0f0f0;border:1px solid #777;cursor:pointer;font-family:var(--mono);line-height:1;padding:5px 8px;font-size:12px;white-space:nowrap}'+
  '.mail-btn:hover{border-color:#aaa;color:#fff}'+
  '.mail-btn.small{font-size:10px;padding:2px 5px}'+
  '.sid-name{display:flex;align-items:center;gap:6px}'+
  '@media(max-width:760px){.mail-btn{padding:2px 5px;font-size:11px}}';
  document.head.appendChild(st);
  let html='';
  for(let i=0;i<UPDATES.length;i++){ const u=UPDATES[i];
   html+='<div class="mail-item'+(i===0?' new':'')+'"><div class="mail-top"><span class="mail-ver">'+esc(u.v)+'</span><span class="mail-title">'+esc(u.title)+'</span><span class="mail-date">'+esc(u.date)+'</span></div><ul>';
   for(let j=0;j<u.items.length;j++) html+='<li>'+esc(u.items[j])+'</li>';
   html+='</ul></div>';
  }
  html+='<div class="mail-foot">这是本机保存的更新日志：只写已完成并通过测试的内容，不写做不到的承诺。当前发布版本 1.0.0（内部 v5.72）。</div>';
  document.getElementById('mail-list').innerHTML=html;
  document.getElementById('mail-close').addEventListener('click', function(){ m.hidden=true; });
  m.addEventListener('click', function(e){ if(e.target===m) m.hidden=true; });
  return m;
 }
 function markSeen(){ try{ localStorage.setItem('elbrus_mail_seen_v570','1'); }catch(_){} Array.prototype.forEach.call(document.querySelectorAll('.mail-dot'), function(d){ if(d&&d.parentNode) d.parentNode.removeChild(d); }); }
 function openMail(){ const m=ensureMail(); m.hidden=false; markSeen(); }
 window.openElbrusMail=openMail;
 function addEnvelope(){
  let unread=false; try{ unread=localStorage.getItem('elbrus_mail_seen_v570')!=='1'; }catch(_){}
  const dot=function(){ return unread?'<span class="mail-dot"></span>':''; };
  const bind=function(b){ if(!b||b.__mailBound) return; b.__mailBound=true; b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); openMail(); }); b.addEventListener('keydown', function(e){ e.stopPropagation(); }); };
  const brand=document.querySelector('#top .brand');
  if(brand && !document.getElementById('btn-mail-brand')){ const b=document.createElement('button'); b.type='button'; b.id='btn-mail-brand'; b.className='mail-btn small'; b.title='邮箱 · 更新了什么'; b.style.marginLeft='4px'; b.innerHTML='✉'+dot(); brand.appendChild(b); bind(b); }
  const nameEdit=document.getElementById('sid-name-edit');
  if(nameEdit && !document.getElementById('btn-mail-sid')){ const b=document.createElement('button'); b.type='button'; b.id='btn-mail-sid'; b.className='mail-btn'; b.title='邮箱 · 更新了什么'; b.setAttribute('aria-label','邮箱更新日志'); b.innerHTML='✉ 更新'+dot(); b.title='邮箱 · 更新了什么'; nameEdit.parentNode.insertBefore(b, nameEdit.nextSibling); bind(b); }
  const lmeta=document.querySelector('#self-id .sid-head .lmeta');
  if(lmeta && !document.getElementById('btn-mail-head')){ const b=document.createElement('button'); b.type='button'; b.id='btn-mail-head'; b.className='mail-btn small'; b.title='邮箱 · 更新了什么'; b.innerHTML='✉ 更新'+dot(); lmeta.insertBefore(b, lmeta.firstChild); bind(b); }
 }
 if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', addEnvelope); else addEnvelope();
 setTimeout(addEnvelope,600); setTimeout(addEnvelope,1600);
})();
})();
