/* ===== v5.70 顶栏收拢：次要入口进“更多”下拉，宽屏/手机都不挤 ===== */
(function(){
'use strict';
function ensureStyle(){
 if(document.getElementById('elbrus-top-v570-style')) return;
 const st=document.createElement('style'); st.id='elbrus-top-v570-style';
 st.textContent=''+
 '#app{min-width:0!important}'+
 '#top{position:relative;flex-wrap:nowrap;width:100%!important;max-width:100vw!important;min-width:0!important;box-sizing:border-box!important}'+
 '#top .brand{min-width:0;flex:0 1 auto;overflow:hidden}'+
 '#top .status{min-width:0;overflow:hidden;flex:1 1 auto}'+
 '#top .acts{align-items:center;flex-wrap:nowrap;min-width:0}'+
 '@media(max-width:1500px){#top .brand .sub{display:none!important}#top .status .plate{display:none!important}}'+
 '@media(max-width:960px){#top .status #top-link #top-ai-name{display:none!important}#top .status #top-link .tl-arrow{display:none!important}}'+
 '@media(max-width:620px){#top .gear{display:none!important}#top .brand{font-size:11px!important}#top .status{display:none!important}}'+
 '#top .acts>button{flex:0 0 auto}'+
 '#btn-top-more{white-space:nowrap;cursor:pointer}'+
 '#btn-top-more.open{background:#2a2a2a!important;border-color:#aaa!important;color:#fff!important}'+
 '#top-more-menu{position:absolute;right:8px;top:calc(100% + 3px);z-index:95;display:none;flex-direction:column;min-width:164px;padding:4px;background:#141414;border:1px solid #666;box-shadow:0 10px 28px rgba(0,0,0,.72)}'+
 '#top-more-menu.open{display:flex}'+
 '#top-more-menu .tm-title{padding:5px 9px 4px;color:#888;font:10px var(--mono),ui-monospace,monospace;letter-spacing:.08em;border-bottom:1px solid #333;margin-bottom:3px}'+
 '#top-more-menu button{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;background:#141414!important;border:1px solid transparent!important;color:#ddd!important;padding:7px 10px!important;font:12px var(--mono),ui-monospace,monospace!important;cursor:pointer;white-space:nowrap}'+
 '#top-more-menu button:hover{background:#2a2a2a!important;border-color:#555!important;color:#fff!important}'+
 '#top-more-menu #btn-weakness b{color:#fff!important;background:#333!important;padding:0 6px;border:1px solid #555}'+
 '@media(max-width:760px){#top{padding-left:6px!important;padding-right:6px!important;gap:5px!important}.acts{gap:4px!important}.acts button{padding:4px 6px!important;font-size:10px!important}#top-more-menu{right:4px;min-width:148px}}';
 document.head.appendChild(st);
}
function setup(){
 ensureStyle();
 const acts=document.querySelector('#top .acts'); if(!acts) return;
 if(!document.getElementById('btn-top-more')){
   const btn=document.createElement('button'); btn.type='button'; btn.id='btn-top-more'; btn.textContent='更多 ▾'; btn.title='更多入口：手册 / AI底座 / 致敬 / 人民引擎'; btn.setAttribute('aria-haspopup','true'); btn.setAttribute('aria-expanded','false');
   const menu=document.createElement('div'); menu.id='top-more-menu'; menu.setAttribute('role','menu'); menu.hidden=false;
   menu.innerHTML='<div class="tm-title">更多入口 / ЕЩЁ</div>';
   acts.appendChild(btn); document.getElementById('top').appendChild(menu);
   const ids=['btn-help','btn-foundation','btn-reader','btn-weakness'];
   ids.forEach(function(id){ const el=document.getElementById(id); if(el){ el.setAttribute('role','menuitem'); menu.appendChild(el); } });
   const close=function(){ menu.classList.remove('open'); btn.classList.remove('open'); btn.setAttribute('aria-expanded','false'); btn.textContent='更多 ▾'; };
   const open=function(){ menu.classList.add('open'); btn.classList.add('open'); btn.setAttribute('aria-expanded','true'); btn.textContent='更多 ▴'; };
   btn.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); if(menu.classList.contains('open')) close(); else open(); });
   document.addEventListener('click', function(e){ if(!menu.classList.contains('open')) return; if(e.target===btn||btn.contains(e.target)||menu.contains(e.target)) return; close(); }, true);
   document.addEventListener('keydown', function(e){ if(e.key==='Escape') close(); });
   // 点击菜单内入口后自动收拢
   menu.addEventListener('click', function(e){ const b=e.target.closest('button'); if(b) setTimeout(close,60); });
 }
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded', setup); else setup();
setTimeout(setup,700); setTimeout(setup,1600);
window.TopMore={open:function(){ const m=document.getElementById('top-more-menu'),b=document.getElementById('btn-top-more'); if(m){m.classList.add('open'); if(b){b.classList.add('open'); b.textContent='更多 ▴';}} }, close:function(){ const m=document.getElementById('top-more-menu'),b=document.getElementById('btn-top-more'); if(m){m.classList.remove('open'); if(b){b.classList.remove('open'); b.textContent='更多 ▾';}} }};
})();
