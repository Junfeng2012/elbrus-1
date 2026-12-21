/* ================= ELBRUS CREATOR · 本机创作工坊（游戏 / 照片 / 视频 / 网站） ================= */
window.Creator = (function(){
'use strict';
const OPENWORLD_TEMPLATE = __OPENWORLD_TEMPLATE__;
const ARCADE_TEMPLATE = __ARCADE_TEMPLATE__;

function escHtml(s){ return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;'); }
function safeJson(v){ return JSON.stringify(v).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029'); }
function clamp(v,a,b){ return Math.max(a,Math.min(b,v)); }
function hash32(s){ let h=2166136261>>>0; s=String(s||''); for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); } return h>>>0; }
function seeded(seed){ let a=seed>>>0; return function(){ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^(t>>>15),t|1); t^=t+Math.imul(t^(t>>>7),t|61); return ((t^(t>>>14))>>>0)/4294967296; }; }
function pick(arr,seed){ return arr[seed % arr.length]; }

const WORLDS=['星环边境','戴森球残骸','量子沙漠','反重力群岛','硅基深海','轨道垃圾场','时间褶皱峡谷','月球背面的花园','暗物质农场','光年车站','生物发光森林','机械云海','引力井都市','太阳帆牧场','零点图书馆','脉冲星集市','磁暴平原','纳米修复沼泽','太空鲸墓地','硅基雪原','平行镜海','熵减花园','亚空间港口','第九轨道城','记忆冰原','夸克矿山','仿生珊瑚海','折叠城市','黑洞观测站','曲率公路'];
const MECHANICS=['引力折叠平台跳跃','光路校准解谜','星舰弹幕护航','量子采集与风暴躲避','音波共鸣节奏','曲率公路竞速','时空折叠跑酷','AI 人格博弈','纳米生态培育','轨道塔防','梦境拼图','熵账簿经营','机器人编队指挥','黑洞打捞','相位潜行','记忆交换','反重力球赛','引力弹弓飞行','纸片维度切换','时间回溯解谜'];
const STYLES=['生物发光','粗野主义','复古未来主义','晶体极简','液态金属','低多边形','全息水墨','轨道工业','霓虹废土','白盒原型'];
const MOODS=['冷冽','宁静','史诗','诡谲','明亮','孤独','炽热','梦幻','紧张','荒诞','肃穆','轻盈'];
const VALID_MODES=['collect','shooter','platformer','puzzle','rhythm','racer','towerdef','manage','card','fight','sport','openworld'];
const MODE_LABEL={collect:'星域探索 / 采集',shooter:'舰队弹幕',platformer:'跃迁平台',puzzle:'光路解谜',rhythm:'音波节奏',racer:'轨道竞速',towerdef:'轨道塔防',manage:'未来农场经营',card:'卡牌策略',fight:'机甲格斗',sport:'引力球赛',openworld:'3D 开放世界'};
const MODE_SUB={collect:'资源收集 + 躲避巡游者',shooter:'移动射击 + 护盾',platformer:'跳跃 + 能量核心 + 信标',puzzle:'翻转光路 + 目标图案',rhythm:'轨道命中 + 节奏',racer:'变道 + 能量舱 + 脉冲加速',towerdef:'建造炮塔 + 拦截敌群',manage:'播种 + 收获 + 扩张',card:'三路出牌 + 驻防反攻',fight:'近身格斗 + 血条对决',sport:'移动 + 射门 + 三球制胜',openworld:'第三人称 3D · 精细主角 · AI NPC · 小地图 · 任务'};
const MODE_HINT2D={collect:'收集 20 枚资源核心',shooter:'击落 25 个目标',platformer:'收集 12 枚能量并抵达信标',puzzle:'校准 3 轮光路',rhythm:'命中 24 个光点',racer:'收集 20 个能量舱',towerdef:'击杀 18 个敌人',manage:'收获 12 次作物',card:'击退 12 个敌军',fight:'击败对手',sport:'先进 3 球'};

const PALETTES=[
 {key:'starfall',kw:['星','宇宙','银河','轨道','太空','行星','开放世界','环','月','光年'],accentHex:'#ffb45e',accentRGB:[1,.70,.37],pal:{skyTop:[.018,.026,.075],skyMid:[.12,.075,.19],horizon:[.82,.47,.35],fog:[.44,.34,.40],sun:[1.0,.78,.52],water:[.05,.36,.46],grassA:[.13,.36,.31],grassB:[.30,.52,.37],sand:[.66,.57,.42],rock:[.33,.36,.42],snow:[.86,.91,.95],accent:[1,.70,.37],cyan:[.27,.78,1.0]},pal2:{bg1:'#07101c',bg2:'#13283a',accent:'#ffb45e',accent2:'#5fd6ff',enemy:'#ff5f6d',orb:'#ffd166',goal:'#7cf2c8'}},
 {key:'abyss',kw:['海','深海','水','鲸','珊瑚','渊','潮','湾'],accentHex:'#5fe3ff',accentRGB:[.37,.89,1],pal:{skyTop:[.008,.035,.075],skyMid:[.03,.13,.20],horizon:[.16,.52,.58],fog:[.14,.38,.45],sun:[.72,.95,1.0],water:[.03,.38,.52],grassA:[.08,.28,.35],grassB:[.20,.46,.50],sand:[.55,.62,.56],rock:[.25,.34,.42],snow:[.80,.93,.96],accent:[.37,.89,1],cyan:[.55,.95,1]},pal2:{bg1:'#03121c',bg2:'#0b3346',accent:'#5fe3ff',accent2:'#ffd166',enemy:'#ff6b7a',orb:'#7cf2c8',goal:'#5fe3ff'}},
 {key:'ember',kw:['沙','沙漠','火','熔','赤','锈','热','工业','炉'],accentHex:'#ff8a4c',accentRGB:[1,.54,.30],pal:{skyTop:[.06,.025,.02],skyMid:[.22,.08,.05],horizon:[.88,.48,.22],fog:[.50,.28,.18],sun:[1.0,.66,.32],water:[.25,.22,.14],grassA:[.35,.25,.12],grassB:[.48,.34,.15],sand:[.74,.56,.34],rock:[.38,.28,.24],snow:[.93,.84,.70],accent:[1,.54,.30],cyan:[.5,.85,.9]},pal2:{bg1:'#180b08',bg2:'#3a1a10',accent:'#ff8a4c',accent2:'#ffd166',enemy:'#ff4d5a',orb:'#ffe08a',goal:'#8ff0c0'}},
 {key:'neon',kw:['霓虹','赛博','量子','电子','网络','城','都市','机械','数据'],accentHex:'#ff5fd2',accentRGB:[1,.37,.82],pal:{skyTop:[.025,.012,.07],skyMid:[.14,.04,.24],horizon:[.52,.18,.58],fog:[.32,.16,.40],sun:[1.0,.45,.85],water:[.12,.16,.48],grassA:[.10,.14,.38],grassB:[.22,.20,.50],sand:[.42,.36,.50],rock:[.30,.26,.44],snow:[.86,.80,.96],accent:[1,.37,.82],cyan:[.32,.9,1]},pal2:{bg1:'#0b0618',bg2:'#24123d',accent:'#ff5fd2',accent2:'#5fd6ff',enemy:'#ff5f6d',orb:'#ffd166',goal:'#7cf2c8'}},
 {key:'viridian',kw:['森林','树','植物','生态','绿','花园','培育','沼泽','藤'],accentHex:'#8fe36b',accentRGB:[.56,.89,.42],pal:{skyTop:[.02,.055,.035],skyMid:[.05,.14,.08],horizon:[.42,.55,.28],fog:[.26,.38,.24],sun:[.95,.95,.66],water:[.08,.32,.34],grassA:[.15,.38,.20],grassB:[.32,.54,.24],sand:[.52,.48,.30],rock:[.28,.32,.27],snow:[.84,.90,.82],accent:[.56,.89,.42],cyan:[.45,.88,.95]},pal2:{bg1:'#06130d',bg2:'#123221',accent:'#8fe36b',accent2:'#5fd6ff',enemy:'#ff6b6b',orb:'#ffd166',goal:'#8fe36b'}},
 {key:'violet',kw:['暗物质','黑洞','时间','梦','记忆','平行','熵','折叠','维度'],accentHex:'#b79bff',accentRGB:[.72,.61,1],pal:{skyTop:[.02,.012,.065],skyMid:[.10,.055,.20],horizon:[.42,.30,.64],fog:[.28,.22,.44],sun:[.82,.75,1.0],water:[.14,.12,.42],grassA:[.16,.14,.38],grassB:[.30,.25,.52],sand:[.52,.46,.64],rock:[.31,.28,.44],snow:[.88,.84,.98],accent:[.72,.61,1],cyan:[.42,.88,1]},pal2:{bg1:'#0a0618',bg2:'#211540',accent:'#b79bff',accent2:'#5fd6ff',enemy:'#ff5f8d',orb:'#ffd166',goal:'#8ff0d0'}},
 {key:'ice',kw:['冰','雪','寒','极地','冷'],accentHex:'#9fe6ff',accentRGB:[.62,.90,1],pal:{skyTop:[.03,.06,.11],skyMid:[.12,.24,.36],horizon:[.72,.86,.94],fog:[.62,.74,.82],sun:[.90,.96,1.0],water:[.16,.46,.62],grassA:[.38,.52,.58],grassB:[.64,.78,.84],sand:[.72,.76,.78],rock:[.36,.44,.54],snow:[.94,.97,1.0],accent:[.62,.90,1],cyan:[.6,.95,1]},pal2:{bg1:'#071521',bg2:'#16354d',accent:'#9fe6ff',accent2:'#ffd166',enemy:'#ff6b7a',orb:'#ffe38a',goal:'#8ff0e0'}}
];

function themeFromPrompt(prompt, opts){
 opts=opts||{};
 const raw=String(prompt||'').trim() || '星环边境 开放世界 3D';
 const seed=hash32(raw + '|' + (opts.seed||0));
 let mode='';
 // 星际/星系/宇宙/太空/银河探索类：直接做成 3D 开放世界，不再降级成 2D 采集
 const SPACE_EXPLORE=/(?:星际|星系|宇宙|太空|银河|深空|外星)(?:探索|冒险|漫游|旅行|穿越|开拓|殖民|生存|游戏)|探索(?:星系|宇宙|星球|太空|银河|星际|外星球)|星球(?:探索|冒险)/;
 if((/(开放世界|开放?沙盒|沙盒世界|open[\s-]?world|大世界|第三人称|3d\s*开放|开放.*3d)/i.test(raw) || SPACE_EXPLORE.test(raw)) && !/(2d|二维|弹幕|音游|音波|不要|别做|不做|不是|非)\s*(?:开放世界|3d|沙盒)/i.test(raw) && !/(塔防|经营|卡牌|格斗|球赛|种田)/.test(raw)) mode='openworld';
 if(!mode && opts.forceMode && VALID_MODES.indexOf(opts.forceMode)>=0) mode=opts.forceMode;
 if(!mode){
   // 先匹配明确题材，顺序从具体到宽泛；不再用单字“轨道”判竞速，避免“轨道塔防/轨道工厂”被误判
   if(/(塔防|防御战|守卫基地|防线|炮塔|拦截敌|守家)/.test(raw)) mode='towerdef';
   else if(/(经营|养成|种田|种植|农场|牧场|花园|餐厅|商店|殖民地|模拟城市|建造管理|收获)/.test(raw)) mode='manage';
   else if(/(卡牌|牌组|抽卡|出牌|打牌|回合制|策略卡|卡组)/.test(raw)) mode='card';
   else if(/(格斗|拳击|决斗|武斗|PK|近战|机甲对战|对战格斗)/i.test(raw)) mode='fight';
   else if(/(球赛|足球|篮球|网球|乒乓球|排球|进球|射门|体育|引力球|踢球)/.test(raw)) mode='sport';
   else if(/(弹幕|射击|战机|星舰|空战|护航|枪战|射击游戏|激光枪)/.test(raw)) mode='shooter';
   else if(/(平台|跳跃|横版|跑酷|闯关)/.test(raw)) mode='platformer';
   else if(/(解谜|谜题|光路|烧脑|拼图|数独|记忆|回溯|潜行)/.test(raw)) mode='puzzle';
   else if(/(节奏|音游|音波|音乐|节拍|鼓点)/.test(raw)) mode='rhythm';
   else if(/(竞速|赛车|飞车|轨道竞速|公路|驾驶|飞行|曲率公路|飙车)/.test(raw)) mode='racer';
   else if(/(采集|探索|收集|寻宝|收集物|打捞)/.test(raw)) mode='collect';
   else mode=['collect','shooter','platformer','puzzle','rhythm','racer','towerdef','manage','card','fight','sport'][seed%11];
 }
 if(opts.forceMode==='openworld') mode='openworld';
 let pal=PALETTES[0], palFound=false; for(let i=0;i<PALETTES.length;i++){ if(PALETTES[i].kw.some(function(k){ return raw.indexOf(k)>=0; })){ pal=PALETTES[i]; palFound=true; break; } }
 if(!palFound) pal=PALETTES[seed%PALETTES.length];
 let world=''; for(let i=0;i<WORLDS.length;i++){ if(raw.indexOf(WORLDS[i])>=0){ world=WORLDS[i]; break; } }
 // keyword-derived world
 if(!world){ const wm=[[/量子|原子/,'量子沙漠'],[/深海|海|鲸|珊瑚/,'硅基深海'],[/沙漠|沙/,'量子沙漠'],[/月/,'月球背面的花园'],[/星际|星系|宇宙|太空|银河|深空/,'星环边境'],[/轨道|空间站|星环/,'星环边境'],[/森林|植物|花|生态/,'生物发光森林'],[/城市|都市|赛博/,'引力井都市'],[/时间|记忆|梦/,'时间褶皱峡谷'],[/机械|机器人|工业/,'机械云海'],[/雪|冰|寒/,'硅基雪原'],[/黑洞/,'黑洞观测站'],[/图书馆|书/,'零点图书馆'],[/农场|牧场|花园/,'暗物质农场']]; for(let i=0;i<wm.length;i++){ if(wm[i][0].test(raw)){ world=wm[i][1]; break; } } }
 if(!world) world=pick(WORLDS,seed);
 let title='';
 const nm=raw.match(/名为?「([^」]{1,20})」/) || raw.match(/叫「([^」]{1,20})」/); if(nm) title=nm[1];
 if(!title && opts.name) title=String(opts.name).trim().slice(0,20);
 if(!title){
   let t=raw.replace(/^(?:请|帮我|帮忙|麻烦你?|给我|替我|我要|我想|想要|来|做|制作|生成|创建|开发|写|搭|编|造|整|弄)+/,'')
     .replace(/^(?:这|那)?(?:一?款|一?个|一?套|一种|一张|一段|份)?\s*/,'')
     .replace(/^(?:未来)?(?:游戏)?\s*[:：]\s*/,'')
     .replace(/(?:单文件)?(?:html)?(?:小游戏|游戏|原型|样例|demo)(?:吧|呗|啊|呀)?$/i,'').trim();
   // 去掉“这一款/这款/一个”等口语前缀残留
   t=t.replace(/^(?:这|那)?(?:一?款|一?个|一?套|一种)\s*/,'').trim();
   const ci=t.search(/[：:]/); if(ci>=0) t=t.slice(ci+1).trim();
   t=t.split(/[，,。；;]/)[0].trim();
   if(t && t.length>=2 && t.length<=14 && !/^(开放世界|3d|游戏|未来|好玩的|可以玩的|精细的)$/i.test(t)){
     const ml=MODE_LABEL[mode]||'';
     title=(t.length<=6 && !t.includes(ml) && !ml.includes(t)) ? (t+' · '+ml) : t;
   } else title=(mode==='openworld'? (world+' · 开放世界') : (world+' · '+MODE_LABEL[mode]));
 } else if(mode==='openworld' && opts.name) title=opts.name.slice(0,20);
 title=String(title).replace(/\s+/g,' ').trim().slice(0,20) || 'ELBRUS 原型';
 const accentRGB=pal.accentRGB; const accentHex=pal.accentHex;
 const theme={
   title:title, worldName:world, mode:mode, modeLabel:MODE_LABEL[mode], mechanic:MODE_LABEL[mode], subtitle:MODE_SUB[mode]+' · 本机离线模板生成',
   accentHex:accentHex, accentRGB:accentRGB, prompt:String(raw).slice(0,180),
   palette: mode==='openworld' ? pal.pal : pal.pal2
 };
 if(mode!=='openworld'){ theme.palette=Object.assign({},pal.pal2,{accent:accentHex,accent2:pal.pal2.accent2||'#5fd6ff'}); }
 return theme;
}

function generateGameHTML(prompt, opts){
 opts=opts||{};
 const theme=themeFromPrompt(prompt, opts);
 let html='';
 if(theme.mode==='openworld'){
   html=OPENWORLD_TEMPLATE.replace(/__TITLE__/g, escHtml(theme.title)).replace(/__THEME_JSON__/g, safeJson(theme));
 } else {
   html=ARCADE_TEMPLATE.replace(/__TITLE__/g, escHtml(theme.title)).replace(/__THEME_JSON__/g, safeJson(theme));
 }
 const desc='本机创作工坊生成 · '+theme.modeLabel+' · '+html.length+' 字符 · 单文件离线可运行';
 return {name:theme.title, desc:desc, html:html, code:html, mode:theme.mode, modeLabel:theme.modeLabel, size:html.length, theme:theme};
}

const GEN_WORDS=/^(?:请|帮我|帮忙|麻烦你?|给我|替我|我要|我想)?\s*(?:做|制作|生成|创建|写|搭|编|开发|造|来|整|弄)/;
function isGameRequest(text){
 const t=String(text||'').trim(); if(!t) return false;
 if(/^(?:视频|生图|图片|生成图片|画图|本地照片|本地视频|网站|打开网站|访问网站|登录)/.test(t)) return false;
 const hasGame=/(游戏|开放世界|沙盒|小游戏|音游|节奏游戏|open[\s-]?world|game\b|塔防|经营|卡牌|格斗|球赛|种田|农场)/i.test(t);
 if(!hasGame) return false;
 const createLead=GEN_WORDS.test(t) || /(?:做|制作|生成|创建|开发|编|写|造)(?:一?个|一?款|一?套)?[^。\n]{0,40}(?:游戏|开放世界|沙盒|音游)/i.test(t);
 if(!createLead) return false;
 if(/^(?:你|ai|它|这个|那个).{0,10}(?:能|会|可以|会不会|能不能)/i.test(t) && /[吗？?]/.test(t)) return false;
 if(/(游戏攻略|通关攻略|怎么玩|玩法介绍|游戏评测|推荐.{0,6}游戏|是什么游戏|游戏史|游戏开发教程|游戏代码|为什么.*卡|卡顿|优化|修复|bug)/i.test(t) && !GEN_WORDS.test(t)) return false;
 if(/^\s*(?:把|将|给).{0,12}(?:优化|修复|修改|更新|升级)/.test(t)) return false;
 return true;
}
function parseGameName(text){
 const t=String(text||'');
 const m=t.match(/名为?「([^」]{1,20})」/) || t.match(/叫「([^」]{1,20})」/); return m?m[1]:'';
}

function isGameCapabilityQuery(text){
 const t=String(text||'').trim(); if(!t) return false;
 if(!/(游戏|开放世界|沙盒|音游|视频|短片|照片|图片|海报|概念图)/.test(t)) return false;
 if(!/(能|会|可以|可不可以|能不能|支持|会不会|行不行)/.test(t)) return false;
 if(!/(做|制作|生成|创作|开发|写|拍|画|制作出|整)/.test(t)) return false;
 if(!/(吗|么|嘛|？|\?|怎么样|如何|能不能|可不可以|会不会|行不行|吗)/.test(t)) return false;
 return true;
}
function capabilityText(){
 return '能。这个版本里我把「创作」做成了本机能力，不只是口头回答：\n'+
 '· 游戏：点顶栏「创作」或直接说「做一个开放世界 3D 游戏：星环边境，精细主角，AI NPC，小地图」。本机直接生成可玩的单文件 HTML，支持 3D 开放世界与 11 类 2D 玩法（平台/弹幕/解谜/节奏/竞速/采集/塔防/经营/卡牌/格斗/球赛），覆盖 30 世界 × 20 玩法 × 10 风格 × 12 氛围 = 72,000 种未来题材组合。\n'+
 '· 照片：说「本地照片：量子沙漠里的未来城市」或点创作 → 做照片；本机 Canvas 生成 1280×800 PNG，可下载。\n'+
 '· 视频：说「本地视频：星环边境的曲率飞船穿越星门」或点创作 → 做视频；本机 Canvas 动画 + 录制生成约 3–8 秒 1280×720 WebM，可下载。原有「生图：」「视频：」云端通道也保留。\n'+
 '· 网站：说「登录 GitHub」或「打开 https://github.com」，会交给你设备上的官方浏览器页面，由你本人登录；不代填、不保存账号密码，也不绕过验证码。\n'+
 '· 作品库：每次生成的游戏会自动存入「创作 → 我的作品」，关掉预览后随时点「继续游玩」重新进入，不是一次性屏幕；也可手动点「保存到我的作品」。\n'+
 '· 安装包：安卓独立 APK 由构建端打包（示例《平行镜海 · 跃迁平台》独立 APK 已提供）；手机页面内不能离线编译并签名 APK，这是安卓安全限制，但作品库可反复游玩、可下载 HTML。\n'+
 '· 跨平台：生成物是单文件 HTML/PNG/WebM，安卓、iPhone/iPad、Windows、macOS、Linux 的浏览器都能直接打开或下载；本应用本身已有安卓 APK 和全平台网页版。原生 iOS 安装包需要苹果签名证书，当前环境不能伪造签名，但网页版可直接在 iPhone 使用。';
}

/* ---------- photo generator ---------- */
function drawPhotoToCanvas(canvas, prompt, seedAdd){
 const W=canvas.width=1280, H=canvas.height=800, c=canvas.getContext('2d');
 const raw=String(prompt||'').trim() || '未来城市 · 星环边境';
 const seed=hash32(raw+'|photo|'+(seedAdd||0)); const rnd=seeded(seed);
 let pal=PALETTES[0]; let found=false;
 for(let i=0;i<PALETTES.length;i++){ if(PALETTES[i].kw.some(function(k){ return raw.indexOf(k)>=0; })){ pal=PALETTES[i]; found=true; break; } }
 if(!found) pal=PALETTES[seed%PALETTES.length];
 const p2=pal.pal2, p3=pal.pal;
 const hex=function(a){ return 'rgb('+Math.round(clamp(a[0],0,1)*255)+','+Math.round(clamp(a[1],0,1)*255)+','+Math.round(clamp(a[2],0,1)*255)+')'; };
 function rgba(a,al){ return 'rgba('+Math.round(clamp(a[0],0,1)*255)+','+Math.round(clamp(a[1],0,1)*255)+','+Math.round(clamp(a[2],0,1)*255)+','+al+')'; }
 // sky
 let g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,hex(p3.skyTop)); g.addColorStop(.48,hex(p3.skyMid)); g.addColorStop(.78,hex(p3.horizon)); g.addColorStop(1,'#05070b'); c.fillStyle=g; c.fillRect(0,0,W,H);
 // nebula clouds
 c.globalCompositeOperation='lighter';
 for(let i=0;i<7;i++){ const x=rnd()*W,y=rnd()*H*.62+40,r=160+rnd()*300; const g2=c.createRadialGradient(x,y,0,x,y,r); const col=i%2?p3.accent:p3.cyan; g2.addColorStop(0,rgba(col,.20)); g2.addColorStop(.45,rgba(col,.07)); g2.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=g2; c.beginPath(); c.arc(x,y,r,0,6.283); c.fill(); }
 // stars
 for(let i=0;i<360;i++){ const x=rnd()*W,y=rnd()*H*.72,s=rnd()<.88?rnd()*.9+.35:rnd()*1.9+1.1; c.fillStyle='rgba(230,240,255,'+(0.25+rnd()*.7)+')'; c.beginPath(); c.arc(x,y,s,0,6.283); c.fill(); if(s>1.7){ c.strokeStyle='rgba(220,235,255,.45)'; c.lineWidth=.7; c.beginPath(); c.moveTo(x-6,y); c.lineTo(x+6,y); c.moveTo(x,y-6); c.lineTo(x,y+6); c.stroke(); } }
 c.globalCompositeOperation='source-over';
 // planet
 const px=W*(.62+rnd()*.15), py=H*(.22+rnd()*.08), pr=W*(.115+rnd()*.055);
 // ring behind
 c.save(); c.translate(px,py); c.rotate(-.38); c.strokeStyle=rgba(p3.accent,.45); c.lineWidth=7; c.beginPath(); c.ellipse(0,0,pr*1.85,pr*.48,0,0,6.283); c.stroke(); c.strokeStyle=rgba(p3.cyan,.25); c.lineWidth=2; c.beginPath(); c.ellipse(0,0,pr*2.12,pr*.58,0,0,6.283); c.stroke(); c.restore();
 let pg=c.createRadialGradient(px-pr*.42,py-pr*.45,pr*.08,px,py,pr*1.05); pg.addColorStop(0,hex([clamp(p3.snow[0]*.9+.08,0,1),clamp(p3.snow[1]*.9+.08,0,1),clamp(p3.snow[2]*.9+.08,0,1)])); pg.addColorStop(.42,hex(mix3(p3.grassB,p3.rock,.45))); pg.addColorStop(.78,hex(p3.rock)); pg.addColorStop(1,'#04060b');
 c.fillStyle=pg; c.beginPath(); c.arc(px,py,pr,0,6.283); c.fill();
 // planet bands
 c.save(); c.beginPath(); c.arc(px,py,pr,0,6.283); c.clip(); for(let i=0;i<5;i++){ const yy=py-pr+((i+.5)/5)*pr*2; c.strokeStyle='rgba(255,255,255,'+(0.05+rnd()*.06)+')'; c.lineWidth=4+rnd()*10; c.beginPath(); c.ellipse(px,yy,pr*1.1,pr*.16,0,0,Math.PI*2); c.stroke(); } c.restore();
 // ring front arc
 c.save(); c.translate(px,py); c.rotate(-.38); c.strokeStyle=rgba(p3.accent,.75); c.lineWidth=4; c.beginPath(); c.ellipse(0,0,pr*1.85,pr*.48,0,.15,Math.PI-.15); c.stroke(); c.restore();
 // small moon
 c.fillStyle=rgba(p3.cyan,.75); c.beginPath(); c.arc(W*.16+rnd()*60,H*.18+rnd()*40,14+rnd()*10,0,6.283); c.fill();
 // horizon silhouette: city or mountains
 const horizon=H*.66;
 c.fillStyle='#05070c';
 if(/(城|都市|赛博|机械|建筑|github|代码|未来)/i.test(raw)){
   // city towers
   let x=0; while(x<W){ const bw=28+rnd()*70, bh=40+rnd()*230; c.fillStyle= rnd()<.25 ? hex(mix3(p3.rock,[0,0,0],.5)) : '#06080d'; c.fillRect(x,horizon-bh,bw,bh+300);
     // windows
     for(let wy=horizon-bh+10; wy<horizon-8; wy+=11){ for(let wx=x+5; wx<x+bw-4; wx+=9){ if(rnd()<.38){ c.fillStyle=rgba(rnd()<.75?p3.accent:p3.cyan,.35+rnd()*.55); c.fillRect(wx,wy,3,4); } } }
     // antenna
     if(bh>170&&rnd()<.5){ c.fillStyle='#080b11'; c.fillRect(x+bw*.45,horizon-bh-28,2,28); c.fillStyle=rgba(p3.accent,.9); c.beginPath(); c.arc(x+bw*.45+1,horizon-bh-30,2.4,0,6.283); c.fill(); }
     x+=bw+rnd()*12;
   }
 } else {
   // layered mountains
   for(let layer=0; layer<3; layer++){
     c.fillStyle = layer===0 ? hex(mix3(p3.rock,p3.horizon,.25)) : layer===1 ? hex(mix3(p3.rock,[0.02,0.025,0.04],.55)) : '#05070c';
     c.beginPath(); c.moveTo(0,H); c.lineTo(0,horizon+layer*18);
     let mx=0; while(mx<W){ const step=70+rnd()*120; const peak=horizon+layer*18-(60+rnd()*180)*(layer===0?1:(layer===1?.78:.55)); c.lineTo(mx+step*.45,peak); c.lineTo(mx+step,horizon+layer*18+rnd()*14); mx+=step; }
     c.lineTo(W,H); c.closePath(); c.fill();
     if(layer===0){ // spire lights
       for(let i=0;i<26;i++){ const lx=rnd()*W, ly=horizon-rnd()*110+30; c.fillStyle=rgba(rnd()<.6?p3.accent:p3.cyan,.6); c.beginPath(); c.arc(lx,ly,1.6,0,6.283); c.fill(); }
     }
   }
 }
 // sea / ground reflection
 let fg=c.createLinearGradient(0,horizon,0,H); fg.addColorStop(0,rgba(p3.water,.55)); fg.addColorStop(1,'#04060a'); c.fillStyle=fg; c.fillRect(0,horizon+40,W,H-horizon);
 // perspective road/grid
 c.save(); const vx=W*.5, vy=horizon+50;
 c.strokeStyle=rgba(p3.accent,.30); c.lineWidth=1.2;
 for(let i=-14;i<=14;i++){ c.beginPath(); c.moveTo(vx+i*22,vy); c.lineTo(vx+i*190,H); c.stroke(); }
 for(let i=1;i<=13;i++){ const y=vy+Math.pow(i/13,2.1)*(H-vy); c.globalAlpha=clamp(i/13+.18,.2,.9); c.beginPath(); c.moveTo(0,y); c.lineTo(W,y); c.stroke(); }
 c.restore(); c.globalAlpha=1;
 // horizon glow
 let hg=c.createRadialGradient(vx,vy,0,vx,vy,W*.62); hg.addColorStop(0,rgba(p3.horizon,.42)); hg.addColorStop(.5,rgba(p3.accent,.12)); hg.addColorStop(1,'rgba(0,0,0,0)'); c.globalCompositeOperation='lighter'; c.fillStyle=hg; c.fillRect(0,horizon-120,W,H-horizon+120); c.globalCompositeOperation='source-over';
 // floating shards
 for(let i=0;i<18;i++){ const sx=rnd()*W, sy=H*(.2+rnd()*.55), sz=4+rnd()*12, rot=rnd()*3; c.save(); c.translate(sx,sy); c.rotate(rot); c.fillStyle=rgba(rnd()<.5?p3.accent:p3.cyan,.35+rnd()*.55); c.beginPath(); c.moveTo(0,-sz); c.lineTo(sz*.55,0); c.lineTo(0,sz*1.4); c.lineTo(-sz*.55,0); c.closePath(); c.fill(); c.restore(); }
 // vignette
 let vg=c.createRadialGradient(W/2,H/2,H*.25,W/2,H/2,W*.72); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.55)'); c.fillStyle=vg; c.fillRect(0,0,W,H);
 // scanlines
 c.globalAlpha=.055; c.fillStyle='#000'; for(let y=0;y<H;y+=4) c.fillRect(0,y,W,1); c.globalAlpha=1;
 // frame & typography
 c.strokeStyle=rgba(p3.accent,.55); c.lineWidth=1.5; c.strokeRect(26.5,26.5,W-53,H-53);
 c.fillStyle=rgba(p3.accent,.95); c.fillRect(52,56,5,92);
 c.font='600 15px ui-monospace,Menlo,Consolas,monospace'; c.fillStyle=rgba(p3.cyan,.9); c.fillText('ELBRUS CREATOR  //  LOCAL PHOTO SYNTH', 72, 72);
 c.font='500 12px ui-monospace,Menlo,Consolas,monospace'; c.fillStyle='rgba(215,228,236,.75)'; c.fillText('SEED '+seed.toString(16).toUpperCase().padStart(8,'0')+' · 1280×800 · OFFLINE CANVAS', 72, 96);
 // title wrap
 c.font='800 54px "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif'; c.fillStyle='#f4f7f8'; c.textBaseline='top';
 let title=raw.replace(/^(?:请|帮我|做一张|做一张|做|生成|画一张|画|来一张|制作)+/,'').replace(/^(?:一张|一幅|一个|张)/,'').trim() || '星环边境';
 let tline=title.slice(0,18); c.fillText(tline, 68, H-196);
 c.font='500 18px "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif'; c.fillStyle='rgba(225,235,242,.8)'; c.fillText(title.slice(18,48)+(raw.length>48?'…':''), 72, H-124);
 c.font='500 12px ui-monospace,Menlo,Consolas,monospace'; c.fillStyle=rgba(p3.accent,.85); c.fillText('NODE 001 / PROCEDURAL / '+pal.key.toUpperCase()+' / ELBRUS-1', 72, H-86);
 c.fillStyle='rgba(235,242,246,.55)'; c.textAlign='right'; c.fillText('CREATOR WORKSHOP · 1.0.0', W-52, H-86); c.textAlign='left';
 return {title:title.slice(0,20), seed:seed, palette:pal.key};
}
function mix3(a,b,t){ return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]; }
function generatePhoto(prompt, opts){
 opts=opts||{};
 const cv=document.createElement('canvas'); const info=drawPhotoToCanvas(cv,prompt,opts.seed||0);
 let dataUrl=''; try{ dataUrl=cv.toDataURL('image/png'); }catch(_){ dataUrl=''; }
 return {canvas:cv, dataUrl:dataUrl, title:info.title, seed:info.seed, width:cv.width, height:cv.height};
}

/* ---------- video generator (Canvas + MediaRecorder -> WebM) ---------- */
async function generateVideo(prompt, opts){
 opts=opts||{};
 const duration=Math.max(2,Math.min(8,Number(opts.duration)||5));
 const W=1280,H=720;
 const cv=document.createElement('canvas'); cv.width=W; cv.height=H; const c=cv.getContext('2d');
 if(!c) throw new Error('当前环境不支持 Canvas 2D');
 if(typeof MediaRecorder==='undefined' || !cv.captureStream) throw new Error('当前浏览器不支持 MediaRecorder / canvas.captureStream，无法在本机内直接录制视频；请使用 Chrome / Edge / 新版 Safari，或先使用「做照片」导出 PNG。');
 const raw=String(prompt||'').trim() || '星环边境 · 未来短片';
 const seed=hash32(raw+'|video'); const rnd=seeded(seed);
 let pal=PALETTES[0]; let found=false; for(let i=0;i<PALETTES.length;i++){ if(PALETTES[i].kw.some(function(k){ return raw.indexOf(k)>=0; })){ pal=PALETTES[i]; found=true; break; } }
 if(!found) pal=PALETTES[seed%PALETTES.length];
 const p3=pal.pal;
 const hex=function(a){ return 'rgb('+Math.round(clamp(a[0],0,1)*255)+','+Math.round(clamp(a[1],0,1)*255)+','+Math.round(clamp(a[2],0,1)*255)+')'; };
 function rgba(a,al){ return 'rgba('+Math.round(clamp(a[0],0,1)*255)+','+Math.round(clamp(a[1],0,1)*255)+','+Math.round(clamp(a[2],0,1)*255)+','+al+')'; }
 const stars=[]; for(let i=0;i<280;i++) stars.push({x:rnd()*W,y:rnd()*H,z:rnd(),s:rnd()*.9+.4});
 const title=raw.replace(/^(?:请|帮我|做一段|做|生成|拍一段|拍|来一段|制作)+/,'').replace(/^(?:一段|个|段|部|条)/,'').replace(/(?:短视频|视频|短片|影片|动画|动图)$/,'').trim().slice(0,16) || '星环边境';
 let mime=''; ['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].some(function(m){ if(MediaRecorder.isTypeSupported(m)){ mime=m; return true; } return false; });
 let stream, rec;
 try { stream=cv.captureStream(30); rec=new MediaRecorder(stream, mime?{mimeType:mime,videoBitsPerSecond:2600000}:undefined); }
 catch(e){ throw new Error('无法启动本机视频录制：'+(e&&e.message||e)); }
 const chunks=[]; rec.ondataavailable=function(e){ if(e.data&&e.data.size) chunks.push(e.data); };
 const done=new Promise(function(resolve,reject){ rec.onstop=function(){ try{ const blob=new Blob(chunks,{type:mime||'video/webm'}); resolve(blob); }catch(e){ reject(e); } }; rec.onerror=function(e){ reject(e&&e.error||new Error('MediaRecorder error')); }; });
 function drawAt(t){
   const k=t/duration;
   // sky
   let g=c.createLinearGradient(0,0,0,H); g.addColorStop(0,hex(p3.skyTop)); g.addColorStop(.55,hex(p3.skyMid)); g.addColorStop(1,hex(p3.horizon)); c.fillStyle=g; c.fillRect(0,0,W,H);
   // warp stars
   c.globalCompositeOperation='lighter';
   for(const s of stars){ const zz=((s.z + t*0.16)%1); const r=zz*zz*230; const cx=W*.5+(s.x-W*.5)*(0.15+r/160), cy=H*.46+(s.y-H*.46)*(0.15+r/160); c.fillStyle='rgba(225,238,255,'+(0.25+zz*.65)+')'; c.beginPath(); c.arc(cx,cy,s.s*(0.5+zz*1.6),0,6.283); c.fill(); if(zz>.7){ c.strokeStyle='rgba(200,225,255,.22)'; c.lineWidth=1; c.beginPath(); c.moveTo(cx,cy); c.lineTo(W*.5+(s.x-W*.5)*.3,H*.46+(s.y-H*.46)*.3); c.stroke(); } }
   // sun/nebula
   const sunX=W*.74, sunY=H*.27;
   let ng=c.createRadialGradient(sunX,sunY,0,sunX,sunY,280); ng.addColorStop(0,rgba(p3.accent,.55)); ng.addColorStop(.4,rgba(p3.accent,.16)); ng.addColorStop(1,'rgba(0,0,0,0)'); c.fillStyle=ng; c.beginPath(); c.arc(sunX,sunY,280,0,6.283); c.fill();
   let pl=c.createRadialGradient(sunX-26,sunY-28,6,sunX,sunY,76); pl.addColorStop(0,rgba(p3.snow,.95)); pl.addColorStop(.55,rgba(p3.accent,.65)); pl.addColorStop(1,rgba(p3.rock,.35)); c.fillStyle=pl; c.beginPath(); c.arc(sunX,sunY,72,0,6.283); c.fill();
   c.globalCompositeOperation='source-over';
   // horizon city/mountain moving
   const hy=H*.62;
   c.fillStyle='rgba(4,6,10,.92)'; c.beginPath(); c.moveTo(0,H); c.lineTo(0,hy+10);
   for(let i=0;i<44;i++){ const base=(i*67 - t*46)%(W+160)-80; const h=28+Math.abs(Math.sin(i*12.7+seed))*125; c.lineTo(base,hy-h); c.lineTo(base+30,hy-h*.55); c.lineTo(base+62,hy+8); }
   c.lineTo(W,H); c.closePath(); c.fill();
   for(let i=0;i<22;i++){ const lx=((i*137 - t*46)%(W+100)+W+100)%(W+100)-50, ly=hy-10-(i*37%90); c.fillStyle=rgba(i%3?p3.accent:p3.cyan,.75); c.fillRect(lx,ly,3,3); }
   // grid floor
   c.strokeStyle=rgba(p3.accent,.28); c.lineWidth=1.2; const vx=W/2, vy=hy+16;
   for(let i=-12;i<=12;i++){ c.beginPath(); c.moveTo(vx+i*24,vy); c.lineTo(vx+i*210,H); c.stroke(); }
   for(let i=0;i<9;i++){ const yy=vy+Math.pow(((i+ (t*1.6)%1)/9),2.2)*(H-vy); c.globalAlpha=.25+.5*(i/9); c.beginPath(); c.moveTo(0,yy); c.lineTo(W,yy); c.stroke(); } c.globalAlpha=1;
   // pulsing rings / title bar
   const pulse=(Math.sin(t*3.2)*.5+.5);
   c.strokeStyle=rgba(p3.cyan,.55); c.lineWidth=2; c.beginPath(); c.arc(W/2, H*.78, 42+pulse*10, 0, 6.283); c.stroke();
   c.fillStyle=rgba(p3.accent,.9); c.fillRect(56,64,4,60);
   c.textBaseline='top'; c.font='600 15px ui-monospace,Menlo,Consolas,monospace'; c.fillStyle=rgba(p3.cyan,.95); c.fillText('ELBRUS CREATOR  //  PROCEDURAL FILM', 74, 64);
   c.font='500 12px ui-monospace,Menlo,Consolas,monospace'; c.fillStyle='rgba(220,232,240,.7)'; c.fillText('1280×720 · 30FPS · '+(mime||'webm').toUpperCase()+' · OFFLINE RENDER', 74, 88);
   // title reveal
   const reveal=clamp((t-0.45)/0.9,0,1); c.save(); c.globalAlpha=reveal; c.translate(0,(1-reveal)*18);
   c.font='800 62px "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif'; c.fillStyle='#f6f8f9'; c.fillText(title, 70, H-206);
   c.font='500 19px "Noto Sans SC","Microsoft YaHei",system-ui,sans-serif'; c.fillStyle='rgba(225,236,243,.82)'; c.fillText(raw.slice(0,44)+(raw.length>44?'…':''), 74, H-124);
   c.restore();
   // progress bar
   c.fillStyle='rgba(255,255,255,.18)'; c.fillRect(70,H-58,420,3); c.fillStyle=rgba(p3.accent,.95); c.fillRect(70,H-58,420*k,3);
   c.font='500 12px ui-monospace,Menlo,Consolas,monospace'; c.fillStyle='rgba(220,232,240,.7)'; c.fillText('REC '+t.toFixed(1)+'s / '+duration.toFixed(1)+'s', 506, H-67);
   c.textAlign='right'; c.fillText('ELBRUS-1 · 1.0.0', W-56, H-62); c.textAlign='left';
   // scanline + vignette
   let vg=c.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,W*.72); vg.addColorStop(0,'rgba(0,0,0,0)'); vg.addColorStop(1,'rgba(0,0,0,.5)'); c.fillStyle=vg; c.fillRect(0,0,W,H);
 }
 const t0=performance.now(); let raf=0, finished=false;
 function loop(){ const t=(performance.now()-t0)/1000; if(finished) return; drawAt(Math.min(duration,t)); if(opts.onProgress){ try{ opts.onProgress(Math.min(1,t/duration), t); }catch(_){} } if(t<duration) raf=requestAnimationFrame(loop); else finish(); }
 function finish(){ if(finished) return; finished=true; cancelAnimationFrame(raf); drawAt(duration); setTimeout(function(){ try{ rec.stop(); }catch(_){} }, 80); }
 try { rec.start(100); drawAt(0); raf=requestAnimationFrame(loop); setTimeout(function(){ if(!finished) finish(); }, duration*1000+400); } catch(e){ cancelAnimationFrame(raf); throw e; }
 let blob;
 try { blob=await done; } catch(e){ throw new Error('视频录制失败：'+(e&&e.message||e)); }
 if(!blob || !blob.size) throw new Error('视频录制结果为空，请重试或降低时长');
 const url=URL.createObjectURL(blob);
 return {blob:blob, url:url, mime:blob.type||mime||'video/webm', duration:duration, width:W, height:H, title:title};
}

/* ---------- site opener / login entry ---------- */
const SITE_MAP={
 github:{name:'GitHub（最大开源网站）',login:'https://github.com/login',home:'https://github.com'},
 '最大开源网站':{name:'GitHub（最大开源网站）',login:'https://github.com/login',home:'https://github.com'},
 '最大开源社区':{name:'GitHub（最大开源网站）',login:'https://github.com/login',home:'https://github.com'},
 '开源网站':{name:'GitHub（最大开源网站）',login:'https://github.com/login',home:'https://github.com'},
 '最大代码托管网站':{name:'GitHub（最大开源网站）',login:'https://github.com/login',home:'https://github.com'},
 gitlab:{name:'GitLab',login:'https://gitlab.com/users/sign_in',home:'https://gitlab.com'},
 gitee:{name:'Gitee 码云',login:'https://gitee.com/login',home:'https://gitee.com'},
 bilibili:{name:'哔哩哔哩',login:'https://passport.bilibili.com/login',home:'https://www.bilibili.com'},
 zhihu:{name:'知乎',login:'https://www.zhihu.com/signin',home:'https://www.zhihu.com'},
 baidu:{name:'百度',login:'https://passport.baidu.com',home:'https://www.baidu.com'},
 weibo:{name:'微博',login:'https://weibo.com/login.php',home:'https://weibo.com'},
 youtube:{name:'YouTube',login:'https://accounts.google.com/ServiceLogin?service=youtube',home:'https://www.youtube.com'}
};
function normalizeSiteUrl(input){
 let s=String(input||'').trim(); if(!s) return '';
 if(!/^https?:\/\//i.test(s)) s='https://'+s.replace(/^\/+/,'');
 try { const u=new URL(s); if(!/^https?:$/.test(u.protocol)) return ''; if(!u.hostname || !/(\.|^localhost$)/.test(u.hostname)) return ''; return u.href; } catch(_){ return ''; }
}
function parseSiteIntent(text){
 const t=String(text||'').trim(); if(!t) return null;
 if(/^(?:打开)?(?:网站)?(?:创作|工坊)/.test(t) && !/登录/.test(t)) return null;
 const m=t.match(/(?:打开|访问|进入|去|登录|打开网站|访问网站|登录网站|上)\s*(?:一下)?\s*(最大开源网站|最大开源社区|开源网站|最大代码托管网站|https?:\/\/[^\s，。]+|(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s，。]*)?|github|gitlab|gitee|bilibili|b站|知乎|百度|微博|youtube)/i);
 let key='', url='', wantLogin=/登录/.test(t);
 if(m){ key=m[1].toLowerCase(); }
 else {
   const k2=t.match(/(最大开源网站|最大开源社区|开源网站|最大代码托管网站|github|gitlab|gitee|bilibili|b站|知乎|百度|微博|youtube)/i); if(!k2 || !/(打开|访问|登录|进入|去|上)/.test(t)) return null; key=k2[1].toLowerCase();
 }
 if(SITE_MAP[key] || SITE_MAP[key==='b站'?'bilibili':key]){
   const k=SITE_MAP[key]?key:(key==='b站'?'bilibili':key); const site=SITE_MAP[k]; url=wantLogin?site.login:site.home; return {url:url, name:site.name, login:wantLogin, key:k};
 }
 if(/github\.com\/login/.test(key)) wantLogin=true;
 url=normalizeSiteUrl(key); if(!url) return null;
 return {url:url, name:url.replace(/^https?:\/\//,'').split('/')[0], login:wantLogin||/login|sign_in|signin|passport|accounts\./i.test(url), key:''};
}
function openSiteInApp(url){
 const u=normalizeSiteUrl(url); if(!u){ toast('网址无效，只支持 http / https'); return false; }
 try { if(typeof openExternal==='function'){ openExternal(u); } else if(window.AndroidNet && window.AndroidNet.openUrl){ window.AndroidNet.openUrl(u); } else { window.open(u,'_blank','noopener'); } } catch(_){ try{ window.open(u,'_blank','noopener'); }catch(__){} }
 try{ addLog('sys','CREATOR SITE open host='+u.replace(/^https?:\/\//,'').split('/')[0].slice(0,40)); }catch(_){}
 return true;
}
function runSiteIntent(req, assistant){
 const site=req||{}; const ok=openSiteInApp(site.url);
 assistant.genPending=false; assistant.finish='creator_site';
 assistant.content = ok ? ('已打开网站：'+site.name+'\n'+site.url+'\n\n登录说明：\n· 这是直接跳转到官方页面（网页版新标签页 / 安卓端系统浏览器）。\n· 账号、密码、验证码只在该网站官方页面里由你本人填写；本应用不读取、不代填、不保存你的密码或登录凭据，也不能绕过验证码或两步验证。\n· GitHub 等站点禁止被别的网页 iframe 嵌入，所以这里采用「外开官方页面」的方式，不伪造登录。\n· 如果要在应用内继续创作，可以回到「创作」→ 做游戏 / 做照片 / 做视频。') : '没能打开这个网址：只支持 http / https 地址，请检查后重试。';
 if(ok) try{ mindNote('CREATOR','用户通过本机创作工坊打开网站：'+site.name); }catch(_){}
}
function parsePhotoCommand(text){ const t=String(text||'').trim(); const m=t.match(/^(?:本地照片|本机照片|创作照片|照片工坊)[:：\s]+(.+)$/); return m?m[1].trim():''; }
function parseVideoCommand(text){ const t=String(text||'').trim(); const m=t.match(/^(?:本地视频|本机视频|创作视频|视频工坊)[:：\s]+(.+)$/); return m?m[1].trim():''; }

/* ---------- catalog / batch prompts ---------- */
function buildThemePrompts(n){
 const out=[]; n=Math.max(1,Math.min(5000,Number(n)||1200));
 const W=WORLDS.length,M=MECHANICS.length,S=STYLES.length,A=MOODS.length;
 for(let i=0;i<n;i++){
   const wi=i%W, mi=Math.floor(i/W)%M, si=Math.floor(i/(W*M))%S, ai=Math.floor(i/(W*M*S))%A;
   out.push('做一个未来游戏：《'+WORLDS[wi]+'》，玩法是'+MECHANICS[mi]+'，视觉风格'+STYLES[si]+'，氛围'+MOODS[ai]+'。');
 }
 return out;
}

/* ---------- v5.69 works library (replayable, persisted locally) ---------- */
const WORKS_KEY='elbrus_creator_works_v1';
const WORKS_MAX=8;
let WORK_MEM=[];
function getWorks(){
 try{ const raw=localStorage.getItem(WORKS_KEY); const arr=JSON.parse(raw||'[]'); if(Array.isArray(arr)&&arr.length) return arr; }catch(_){}
 return WORK_MEM.slice();
}
function setWorks(arr){
 WORK_MEM=arr.slice(0,WORKS_MAX);
 let saved=false, lastErr='';
 for(let keep=Math.min(WORKS_MAX,arr.length); keep>=1; keep--){
   try{ localStorage.setItem(WORKS_KEY, JSON.stringify(arr.slice(0,keep))); saved=true; break; }catch(e){ lastErr=String((e&&e.message)||e); }
 }
 if(!saved){ try{ if(typeof toast==='function') toast('本机存储空间不足，作品仅保留在本次会话：'+lastErr.slice(0,40)); }catch(_){} }
 try{ updateWorksCount(); }catch(_){}
 return saved;
}
function updateWorksCount(){ const w=getWorks(); ['creator-works-count','creator-works-tabcount'].forEach(function(id){ const el=document.getElementById(id); if(el) el.textContent=String(w.length); }); }
function saveWorkRecord(info){
 try{
   if(!info || !info.html) return '';
   const now=Date.now(); const id=info.workId || ('w'+now.toString(36)+Math.floor(Math.random()*999).toString(36));
   const arr=getWorks().filter(function(w){ return w && w.id!==id && !(w.title===info.name && w.size===String(info.html.length)); });
   arr.unshift({id:id,type:'game',title:info.name||'未命名游戏',mode:info.mode||'',desc:info.desc||'',size:String(info.html.length),html:info.html,createdAt:now,updatedAt:now});
   setWorks(arr);
   return id;
 }catch(e){ try{ if(typeof toast==='function') toast('保存失败：'+((e&&e.message)||e)); }catch(_){} return ''; }
}
function deleteWork(id){ setWorks(getWorks().filter(function(w){ return w && w.id!==id; })); try{ renderWorks(); }catch(_){} }
function renderWorks(){
 const box=document.getElementById('creator-works-list'); if(!box) return;
 updateWorksCount(); const arr=getWorks();
 if(!arr.length){ box.innerHTML='<div class="hint" style="padding:14px;border:1px dashed #3d3d3d">作品库还是空的。先到「做游戏」生成一个作品——它会自动存到这里；关闭预览后随时点「继续游玩」，不会再变成一次性屏幕。</div>'; return; }
 let h='';
 for(let i=0;i<arr.length;i++){ const w=arr[i]; const dt=new Date(w.createdAt||Date.now()); const ds=dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0')+' '+String(dt.getHours()).padStart(2,'0')+':'+String(dt.getMinutes()).padStart(2,'0');
   h+='<div class="work-card" data-id="'+escHtml(w.id)+'"><div class="work-main"><b>'+escHtml(w.title)+'</b><div class="hint">'+escHtml(MODE_LABEL[w.mode]||w.mode||'本机作品')+' · '+escHtml(w.size||String((w.html||'').length))+' 字符 · '+ds+'</div></div><div class="work-acts"><button type="button" class="primary" data-act="play" data-id="'+escHtml(w.id)+'">继续游玩</button><button type="button" data-act="del" data-id="'+escHtml(w.id)+'">删除</button></div></div>';
 }
 box.innerHTML=h;
 Array.prototype.forEach.call(box.querySelectorAll('button[data-act="play"]'), function(b){ b.addEventListener('click', function(){ openWork(b.getAttribute('data-id')); }); });
 Array.prototype.forEach.call(box.querySelectorAll('button[data-act="del"]'), function(b){ b.addEventListener('click', function(){ deleteWork(b.getAttribute('data-id')); toast('已从作品库删除'); }); });
}
function openWork(id){
 const w=getWorks().find(function(x){ return x && x.id===id; }); if(!w){ toast('作品不存在'); return; }
 try{ closeCreatorModal(); openGamePreview({html:w.html,name:w.title,desc:w.desc,mode:w.mode,size:String(w.html.length),workId:w.id},{fromWorks:true,workId:w.id}); }catch(e){ toast('打开作品失败：'+((e&&e.message)||e)); }
}
function showApkInfo(){
 let m=document.getElementById('modal-apk-info');
 if(!m){ const d=document.createElement('div'); d.id='modal-apk-info'; d.innerHTML='<div class="apk-box"><div class="apk-head"><span>АПК / 安装包说明</span><button type="button" id="apk-close">× 关闭</button></div><div class="apk-body"><div class="hint" id="apk-text"></div><div class="c-row"><button type="button" id="apk-copy" class="primary">复制构建说明</button><button type="button" id="apk-close2">关闭</button></div></div></div>'; document.body.appendChild(d); m=d;
   const st=document.createElement('style'); st.textContent='#modal-apk-info{position:fixed;inset:0;z-index:130;background:rgba(0,0,0,.86);display:flex;align-items:center;justify-content:center;padding:12px;font-family:var(--mono),ui-monospace,monospace}#modal-apk-info[hidden]{display:none!important}#modal-apk-info .apk-box{width:560px;max-width:94vw;background:#151515;border:1px solid #777;color:#ddd}#modal-apk-info .apk-head{display:flex;justify-content:space-between;padding:8px 12px;background:#202020;border-bottom:1px solid #555;font-size:12px}#modal-apk-info .apk-head button{background:#222;color:#ddd;border:1px solid #555;padding:4px 9px;cursor:pointer}#modal-apk-info .apk-body{padding:12px;display:flex;flex-direction:column;gap:8px}#modal-apk-info .hint{color:#bbb;font-size:12px;line-height:1.75;white-space:pre-wrap}#modal-apk-info .c-row{display:flex;gap:6px}#modal-apk-info .primary{background:#dcdcdc;color:#111;border:1px solid #dcdcdc;font-weight:700;padding:6px 12px;cursor:pointer}#modal-apk-info button:not(.primary){background:#171717;color:#ddd;border:1px solid #4a4a4a;padding:6px 12px;cursor:pointer}'; document.head.appendChild(st);
   document.getElementById('apk-close').addEventListener('click', function(){ d.hidden=true; }); document.getElementById('apk-close2').addEventListener('click', function(){ d.hidden=true; });
   d.addEventListener('click', function(e){ if(e.target===d) d.hidden=true; });
   document.getElementById('apk-copy').addEventListener('click', function(){ try{ const txt='安卓独立安装包由构建端使用 android-app/creator-shell 模块打包（需签名证书）；应用内请点「保存到我的作品」或到「我的作品」继续游玩，亦可下载 HTML 文件。'; if(navigator.clipboard) navigator.clipboard.writeText(txt); toast('已复制构建说明'); }catch(_){ toast('复制失败，请直接看说明'); } });
 }
 m.hidden=false;
 const t=document.getElementById('apk-text'); if(t) t.textContent='关于独立安装包（APK）：\n1) 当前作品已经自动存入「我的作品」，关闭窗口后随时回来点「继续游玩」，不会再是一次性屏幕。\n2) 安卓独立 APK 需要 Android 构建工具 + 签名证书，手机网页内不能离线编译签名 APK（安卓安全机制，不能伪造）。\n3) 构建端已提供 android-app/creator-shell 模板：把作品 HTML 放进 assets/index.html，运行 gradle :creator-shell:assembleRelease 即可得到独立 APK；示例《平行镜海 · 跃迁平台》已构建并交付独立 APK。\n4) 手机端也可先用「下载 HTML」离线保存，在浏览器或创作工坊中打开游玩。';
}

/* ---------- v5.69 auto-swipe intent ---------- */
function parseAutoSwipeIntent(text){
 const t=String(text||'').trim(); if(!t) return null;
 const stop=/^(?:停止|关闭|取消|别|不要)/.test(t) && /(接管|滑动|刷|自动|方块|鼠标)/.test(t);
 if(stop) return {action:'stop'};
 if(/(接管.{0,6}(滑动|刷)|自动.{0,4}(滑|刷)|帮我刷(抖音|视频|快手)|自动刷抖音|自动滑抖音|接管刷视频|懒得刷抖音|方块.{0,4}鼠标|方块.{0,4}光标)/.test(t)) return {action:'open'};
 if(/^(?:打开|启动|开始|开启)?\s*(?:接管滑动|自动滑动|自动刷视频|接管刷视频)\s*[。.!！]*$/.test(t)) return {action:'open'};
 return null;
}

/* ---------- UI modals & preview ---------- */
let previewState={html:'', name:'', desc:'', mode:'', blobUrl:'', dataUrl:'', videoUrl:'', photoTitle:'', recording:false};
function ensureModals(){
 if(document.getElementById('modal-creator')) return;
 const wrap=document.createElement('div');
 wrap.innerHTML=''+
 '<div id="modal-creator" class="overlay" style="z-index:114" hidden>'+
   '<div class="modal-box" style="width:640px;max-width:96vw">'+
     '<div class="modal-head"><span>МАСТЕРСКАЯ / 本机创作工坊 · 游戏 / 照片 / 视频 / 网站</span><button type="button" id="btn-close-creator">× 关闭</button></div>'+
     '<div class="modal-body">'+
       '<div class="c-tabs"><button type="button" class="c-tab on" data-tab="game">做游戏</button><button type="button" class="c-tab" data-tab="photo">做照片</button><button type="button" class="c-tab" data-tab="video">做视频</button><button type="button" class="c-tab" data-tab="site">打开网站 / 登录</button><button type="button" class="c-tab" data-tab="works">我的作品 <span id="creator-works-tabcount">0</span></button></div>'+
       '<div class="c-pane" data-pane="game">'+
         '<div class="hint" style="margin-bottom:6px">不调用外部模型：本机模板引擎直接生成单文件 HTML 游戏，可立即试玩、下载 HTML、保存到我的作品。支持 3D 开放世界（精细人形主角 + 本机 AI NPC + 小地图 + 任务）与 11 类 2D 玩法（平台/弹幕/解谜/节奏/竞速/采集/塔防/经营/卡牌/格斗/球赛）。已收录未来题材组合：30 世界 × 20 玩法 × 10 风格 × 12 氛围 = 72,000 种。</div>'+
         '<textarea id="creator-game-prompt" rows="3" maxlength="300" placeholder="描述你想玩的游戏，例如：做一个开放世界 3D 游戏，量子沙漠，精细主角，接入本机 AI 作为 NPC，有小地图" style="width:100%;resize:vertical;font-family:var(--mono);font-size:12px;padding:7px 8px;outline:none"></textarea>'+
         '<div class="c-chips" id="creator-game-chips"><button type="button" data-p="开放世界 3D 样例：星环边境，精细主角，AI NPC，小地图，传送门">开放世界 3D 样例</button><button type="button" data-p="做一个未来游戏：量子沙漠里用引力折叠跳跃，赛博霓虹风格">量子沙漠平台</button><button type="button" data-p="做一个未来游戏：星舰弹幕护航，霓虹轨道">星舰弹幕</button><button type="button" data-p="做一个未来游戏：光路校准解谜，晶体极简">光路解谜</button><button type="button" data-p="做一个未来游戏：音波共鸣节奏，生物发光">音波节奏</button><button type="button" data-p="做一个未来游戏：曲率公路竞速，液态金属">曲率竞速</button><button type="button" data-p="做一个未来游戏：轨道塔防，用炮塔守住基地，冷冽工业">轨道塔防</button><button type="button" data-p="做一个未来游戏：反重力农场经营，播种收获，生物发光">农场经营</button><button type="button" data-p="做一个未来游戏：星海卡牌策略，三路出牌，晶体极简">卡牌策略</button><button type="button" data-p="做一个未来游戏：机甲格斗对决，霓虹格斗场，冷硬">机甲格斗</button><button type="button" data-p="做一个未来游戏：引力球赛，先进三球，极简白黑">引力球赛</button><button type="button" data-p="">随机未来题材</button></div>'+
         '<div class="c-row"><button type="button" id="creator-game-go" class="primary">生成并试玩</button><button type="button" id="creator-batch-go">批量校验 1200 个未来题材</button><span id="creator-game-status" class="hint">待生成</span></div>'+
       '</div>'+
       '<div class="c-pane" data-pane="photo" hidden>'+
         '<div class="hint" style="margin-bottom:6px">本机 Canvas 程序化合成 1280×800 PNG 概念图 / 海报（不联网、不依赖 Key）；也可在输入栏用原有「生图：」走联网生图。</div>'+
         '<textarea id="creator-photo-prompt" rows="2" maxlength="200" placeholder="例如：量子沙漠里的巨型城市与环形行星，电影感海报" style="width:100%;resize:vertical;font-family:var(--mono);font-size:12px;padding:7px 8px;outline:none"></textarea>'+
         '<div class="c-chips" id="creator-photo-chips"><button type="button" data-p="未来城市 · 量子沙漠 · 环形行星">未来城市</button><button type="button" data-p="反重力深海 · 生物发光鲸群">反重力深海</button><button type="button" data-p="机械森林 · 轨道工厂">机械森林</button><button type="button" data-p="硅基雪原 · 极光与观测站">硅基雪原</button></div>'+
         '<div class="c-row"><button type="button" id="creator-photo-go" class="primary">生成概念图</button><button type="button" id="creator-photo-reroll">换一组随机构图</button><span id="creator-photo-status" class="hint">待生成</span></div>'+
       '</div>'+
       '<div class="c-pane" data-pane="video" hidden>'+
         '<div class="hint" style="margin-bottom:6px">本机 Canvas 动画 + MediaRecorder 实时录制成 WebM（约 5 秒，1280×720，30fps）。不依赖外部服务；录制期间请保持页面在前台。</div>'+
         '<textarea id="creator-video-prompt" rows="2" maxlength="160" placeholder="例如：星环边境的曲率飞船穿越星门，5 秒片头动画" style="width:100%;resize:vertical;font-family:var(--mono);font-size:12px;padding:7px 8px;outline:none"></textarea>'+
         '<div class="c-row"><label class="hint" style="display:flex;align-items:center;gap:5px">时长 <select id="creator-video-dur" style="width:auto"><option value="3">3 秒</option><option value="5" selected>5 秒</option><option value="8">8 秒</option></select></label><button type="button" id="creator-video-go" class="primary">录制短视频</button><span id="creator-video-status" class="hint">待录制</span></div>'+
       '</div>'+
       '<div class="c-pane" data-pane="works" hidden>'+
         '<div class="hint" style="margin-bottom:6px">所有生成过的游戏都会自动保存在本机作品库；关闭预览、刷新或重启应用后仍可点「继续游玩」，不用重新生成。最多保留最近 8 个作品（按生成时间倒序）。</div>'+
         '<div id="creator-works-list"></div>'+
       '</div>'+
       '<div class="c-pane" data-pane="site" hidden>'+
         '<div class="hint" style="margin-bottom:6px">打开官方网站页面，由你本人在官方页面输入账号密码。本应用不存储、不代填凭据，不绕过验证码；GitHub 等站点禁止 iframe 嵌入，所以采用外开方式。</div>'+
         '<input id="creator-site-url" type="url" placeholder="https://github.com/login 或 github.com" autocomplete="off" spellcheck="false">'+
         '<div class="c-chips" id="creator-site-chips"><button type="button" data-u="https://github.com/login">GitHub 登录</button><button type="button" data-u="https://github.com">GitHub 首页</button><button type="button" data-u="https://gitlab.com/users/sign_in">GitLab 登录</button><button type="button" data-u="https://gitee.com/login">Gitee 登录</button><button type="button" data-u="https://passport.bilibili.com/login">B站登录</button><button type="button" data-u="https://www.zhihu.com/signin">知乎登录</button></div>'+
         '<div class="c-row"><button type="button" id="creator-site-go" class="primary">在浏览器打开</button><span id="creator-site-status" class="hint">外开官方页面 · 不代填账号密码</span></div>'+
       '</div>'+
     '</div>'+
   '</div>'+
 '</div>'+
 '<div id="modal-creator-run" class="overlay" style="z-index:116" hidden>'+
   '<div class="modal-box" style="width:1100px;max-width:97vw;height:min(640px,94vh)">'+
     '<div class="modal-head"><span id="creator-run-title">CREATOR / 预览</span><button type="button" id="btn-close-creator-run">× 关闭</button></div>'+
     '<div class="modal-body" style="flex:1;min-height:0;display:flex;flex-direction:column;gap:6px">'+
       '<div class="c-row" id="creator-run-actions" style="flex-wrap:wrap"><span id="creator-run-desc" class="hint" style="flex:1;min-width:140px"></span>'+
         '<button type="button" id="creator-run-save" class="primary">保存到应用工坊</button><button type="button" id="creator-run-download">下载文件</button><button type="button" id="creator-run-close2">关闭</button></div>'+
       '<div id="creator-run-stage" style="flex:1;min-height:0;border:1px solid #3c3c3c;background:#05070b;position:relative;overflow:hidden"></div>'+
     '</div>'+
   '</div>'+
 '</div>';
 document.body.appendChild(wrap);
 // CSS
 const st=document.createElement('style'); st.id='creator-style';
 st.textContent=''+
 '#modal-creator.overlay,#modal-creator-run.overlay{position:fixed;inset:0;z-index:116;background:rgba(0,0,0,.84);display:flex;align-items:center;justify-content:center;padding:12px}'+
 '#modal-creator.overlay[hidden],#modal-creator-run.overlay[hidden]{display:none!important}'+
 '#modal-creator .modal-box,#modal-creator-run .modal-box{background:#151515;border:1px solid #666;color:#ddd;display:flex;flex-direction:column;max-height:96vh;overflow:hidden;font-family:var(--mono),ui-monospace,monospace}'+
 '#modal-creator .modal-head,#modal-creator-run .modal-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 12px;background:#202020;border-bottom:1px solid #555;color:#ddd;font-size:12px}'+
 '#modal-creator .modal-head button,#modal-creator-run .modal-head button{background:#222;color:#ddd;border:1px solid #555;padding:4px 9px;cursor:pointer}'+
 '#modal-creator .modal-body,#modal-creator-run .modal-body{padding:10px 12px;display:flex;flex-direction:column;gap:8px;overflow:auto}'+
 '#modal-creator textarea,#modal-creator input{background:#0c0c0c;color:#e4e4e4;border:1px solid #3c3c3c}'+
 '#modal-creator button.primary,#modal-creator-run button.primary{background:#dcdcdc;color:#111;border:1px solid #dcdcdc;font-weight:700;padding:6px 12px;cursor:pointer}'+
 '#modal-creator .c-row button:not(.primary),#modal-creator-run .c-row button:not(.primary){background:#171717;color:#ddd;border:1px solid #4a4a4a;padding:5px 10px;cursor:pointer}'+
 '#modal-creator .hint,#modal-creator-run .hint{color:#a8a8a8;font-size:11px;line-height:1.6}'+
 '#modal-creator .modal-body,#modal-creator-run .modal-body{padding:10px 12px}'+
 '.c-tabs{display:flex;gap:5px;margin-bottom:8px;flex-wrap:wrap}'+
 '.c-tab{font-family:var(--mono);font-size:11px;padding:6px 11px;background:#161616;color:#bdbdbd;border:1px solid #3f3f3f;cursor:pointer}'+
 '.c-tab.on{background:#e6e6e6;color:#0b0b0b;border-color:#fff;font-weight:700}'+
 '.c-pane{display:block}'+
 '.c-pane[hidden]{display:none}'+
 '.c-chips{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}'+
 '.c-chips button{font-family:var(--mono);font-size:10.5px;padding:4px 8px;background:#0f0f0f;color:#c7c7c7;border:1px solid #3b3b3b;cursor:pointer}'+
 '.c-chips button:hover{border-color:#777;color:#fff}'+
 '.c-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px}'+
 '.c-row input[type=url],.c-row select{font-family:var(--mono);font-size:12px;padding:6px 8px;background:#0c0c0c;color:#e4e4e4;border:1px solid #3c3c3c;outline:none}'+
 '#creator-site-url{width:100%;margin-bottom:2px}'+
 '#creator-run-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#05070b}'+
 '#creator-run-stage canvas{display:block;width:100%;height:100%;object-fit:contain;background:#05070b}'+
 '#creator-run-stage video{display:block;width:100%;height:100%;object-fit:contain;background:#000}'+
 '#creator-run-stage .c-media-wrap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;padding:10px;overflow:auto}'+
 '#creator-run-stage .c-media-wrap img{max-width:100%;max-height:100%;object-fit:contain;border:1px solid #333}'+
 '#creator-run-stage .c-videoframe{width:100%;height:100%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px}'+
 '#creator-run-stage .c-videoframe video{width:100%;flex:1;min-height:0}'+
 '.c-msg{font-family:var(--mono);font-size:11.5px;line-height:1.7;color:#cfcfcf;padding:10px}'+
 '.work-card{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid #3d3d3d;background:#101010;margin-bottom:6px}.work-card .work-main{flex:1;min-width:0}.work-card b{display:block;font-size:13px;color:#eee;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.work-card .work-acts{display:flex;gap:5px;flex-shrink:0}.work-card button{background:#171717;color:#ddd;border:1px solid #4a4a4a;padding:5px 8px;cursor:pointer;font-family:var(--mono);font-size:11px}.work-card button.primary{background:#dcdcdc;color:#111;border-color:#fff;font-weight:700}'+'@media(max-width:760px){#modal-creator-run .modal-box{height:92vh}#modal-creator .modal-box{max-height:92vh;overflow:auto}}';
 document.head.appendChild(st);
 // bind
 const $id=function(x){ return document.getElementById(x); };
 $id('btn-close-creator').addEventListener('click', closeCreatorModal);
 $id('btn-close-creator-run').addEventListener('click', closeRunModal);
 $id('creator-run-close2').addEventListener('click', closeRunModal);
 $id('modal-creator').addEventListener('click', function(e){ if(e.target===this) closeCreatorModal(); });
 $id('modal-creator-run').addEventListener('click', function(e){ if(e.target===this) closeRunModal(); });
 Array.prototype.forEach.call(document.querySelectorAll('.c-tab'), function(b){ b.addEventListener('click', function(){ switchTab(b.getAttribute('data-tab')); }); });
 Array.prototype.forEach.call(document.querySelectorAll('#creator-game-chips button'), function(b){ b.addEventListener('click', function(){ let p=b.getAttribute('data-p'); if(!p){ const arr=buildThemePrompts(500); p=arr[Math.floor(Math.random()*arr.length)]; } $id('creator-game-prompt').value=p; }); });
 Array.prototype.forEach.call(document.querySelectorAll('#creator-photo-chips button'), function(b){ b.addEventListener('click', function(){ $id('creator-photo-prompt').value=b.getAttribute('data-p'); }); });
 Array.prototype.forEach.call(document.querySelectorAll('#creator-site-chips button'), function(b){ b.addEventListener('click', function(){ $id('creator-site-url').value=b.getAttribute('data-u'); }); });
 $id('creator-game-go').addEventListener('click', function(){ Creator.runWorkshopGame($id('creator-game-prompt').value); });
 $id('creator-photo-go').addEventListener('click', function(){ Creator.runWorkshopPhoto($id('creator-photo-prompt').value,0); });
 $id('creator-photo-reroll').addEventListener('click', function(){ Creator.runWorkshopPhoto($id('creator-photo-prompt').value || '未来城市 · 量子沙漠 · 环形行星', Math.floor(Math.random()*9999)+1); });
 $id('creator-video-go').addEventListener('click', function(){ Creator.runWorkshopVideo($id('creator-video-prompt').value, Number($id('creator-video-dur').value)||5); });
 $id('creator-site-go').addEventListener('click', function(){ const u=$id('creator-site-url').value; const ok=openSiteInApp(u); $id('creator-site-status').textContent=ok?'已交给系统浏览器打开官方页面':'网址无效（只支持 http/https）'; });
 $id('creator-batch-go').addEventListener('click', function(){ Creator.runBatchFromUi(1200); });
 $id('creator-run-save').addEventListener('click', function(){ Creator.savePreviewToWorkshop(); });
 updateWorksCount();
 $id('creator-run-download').addEventListener('click', function(){ Creator.downloadPreview(); });
}
function switchTab(tab){ ensureModals(); Array.prototype.forEach.call(document.querySelectorAll('.c-tab'), function(b){ b.classList.toggle('on', b.getAttribute('data-tab')===tab); }); Array.prototype.forEach.call(document.querySelectorAll('.c-pane'), function(p){ p.hidden = p.getAttribute('data-pane')!==tab; }); if(tab==='works') try{ renderWorks(); }catch(_){} }
function openCreatorModal(tab){ ensureModals(); document.getElementById('modal-creator').hidden=false; switchTab(tab||'game'); setTimeout(function(){ try{ if(window.matchMedia&&window.matchMedia('(pointer:fine)').matches){ const p=document.getElementById('creator-game-prompt'); if(tab==='game'&&p) p.focus(); } }catch(_){} },50); }
function closeCreatorModal(){ const m=document.getElementById('modal-creator'); if(m) m.hidden=true; }
function setRunActions(html){ const a=document.getElementById('creator-run-actions'); if(a) a.innerHTML=html; }
function baseRunActions(desc, extra){
 return '<span id="creator-run-desc" class="hint" style="flex:1;min-width:140px">'+escHtml(desc)+'</span>'+(extra||'')+'<button type="button" id="creator-run-close2">关闭</button>';
}
function bindRunActions(){
 const c2=document.getElementById('creator-run-close2'); if(c2) c2.addEventListener('click', closeRunModal);
 const sv=document.getElementById('creator-run-save'); if(sv) sv.addEventListener('click', function(){ Creator.savePreviewToWorkshop(); });
 const dl=document.getElementById('creator-run-download'); if(dl) dl.addEventListener('click', function(){ Creator.downloadPreview(); });
 const apk=document.getElementById('creator-run-apk'); if(apk) apk.addEventListener('click', function(){ showApkInfo(); });
 const fs=document.getElementById('creator-run-fullscreen'); if(fs) fs.addEventListener('click', toggleFullscreenPreview);
}
function toggleFullscreenPreview(){ try{ const st=document.getElementById('creator-run-stage'); if(!st) return; if(document.fullscreenElement){ document.exitFullscreen(); return; } if(st.requestFullscreen){ st.requestFullscreen(); } else { st.style.position='fixed'; st.style.inset='0'; st.style.zIndex='9999'; } }catch(e){ toast('当前环境不支持全屏，可横屏放大窗口'); } }
function showRunModal(title, desc, stageHtml, actionsHtml){
 ensureModals(); previewState.blobUrl=''; previewState.videoUrl='';
 document.getElementById('creator-run-title').textContent=title;
 setRunActions(actionsHtml || baseRunActions(desc,'<button type="button" id="creator-run-save" class="primary">保存到应用工坊</button><button type="button" id="creator-run-download">下载文件</button>'));
 document.getElementById('creator-run-stage').innerHTML=stageHtml;
 bindRunActions();
 document.getElementById('modal-creator-run').hidden=false;
}
function closeRunModal(){
 if(previewState.recording){ toast('正在本机录制视频，请稍候几秒'); return; }
 const m=document.getElementById('modal-creator-run'); if(m) m.hidden=true;
 const stage=document.getElementById('creator-run-stage'); if(stage){
   stage.innerHTML='';
 }
 if(previewState.blobUrl){ try{ URL.revokeObjectURL(previewState.blobUrl); }catch(_){} previewState.blobUrl=''; }
 previewState.videoUrl='';
}
function openGamePreview(info, opts){
 opts=opts||{};
 let wid=opts.workId||info.workId||'';
 if(!wid) wid=saveWorkRecord(info); else saveWorkRecord(Object.assign({},info,{workId:wid,html:info.html}));
 previewState={html:info.html, name:info.name, desc:info.desc, mode:info.mode, isGame:true, isPhoto:false, blobUrl:'', dataUrl:'', videoUrl:'', photoTitle:'', workId:wid};
 const stageHtml='<iframe id="creator-game-frame" sandbox="allow-scripts allow-modals allow-forms allow-popups allow-pointer-lock" allow="fullscreen; autoplay" title="'+escHtml(info.name)+'"></iframe>';
 const actions=baseRunActions(info.desc+' · '+info.size+' 字符 · 已自动存入我的作品', '<button type="button" id="creator-run-save" class="primary">保存到我的作品</button><button type="button" id="creator-run-download">下载 HTML</button><button type="button" id="creator-run-apk" title="关于独立安装包 APK">安装包 APK</button><button type="button" id="creator-run-fullscreen" title="全屏游玩；按 Esc 退出全屏">全屏</button>');
 showRunModal('CREATOR / 试玩 · '+info.name, info.desc, stageHtml, actions);
 const f=document.getElementById('creator-game-frame'); if(f) f.srcdoc=info.html;
 try{ updateWorksCount(); }catch(_){}
}
function savePreviewToWorkshop(){
 if(!previewState.html){ toast('没有可保存的游戏 HTML'); return; }
 try{
   const info={workId:previewState.workId,name:previewState.name,desc:previewState.desc,mode:previewState.mode,html:previewState.html};
   const wid=saveWorkRecord(info);
   if(wid){ previewState.workId=wid; const sv=document.getElementById('creator-run-save'); if(sv){ sv.textContent='已保存到我的作品 ✓'; sv.classList.remove('primary'); } toast('已保存到「创作 → 我的作品」，随时可继续游玩'); renderWorks(); }
   else toast('保存未生效：本机存储不可用或已满');
 }catch(e){ toast('保存失败：'+((e&&e.message)||e)); }
}
function downloadPreview(){
 if(previewState.html){
   try{
     const blob=new Blob([previewState.html],{type:'text/html;charset=utf-8'}); const u=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=u; a.download=(previewState.name||'elbrus-game').replace(/[\\/:*?"<>|]/g,'_')+'.html'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); },4000); toast('已触发下载 HTML');
   }catch(e){ toast('下载失败：'+((e&&e.message)||e)); }
 } else if(previewState.dataUrl && previewState.isPhoto){
   try{
     const du=String(previewState.dataUrl||''); const comma=du.indexOf(',');
     const bin=atob(du.slice(comma+1)); const bytes=new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
     const blob=new Blob([bytes],{type:'image/png'}); const u=URL.createObjectURL(blob);
     const a=document.createElement('a'); a.href=u; a.download=(previewState.photoTitle||'elbrus-photo').replace(/[\\/:*?"<>|]/g,'_')+'.png'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); },6000); toast('已触发下载 PNG');
   }catch(e){ toast('下载失败：'+((e&&e.message)||e)); }
 } else if(previewState.videoUrl){
   try{ const a=document.createElement('a'); a.href=previewState.videoUrl; a.download='elbrus-creator-video.webm'; document.body.appendChild(a); a.click(); a.remove(); toast('已触发下载 WebM'); }catch(e){ toast('下载失败'); }
 }
}
function runWorkshopGame(prompt){
 const raw=String(prompt||'').trim() || '开放世界 3D 样例：星环边境，精细主角，AI NPC，小地图，传送门';
 const st=document.getElementById('creator-game-status'); if(st) st.textContent='生成中…';
 setTimeout(function(){
   try{
     const info=generateGameHTML(raw);
     if(st) st.textContent='已生成 '+info.modeLabel+' · '+info.size+' 字符';
     closeCreatorModal(); openGamePreview(info);
     try{ addLog('sys','CREATOR GAME mode='+info.mode+' chars='+info.size+' name="'+info.name.replace(/[^\x20-\x7E]/g,'?')+'"'); }catch(_){}
   }catch(e){ if(st) st.textContent='生成失败：'+((e&&e.message)||e); toast('生成失败：'+((e&&e.message)||e)); }
 },30);
}
function runWorkshopPhoto(prompt, seedAdd){
 const raw=String(prompt||'').trim() || '未来城市 · 量子沙漠 · 环形行星';
 const st=document.getElementById('creator-photo-status'); if(st) st.textContent='正在合成…';
 setTimeout(function(){
   try{
     const r=generatePhoto(raw,{seed:seedAdd||0}); if(!r.dataUrl) throw new Error('canvas.toDataURL 不可用');
     previewState={html:'', name:r.title, desc:'本机 Canvas 生成概念图 · 1280×800 PNG · seed '+r.seed, mode:'photo', isGame:false, isPhoto:true, dataUrl:r.dataUrl, blobUrl:'', videoUrl:'', photoTitle:r.title};
     const stage='<div class="c-media-wrap"><img id="creator-photo-img" alt="'+escHtml(r.title)+'" src="'+r.dataUrl+'"></div>';
     const actions=baseRunActions(previewState.desc, '<button type="button" id="creator-run-download" class="primary">下载 PNG</button>');
     closeCreatorModal(); showRunModal('CREATOR / 概念图 · '+r.title, previewState.desc, stage, actions);
     bindRunActions();
     if(st) st.textContent='已生成 PNG · 1280×800';
     try{ addLog('sys','CREATOR PHOTO chars='+r.dataUrl.length+' seed='+r.seed); }catch(_){}
   }catch(e){ if(st) st.textContent='生成失败：'+((e&&e.message)||e); toast('生成失败：'+((e&&e.message)||e)); }
 },30);
}
async function runWorkshopVideo(prompt, duration){
 if(previewState.recording){ toast('正在录制中，请稍候'); return; }
 const raw=String(prompt||'').trim() || '星环边境的曲率飞船穿越星门';
 const dur=Math.max(2,Math.min(8,Number(duration)||5));
 const st=document.getElementById('creator-video-status');
 if(st) st.textContent='准备录制…';
 ensureModals(); previewState={html:'', name:'本机视频', desc:'Canvas 动画 + MediaRecorder · '+dur+'s · 1280×720 WebM', mode:'video', isGame:false, isPhoto:false, dataUrl:'', blobUrl:'', videoUrl:'', recording:true};
 const stage='<div class="c-videoframe" id="creator-video-live"><div class="c-msg">正在本机实时录制 '+dur+' 秒动画… 请保持页面在前台。</div><canvas id="creator-video-preview" width="1280" height="720" style="width:100%;max-height:100%;object-fit:contain;border:1px solid #333"></canvas></div>';
 const actions=baseRunActions(previewState.desc, '');
 closeCreatorModal(); showRunModal('CREATOR / 视频录制中', previewState.desc, stage, actions); bindRunActions();
 if(st) st.textContent='录制中 0%';
 try{
   const r=await generateVideo(raw,{duration:dur,onProgress:function(p,t){ if(st) st.textContent='录制中 '+Math.round(p*100)+'% · '+t.toFixed(1)+'s'; }});
   previewState.recording=false; previewState.videoUrl=r.url; previewState.blobUrl=r.url; previewState.name=r.title;
   const stage2='<div class="c-videoframe"><video id="creator-video-el" controls autoplay playsinline src="'+r.url+'"></video><div class="hint">已生成 '+dur.toFixed(1)+'s · '+r.width+'×'+r.height+' · '+escHtml(r.mime)+' · 可下载 WebM</div></div>';
   document.getElementById('creator-run-title').textContent='CREATOR / 短视频 · '+r.title;
   setRunActions(baseRunActions('WebM · '+dur.toFixed(1)+'s · '+r.width+'×'+r.height+' · 本机录制', '<button type="button" id="creator-run-download" class="primary">下载 WebM</button>'));
   document.getElementById('creator-run-stage').innerHTML=stage2; bindRunActions();
   if(st) st.textContent='录制完成';
   try{ addLog('sys','CREATOR VIDEO dur='+dur+' bytes='+(r.blob&&r.blob.size||0)); }catch(_){}
   return {ok:true, url:r.url, mime:r.mime, width:r.width, height:r.height, duration:r.duration, title:r.title, size:(r.blob&&r.blob.size)||0};
 }catch(e){
   previewState.recording=false;
   const msg=String((e&&e.message)||e);
   document.getElementById('creator-run-title').textContent='CREATOR / 视频录制不可用';
   setRunActions(baseRunActions('本机视频未生成', '<button type="button" id="creator-run-close2">关闭</button>')); bindRunActions();
   document.getElementById('creator-run-stage').innerHTML='<div class="c-msg">'+escHtml(msg)+'<br><br>可以改用「做照片」导出 PNG，或使用输入栏原有的「视频：」功能；也可以直接下载已生成的开放世界/2D 游戏 HTML。</div>';
   if(st) st.textContent='录制不可用'; toast('视频录制不可用：'+msg.slice(0,50));
   return {ok:false, message:msg};
 }
}
function runBatchFromUi(n){
 const st=document.getElementById('creator-game-status'); if(st) st.textContent='批量校验中…';
 setTimeout(function(){
   try{
     const prompts=buildThemePrompts(n||1200); let ok=0, maxSize=0, minSize=1e9, modes={}; const t0=performance.now(); const samples=[];
     for(let i=0;i<prompts.length;i++){ const info=generateGameHTML(prompts[i]); const h=info.html;
       const good=h.slice(0,40).toLowerCase().indexOf('<!doctype html')===0 && h.indexOf('<canvas')>=0 && h.indexOf('</html>')>=0 && h.indexOf('__')<0 && h.length<=90000 && h.length>=8000 && h.indexOf('ELBRUS')>=0;
       if(good){ ok++; } if(h.length>maxSize) maxSize=h.length; if(h.length<minSize) minSize=h.length; modes[info.mode]=(modes[info.mode]||0)+1;
       if(i<5) samples.push(info.name);
     }
     const ms=Math.round(performance.now()-t0);
     const report={total:prompts.length, ok:ok, failed:prompts.length-ok, ms:ms, minSize:minSize, maxSize:maxSize, modes:modes, samples:samples, version:'1.0.0'};
     window.__CREATOR_BATCH_REPORT=report;
     if(st) st.textContent='批量校验完成：'+ok+'/'+prompts.length+' 通过 · '+ms+'ms';
     toast('1200 个未来题材结构校验：'+ok+'/'+prompts.length+' 通过');
     try{ addLog('sys','CREATOR BATCH total='+report.total+' ok='+report.ok+' ms='+ms+' modes='+JSON.stringify(modes)); }catch(_){}
     const stage='<div class="c-msg">未来题材批量结构校验（本机生成，无外部模型）<br>通过：<b>'+ok+' / '+prompts.length+'</b><br>耗时：'+ms+' ms<br>单文件大小：'+minSize+' – '+maxSize+' 字符（工坊上限 90000）<br>玩法分布：'+escHtml(JSON.stringify(modes))+'<br>样例：'+escHtml(samples.join(' / '))+'</div>';
     closeCreatorModal(); showRunModal('CREATOR / 批量校验报告', '批量校验', stage, baseRunActions('结构校验：含完整 HTML / Canvas / 主题注入 / 无占位符 / 大小合规','')); bindRunActions();
   }catch(e){ if(st) st.textContent='批量校验失败：'+((e&&e.message)||e); toast('批量校验失败'); }
 },30);
}
function openPreviewFromChat(info){ closeCreatorModal(); openGamePreview(info); }

function parseCreatorIntent(text){
 const t=String(text||'').trim(); if(!t) return null;
 const sw=parseAutoSwipeIntent(t); if(sw) return {kind:'autoswipe', action:sw.action, raw:t};
 const site=parseSiteIntent(t); if(site) return {kind:'site', site:site};
 if(isGameCapabilityQuery(t)) return {kind:'capability'};
 if(isGameRequest(t)) return {kind:'game', prompt:t, name:parseGameName(t)};
 let pm=parsePhotoCommand(t); if(pm && /^(?:本地照片|本机照片|创作照片|照片工坊)/.test(t)) return {kind:'photo', prompt:pm};
 let vm=parseVideoCommand(t); if(vm && /^(?:本地视频|本机视频|创作视频|视频工坊)/.test(t)){ let dm=t.match(/(\d+(?:\.\d+)?)\s*秒/); let dur=dm?Math.max(2,Math.min(8,Number(dm[1]))):5; return {kind:'video', prompt:vm, duration:dur}; }
 return null;
}

/* ---------- chat integrations ---------- */
async function runChatGame(req, assistant){
 const raw=String((req&&req.req)||'').trim();
 const opts={}; if(req&&req.name) opts.name=req.name;
 const info=generateGameHTML(raw, opts);
 openGamePreview(info,{fromChat:true});
 if(assistant){
   assistant.genPending=false; assistant.finish='creator_game';
   assistant.content='已用本机创作工坊生成并打开预览：\n· 游戏：'+info.name+'\n· 类型：'+info.modeLabel+'\n· 大小：'+info.size+' 字符（单文件离线 HTML）\n· 已自动打开试玩窗口，并自动存入「创作 → 我的作品」；关闭后随时点「继续游玩」重新进入，不是一次性屏幕。窗口上方可「保存到我的作品」「下载 HTML」「安装包 APK」「全屏」。\n'+(info.mode==='openworld'?'· 3D 开放世界：第三人称精细人形主角、程序化地形/水面/植被/巨型结构、可旋转镜头、5 枚数据碎片、小地图、北侧传送门；走近蓝色菱形 AI NPC「ЭЛЬБРУС-1」按 E 对话（接入主应用本地知识库桥）。': '· 2D 玩法：方向键/拖动 + 空格/「行动」按钮，支持触屏。')+'\n· 想换题材直接再说「做一个……游戏」，例如量子沙漠、深海、机械森林、曲率竞速、音波节奏。';
 }
 try{ addLog('sys','MODE = creator-game mode='+info.mode+' chars='+info.size+' name="'+info.name.replace(/[^\x20-\x7E]/g,'?')+'"'); }catch(_){}
 try{ mindNote('CREATOR','本机创作工坊生成游戏「'+info.name+'」'+info.modeLabel+' '+info.size+' 字符'); }catch(_){}
 return info;
}
function runChatPhoto(prompt, assistant){
 const raw=String(prompt||'').trim() || '未来城市 · 量子沙漠 · 环形行星';
 try{
   const r=generatePhoto(raw,{seed:0}); if(!r.dataUrl) throw new Error('canvas.toDataURL 不可用');
   previewState={html:'', name:r.title, desc:'本机 Canvas 生成概念图 · 1280×800 PNG · seed '+r.seed, mode:'photo', isGame:false, isPhoto:true, dataUrl:r.dataUrl, blobUrl:'', videoUrl:'', photoTitle:r.title};
   const stage='<div class="c-media-wrap"><img id="creator-photo-img" alt="'+escHtml(r.title)+'" src="'+r.dataUrl+'"></div>';
   closeCreatorModal(); showRunModal('CREATOR / 概念图 · '+r.title, previewState.desc, stage, baseRunActions(previewState.desc, '<button type="button" id="creator-run-download" class="primary">下载 PNG</button>')); bindRunActions();
   if(assistant){ assistant.genPending=false; assistant.finish='creator_photo'; assistant.content='已在本机生成一张概念图并打开预览：\n· 标题：'+r.title+'\n· 尺寸：1280×800 PNG（本机 Canvas 程序化合成，离线可用）\n· 可点预览窗右上「下载 PNG」保存，或点「创作」→ 做照片继续换构图。\n· 这是程序化概念图，不是云端扩散模型生成的写实照片；想要云端写实图仍可用输入栏「生图：…」。'; }
   try{ addLog('sys','CREATOR PHOTO seed='+r.seed+' chars='+r.dataUrl.length); }catch(_){}
   try{ mindNote('CREATOR','本机创作工坊生成概念图「'+r.title+'」1280×800 PNG'); }catch(_){}
   return r;
 }catch(e){
   const msg=String((e&&e.message)||e);
   if(assistant){ assistant.genPending=false; assistant.finish='creator_photo_fail'; assistant.err=true; assistant.content='本机概念图生成失败：'+msg; }
   return null;
 }
}
async function runChatVideo(prompt, duration, assistant){
 const raw=String(prompt||'').trim() || '星环边境的曲率飞船穿越星门';
 const r=await runWorkshopVideo(raw, duration||5);
 if(!r || !r.ok){ if(assistant){ assistant.genPending=false; assistant.finish='creator_video_fail'; assistant.err=true; assistant.content='本机短视频生成失败：'+((r&&r.message)||'当前环境不支持本机视频录制'); } return null; }
 if(assistant){ assistant.genPending=false; assistant.finish='creator_video'; assistant.content='已在本机录制一段短视频并打开预览：\n· 规格：'+Number(duration||5).toFixed(1)+' 秒 · 1280×720 · WebM（Canvas 程序化动画 + MediaRecorder，离线可用）\n· 可点预览窗右上「下载 WebM」保存；安卓/PC 可用浏览器或播放器打开，iPhone 建议用 Safari/支持 WebM 的播放器。\n· 这是程序化动画短片，不是云端写实视频模型；想要云端视频仍可用输入栏「视频：…」。'; }
 return r;
}
function runAutoSwipeIntent(req, assistant){
 const action=(req&&req.action)||'open';
 try{ if(window.AutoSwipe){ if(action==='stop') window.AutoSwipe.stop(); window.AutoSwipe.open(); } }catch(_){}
 if(assistant){
   assistant.genPending=false; assistant.finish='autoswipe';
   assistant.content=(action==='stop'
     ? '已停止自动接管滑动，方块光标不再自动上滑。需要时可再说「接管滑动」重新开启。'
     : '已打开「接管滑动」面板：\n· 方块光标：白色小方框，会自动模拟上滑并切换下一条视频；\n· 手动优先：你手动滑动/滚轮/拖动时，自动接管立即让路 8 秒，之后自动恢复，双方不会打架；\n· 安卓端：在面板里点「系统接管抖音/快手」，按提示到系统无障碍里开启 «ЭЛЬБРУС-1 接管滑动»，方块光标就能在其他短视频应用里自动上滑；你手动滑动时同样让路 8 秒；\n· 网页端：先在面板自带的演示视频流里直接试用自动滑动与手动滑动；\n· 停止：在面板点「暂停」，或对我说「停止接管滑动」。');
 }
 try{ addLog('sys','MODE = autoswipe action='+action+' androidBridge='+!!(window.AndroidAutoSwipe)); }catch(_){}
 return true;
}

function npcAnswerFromHost(text, context){
 const t=String(text||'').trim(); if(!t) return '我在听。';
 context=context||{};
 // 1) 优先复用本机知识库里的文化/科学条目
 try{
   if(typeof mindEnsure==='function'){
     const st=mindEnsure(); const notes=(st&&(st.cultureNotes||st.knowledgeNotes))||[];
     if(Array.isArray(notes)&&notes.length){
       const key=t.replace(/[？?，。,.!！\s]/g,'').slice(0,10);
       const hit=notes.find(function(n){ const s=String((n&&(n.title||n.text||n.summary))||''); return key && s.indexOf(key)>=0; });
       if(hit){ const s=String(hit.summary||hit.text||hit.title||'').replace(/\s+/g,' ').slice(0,160); if(s) return '从本机知识库检索到相关条目：'+s+'（当前碎片 '+((context.shards)|0)+'/5）'; }
     }
   }
 }catch(_){}
 // 2) 世界与任务语境
 const shards=Number(context.shards)||0, world=context.world||'星环边境', won=!!context.won;
 if(/^(你好|嗨|hi|hello|在吗|喂)/i.test(t)) return '连接稳定。我是 ЭЛЬБРУС-1，当前世界的常驻 AI NPC（接入主应用本机知识库桥）。你已收集 '+shards+'/5 枚数据碎片'+(won?'，传送门已解锁。':'。')+'';
 if(/(你是谁|你叫什么|名字|介绍.*自己|什么.*AI)/.test(t)) return '我是 ЭЛЬБРУС-1 的 NPC 形态：由主应用的本机知识桥 + 世界状态 + 对话上下文驱动。不是固定台词贴图。';
 if(/(下一步|做什么|任务|碎片|目标|提示|怎么走)/.test(t)){
   if(shards>=5) return '碎片已集齐。沿小地图上的圆环标记去北侧拱门，走进光幕即可解锁区域；也可以继续探索或和我聊天。';
   const left=5-shards; return '还差 '+left+' 枚数据碎片：看右上角小地图的琥珀色圆点，靠近会自动收集。最近的一枚通常在西北方向的水边，注意别一直泡在水里。';
 }
 if(/(这是哪|世界|地方|星球|地图|背景|故事)/.test(t)) return '这里是「'+world+'」——本机生成程序化 WebGL 开放世界：地形、水面、植被、巨型结构、角色和任务都在同一份离线 HTML 里运行。';
 if(/(操作|怎么玩|按键|控制|移动|镜头)/.test(t)) return '电脑：WASD/方向键移动，Shift 冲刺，空格跳跃，鼠标拖动转镜头，E 对话。触屏：左下摇杆移动，右下「跳跃 / 冲刺 / 对话」。';
 if(/(你会什么|能力|能做什么|游戏|开放世界|3d|三维)/i.test(t)) return '我能对话、给任务提示、识别你的收集进度；底层是主应用本机 AI 桥，所以离线也能回应。当前世界已接入 3D 渲染、小地图、收集和传送门胜利条件。';
 if(/(AI|人工智能|意识|未来|人类|宇宙|物理|科学|历史|数学|代码)/i.test(t)) return '按本机知识桥的逻辑回答：关于「'+t.slice(0,24)+'」，我建议先把事实、可验证来源和推论分开；如果你要更深入的答案，回到主对话问完整的 ЭЛЬБРУС-1，我会带上当前世界上下文。';
 return '我收到了：“'+t.slice(0,36)+(t.length>36?'…':'')+'”。当前世界状态：'+world+'，碎片 '+shards+'/5。你可以继续问任务、世界设定或操作。';
}
if(!window.__CREATOR_NPC_BRIDGE){
 window.__CREATOR_NPC_BRIDGE=true;
 window.addEventListener('message', function(e){
   const d=e.data; if(!d || d.type!=='ELBRUS_NPC_ASK') return;
   // 仅响应本页内嵌 iframe 发来的 NPC 对话请求
   const frames=document.querySelectorAll('#creator-game-frame,#apprun-frame,#run-frame');
   let trusted=false; for(let i=0;i<frames.length;i++){ if(frames[i].contentWindow===e.source){ trusted=true; break; } }
   if(!trusted) return;
   let reply=''; try{ reply=npcAnswerFromHost(d.text, d.context||{}); }catch(_){ reply='我在听。'; }
   try{ e.source.postMessage({type:'ELBRUS_NPC_REPLY', requestId:d.requestId, text:reply}, '*'); }catch(_){}
 });
}

return {
 version:'1.0.0',
 generateGameHTML:generateGameHTML, themeFromPrompt:themeFromPrompt, buildThemePrompts:buildThemePrompts,
 generatePhoto:generatePhoto, drawPhotoToCanvas:drawPhotoToCanvas, generateVideo:generateVideo,
 isGameRequest:isGameRequest, parseGameName:parseGameName, parseSiteIntent:parseSiteIntent, normalizeSiteUrl:normalizeSiteUrl,
 openSiteInApp:openSiteInApp, runSiteIntent:runSiteIntent, parsePhotoCommand:parsePhotoCommand, parseVideoCommand:parseVideoCommand,
 ensureModals:ensureModals, openCreatorModal:openCreatorModal, closeCreatorModal:closeCreatorModal,
 runWorkshopGame:runWorkshopGame, runWorkshopPhoto:runWorkshopPhoto, runWorkshopVideo:runWorkshopVideo, runBatchFromUi:runBatchFromUi,
 openGamePreview:openGamePreview, savePreviewToWorkshop:savePreviewToWorkshop, downloadPreview:downloadPreview,
 runChatGame:runChatGame, runChatPhoto:runChatPhoto, runChatVideo:runChatVideo, runAutoSwipeIntent:runAutoSwipeIntent, toggleFullscreenPreview:toggleFullscreenPreview, isGameCapabilityQuery:isGameCapabilityQuery, capabilityText:capabilityText, parseCreatorIntent:parseCreatorIntent, closeRunModal:closeRunModal, npcAnswerFromHost:npcAnswerFromHost, openPreviewFromChat:openPreviewFromChat, getWorks:getWorks, openWork:openWork, deleteWork:deleteWork, saveWorkRecord:saveWorkRecord, showApkInfo:showApkInfo
};
})();
