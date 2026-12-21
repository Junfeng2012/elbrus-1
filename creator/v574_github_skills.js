/* ===== v5.74 GitHub 自主技能摄取 + 自演化（声明式数据，不执行外部脚本） ===== */
(function(){
  'use strict';
  if (window.GHSKILL) return;
  var LS_KEY = 'elbrus_ghskills_v1';
  var CATALOG_URL = 'https://raw.githubusercontent.com/Junfeng2012/elbrus-1/main/skills/index.json';
  var ALLOWED_HOST = 'https://raw.githubusercontent.com/';
  var MAX_ITEMS = 260, MAX_EVOLVED = 160;

  /* 离线时也能启动的最小种子；联网后会用 GitHub 上的完整目录替换/补充 */
  var BUILTIN = [
    {id:'mitnc-apply',title:'MITNC-1.0 许可证应用流程',domain:'法务',kind:'skill',summary:'把 MIT + NO CLAUDE（MITNC-1.0）应用到自己的 GitHub 仓库：替换版权行、保留 NO CLAUDE 条款、README 标明 source-available 并保留第三方组件原许可证。',steps:['备份现有 LICENSE，避免下载失败时截断文件。','从 the-shop/mitnc 的 LICENSE 原文复制全文，只替换 Copyright 版权行。','README 写明 SPDX: LicenseRef-MITNC-1.0 与 source-available 属性。','提交推送后确认 GitHub 标签显示 Other / custom（预期）。'],tags:['MITNC','许可证','GitHub'],repo:'Junfeng2012/elbrus-1',path:'skills/mitnc-apply.json',url:'https://github.com/Junfeng2012/elbrus-1/blob/main/skills/mitnc-apply.json',license:'MITNC-1.0'},
    {id:'git-commit-hygiene',title:'小步提交与可回滚版本卫生',domain:'工程',kind:'skill',summary:'每次提交只表达一个可验证改动，保留可回滚点，并在强推前备份分支与记录校验和。',steps:['改前备份关键文件或打标签，记录文件哈希。','一次提交只做一件事，提交信息写清改动与验证结果。','运行最小回归与真实浏览器冒烟测试后再推送。','保持单提交历史时用 amend 并 force-with-lease。'],tags:['git','提交','回滚'],repo:'Junfeng2012/elbrus-1',path:'skills/git-commit-hygiene.json',url:'https://github.com/Junfeng2012/elbrus-1/blob/main/skills/git-commit-hygiene.json',license:'MITNC-1.0'},
    {id:'offline-first-data',title:'离线优先的数据持久化',domain:'架构',kind:'knowledge',summary:'本地优先应用应把主数据写在本机持久化存储，网络只做增量同步与备份；每次升级保留可迁移快照。',steps:['写入前做快照，失败可回滚。','主键与内容哈希双重去重，限制单条长度与总容量。','网络同步异步进行，失败不阻塞核心交互。','导出格式带 schema 版本号，升级做迁移。'],tags:['离线优先','本地存储','同步'],repo:'Junfeng2012/elbrus-1',path:'skills/offline-first-data.json',url:'https://github.com/Junfeng2012/elbrus-1/blob/main/skills/offline-first-data.json',license:'MITNC-1.0'},
    {id:'testing-regression',title:'回归测试与真实浏览器验收',domain:'测试',kind:'skill',summary:'每次修复都配一条能复现原问题的真实浏览器测试，并验证方向、坐标或状态量的实际变化，而不只看代码存在。',steps:['先写真实页面测试，用可量化指标证明修复前后差异。','覆盖反例、边界、重置与无 pageerror。','运行内置自检与上一版本全量回归，保存 JSON 报告与截图。','把测试脚本、报告与证据截图一起入库。'],tags:['测试','回归','Playwright'],repo:'Junfeng2012/elbrus-1',path:'skills/testing-regression.json',url:'https://github.com/Junfeng2012/elbrus-1/blob/main/skills/testing-regression.json',license:'MITNC-1.0'}
  ];

  var st = {version:1, items:{}, log:[], generation:0, evolutions:0, searches:0, lastSearch:'', lastSync:0, lastSyncOk:false, lastError:'', catalog:''};
  var syncing = null, uiBuilt = false;
  function now(){ return Date.now(); }
  function has(o,k){ return Object.prototype.hasOwnProperty.call(o,k); }
  function fnv(s){ var h = 2166136261 >>> 0; s = String(s || ''); for (var i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h>>>0).toString(36); }
  function mulberry32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clean(s, max){ s = String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ' ').replace(/\s+/g, ' ').trim(); return max ? s.slice(0, max) : s; }
  function safeText(s, max){
    s = clean(s, max);
    if (!s) return '';
    if (/<\s*\/?\s*(script|iframe|object|embed|svg|img)\b/i.test(s)) return '';
    if (/javascript\s*:/i.test(s)) return '';
    if (/\bon[a-z]+\s*=/i.test(s)) return '';
    if (/ignore\s+(all\s+)?(previous|prior)\s+instructions/i.test(s)) return '';
    if (/disregard\s+.*\binstructions\b/i.test(s)) return '';
    if (/system\s*prompt\s*[:=]/i.test(s)) return '';
    return s;
  }
  function safeArr(arr, maxN, maxLen){
    if (!Array.isArray(arr)) return [];
    var out = [], seen = {};
    for (var i=0;i<arr.length && out.length<maxN;i++){
      var v = safeText(arr[i], maxLen); if (!v) continue;
      var k = v.toLowerCase(); if (seen[k]) continue; seen[k] = 1; out.push(v);
    }
    return out;
  }
  function safeId(id){ id = String(id || '').toLowerCase(); return /^[a-z0-9][a-z0-9_-]{1,47}$/.test(id) ? id : ''; }
  function normCard(j, origin){
    if (!j || typeof j !== 'object') return null;
    var id = safeId(j.id); if (!id) return null;
    var title = safeText(j.title, 80); if (!title) return null;
    var summary = safeText(j.summary || j.snippet || '', 640); if (!summary) return null;
    var kind = j.kind === 'knowledge' ? 'knowledge' : 'skill';
    var domain = safeText(j.domain || '通用', 20) || '通用';
    var steps = safeArr(j.steps, 8, 220);
    var tags = safeArr(j.tags, 10, 24);
    var aliases = safeArr(j.aliases, 12, 40);
    var repo = safeText(j.repo || j.source_repo || 'Junfeng2012/elbrus-1', 80);
    var path = safeText(j.path || '', 160);
    var url = String(j.url || j.raw || '');
    if (url && url.indexOf('https://github.com/') !== 0 && url.indexOf(ALLOWED_HOST) !== 0) url = '';
    var license = safeText(j.license || 'MITNC-1.0', 30);
    return {id:id, title:title, domain:domain, kind:kind, summary:summary, steps:steps, tags:tags, aliases:aliases, repo:repo, path:path, url:url, license:license, trust:Number(j.trust)||1.2, gen:Number(j.gen)||0, parents:Array.isArray(j.parents)?j.parents.slice(0,2):[], origin:origin||j.origin||'github', uses:Number(j.uses)||0, children:Number(j.children)||0, at:Number(j.at)||now(), hash:fnv(title+'|'+summary+'|'+steps.join('|'))};
  }
  function load(){
    try {
      var raw = localStorage.getItem(LS_KEY); if (!raw) return;
      var p = JSON.parse(raw); if (!p || p.version !== 1) return;
      if (p.items && typeof p.items === 'object') st.items = p.items;
      if (Array.isArray(p.log)) st.log = p.log.slice(-40);
      st.generation = Number(p.generation)||0; st.evolutions = Number(p.evolutions)||0; st.searches = Number(p.searches)||0; st.lastSearch = String(p.lastSearch||'');
      st.lastSync = Number(p.lastSync)||0; st.lastSyncOk = !!p.lastSyncOk; st.lastError = String(p.lastError||''); st.catalog = String(p.catalog||'');
    } catch(_){}
  }
  function save(){
    try {
      st.items = st.items || {};
      var ids = Object.keys(st.items);
      if (ids.length > MAX_ITEMS) {
        var evolved = ids.filter(function(k){ return st.items[k].origin === 'evolved'; }).sort(function(a,b){ return fitness(st.items[b]) - fitness(st.items[a]); });
        while (Object.keys(st.items).length > MAX_ITEMS && evolved.length) delete st.items[evolved.pop()];
      }
      localStorage.setItem(LS_KEY, JSON.stringify(st));
    } catch(_){}
  }
  function log(msg, level){
    var line = {t:now(), m:String(msg).slice(0,240), l:level||'info'};
    st.log.push(line); if (st.log.length > 60) st.log = st.log.slice(-60);
    try { if (typeof addLog === 'function') addLog(level==='err'?'err':(level==='ok'?'sys':'dim'), 'GH.SKILL ' + line.m); } catch(_){}
  }
  function list(){ var a=[]; for (var k in st.items) if (has(st.items,k)) a.push(st.items[k]); return a; }
  function upsert(it){
    if (!it || !it.id) return false;
    var old = st.items[it.id];
    if (old) { it.uses = old.uses||0; it.children = old.children||0; if (old.at && it.origin==='github' && old.hash===it.hash) it.at = old.at; }
    st.items[it.id] = it; return true;
  }
  function seedBuiltin(){
    var n=0; BUILTIN.forEach(function(c){ var it=normCard(c,'builtin'); if (it && !st.items[it.id]) { it.at=now(); st.items[it.id]=it; n++; } }); return n;
  }
  function fetchGeneric(url, headers){
    if (typeof transportGet === 'function') {
      return Promise.resolve(transportGet(url, headers || {'Accept':'application/json,text/plain,*/*'})).then(function(r){
        if (!r || r.status < 200 || r.status >= 300 || !r.body) throw new Error('http_' + (r && r.status || 0) + (r && r.err ? '_' + r.err : ''));
        return String(r.body);
      });
    }
    return fetch(url, {method:'GET', headers:headers || {}}).then(function(r){ if (!r.ok) throw new Error('http_' + r.status); return r.text(); });
  }
  function fetchText(url){
    if (url.indexOf(ALLOWED_HOST) !== 0) return Promise.reject(new Error('non_github_raw_url_blocked'));
    return fetchGeneric(url, {'Accept':'application/json,text/plain,*/*'});
  }
  function parseJson(text){ try { return JSON.parse(String(text||'')); } catch(_){ return null; } }
  function makeRawItem(entry, text){
    if (!entry || typeof entry !== 'object') return null;
    var id = safeId('live-' + entry.id); if (!id) return null;
    var url = String(entry.url || ''); if (url.indexOf(ALLOWED_HOST) !== 0) return null;
    var raw = String(text || ''); if (!raw || raw.length > 400000) return null;
    if (/<\s*\/?\s*(script|iframe|object|embed)\b/i.test(raw) || /ignore\s+(all\s+)?(previous|prior)\s+instructions/i.test(raw)) return null;
    var title = safeText(entry.title || id, 80); if (!title) return null;
    var summary = '', steps = [], tags = safeArr(entry.tags, 10, 24);
    var lines = raw.split(/\r?\n/);
    if (/gitignore/i.test(entry.id || '') || /gitignore/i.test(entry.path || '')) {
      var pats = [], seenP = {};
      lines.forEach(function(l){ l=l.trim(); if (!l || l.charAt(0)==='#') return; if (seenP[l]) return; seenP[l]=1; pats.push(l); });
      steps = pats.slice(0, 8);
      summary = '从 GitHub 实时下载的 ' + String(entry.repo||'') + '/' + String(entry.path||'') + '，共 ' + pats.length + ' 条忽略规则；高频示例：' + pats.slice(0, 18).join('  ') + (pats.length>18?' …':'');
      if (!safeText(summary, 640)) return null;
      summary = safeText(summary, 640);
    } else {
      var plain = raw.replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^[#>*`\-|]+/gm, ' ').replace(/\s+/g, ' ').trim();
      summary = safeText(plain, 600); if (!summary) return null;
    }
    var repo = safeText(entry.repo || 'Junfeng2012/elbrus-1', 80);
    var path = safeText(entry.path || '', 160);
    return {id:id, title:title, domain:safeText(entry.domain||'知识',20)||'知识', kind:entry.kind==='skill'?'skill':'knowledge', summary:summary, steps:steps, tags:tags, repo:repo, path:path, url:url.indexOf(ALLOWED_HOST)===0?url:('https://github.com/'+repo), license:safeText(entry.license||'MITNC-1.0',30), trust:1.15, gen:0, parents:[], origin:'github-live', uses:0, children:0, at:now(), hash:fnv(title+'|'+summary)};
  }

  /* ---------- 模糊搜索并下载：本机目录打分 + GitHub 仓库搜索 + 地址解析 ---------- */
  function queryTokens(q){
    var raw = String(q || '').toLowerCase().trim(); var toks = raw.match(/[a-z0-9_\.\-]{2,}/g) || [];
    raw.replace(/[^\u4e00-\u9fff]+/g, ' ').split(/\s+/).filter(Boolean).forEach(function(run){ for (var i=0;i+1<run.length;i++) toks.push(run.slice(i,i+2)); });
    if (raw.length >= 2 && raw.length <= 40) toks.push(raw);
    var out = [], seen = {};
    toks.forEach(function(t){ t = String(t).replace(/^[.\-]+|[.\-]+$/g, ''); if (!t || seen[t]) return; seen[t] = 1; out.push(t); });
    return out;
  }
  function rawToPlain(raw){
    return String(raw || '').replace(/```[\s\S]*?```/g, ' ').replace(/<[^>]+>/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/^[#>*`\-|]+/gm, ' ').replace(/\s+/g, ' ').trim();
  }
  function localScore(it, q){
    var ql = String(q || '').toLowerCase().trim();
    var title = String(it.title || '').toLowerCase(), tags = ((it.tags || []).concat(it.aliases || [])).join(' ').toLowerCase(), summary = String(it.summary || '').toLowerCase();
    var repo = ((it.repo || '') + ' ' + (it.path || '')).toLowerCase(), dom = String(it.domain || '').toLowerCase();
    var score = 0;
    if (title.indexOf(ql) >= 0) score += 10;
    if (tags.indexOf(ql) >= 0) score += 4;
    queryTokens(ql).forEach(function(t){
      if (t.length < 2) return;
      if (title.indexOf(t) >= 0) score += 3;
      if (tags.indexOf(t) >= 0) score += 2;
      if (summary.indexOf(t) >= 0) score += 1;
      if (repo.indexOf(t) >= 0) score += 1;
      if (dom.indexOf(t) >= 0) score += 0.5;
    });
    return score;
  }
  function parseGitTarget(q){
    q = String(q || '').trim();
    var m = q.match(/^https?:\/\/raw\.githubusercontent\.com\/([^\/\s]+)\/([^\/\s]+)\/([^\/\s]+)\/(.+)$/i);
    if (m) return {kind:'raw', repo:m[1]+'/'+m[2], branch:m[3], path:m[4], url:q};
    m = q.match(/^https?:\/\/(?:www\.)?github\.com\/([^\/\s#?]+)\/([^\/\s#?]+)(?:\/(?:blob|raw|tree)\/([^\/\s#?]+)(?:\/([^\s#?]+))?)?/i);
    if (m) return {kind:'repo', repo:m[1]+'/'+m[2].replace(/\.git$/,''), branch:m[3]||'', path:m[4]||''};
    m = q.match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
    if (m) return {kind:'repo', repo:m[1]+'/'+m[2], branch:'', path:''};
    return null;
  }
  function makeSearchItem(meta, text){
    var raw = String(text || ''); if (!raw || raw.length > 400000) return null;
    if (/<\s*\/?\s*(script|iframe|object|embed)\b/i.test(raw) || /ignore\s+(all\s+)?(previous|prior)\s+instructions/i.test(raw)) return null;
    var plain = safeText(rawToPlain(raw), 700); if (!plain) return null;
    var summary = (meta.desc ? safeText('仓库简介：' + String(meta.desc).slice(0,160) + '；', 200) : '') + plain;
    summary = safeText(summary, 760); if (!summary) return null;
    var repo = safeText(meta.repo || '', 80); if (!repo) return null;
    var path = safeText(meta.path || 'README.md', 160);
    var label = safeText(meta.label || path.split('/').pop() || 'README', 28);
    var title = ('搜索下载 · ' + repo + ' · ' + label).slice(0, 80);
    var id = 'search-' + fnv((repo + '|' + path).toLowerCase()).slice(0, 10);
    var tags = safeArr((meta.tags || []).concat(queryTokens(repo.replace('/', ' '))), 8, 24);
    return {id:id, title:title, domain:'搜索下载', kind:'knowledge', summary:summary, steps:[], tags:tags, repo:repo, path:path, url:(meta.htmlUrl || ('https://github.com/' + repo)), license:safeText(meta.license || 'see-repo', 30), trust:1.22, gen:0, parents:[], origin:'github-search', uses:1, children:0, at:now(), hash:fnv(title + '|' + summary)};
  }
  function bytesOf(s){ try { return new Blob([s]).size; } catch(_){ return String(s||'').length; } }
  async function downloadLocalItem(it, query){
    var raw = '';
    if (it.url && it.url.indexOf(ALLOWED_HOST) === 0) raw = it.url;
    else if (it.repo && it.path && it.repo !== 'self-evolved') raw = ALLOWED_HOST + it.repo + '/main/' + it.path.replace(/^\/+/, '');
    if (!raw) return {ok:true, via:'local-evolved', query:query, itemId:it.id, title:it.title, repo:it.repo, path:it.path, bytes:bytesOf(it.summary), summary:it.summary};
    var txt;
    try { txt = await fetchText(raw); }
    catch(e1){
      // 分支可能不是 main：再试 master
      if (raw.indexOf('/main/') >= 0) { try { raw = raw.replace('/main/', '/master/'); txt = await fetchText(raw); } catch(e2){ throw e1; } }
      else throw e1;
    }
    var updated = null;
    if (/\.json(\?|$)/i.test(raw)) {
      var j = parseJson(txt); if (j) {
        j.repo = j.repo || j.source_repo || it.repo || 'Junfeng2012/elbrus-1';
        j.path = j.path || it.path;
        j.url = j.url || it.url || ('https://github.com/' + j.repo + '/blob/main/' + j.path);
        updated = normCard(j, it.origin === 'builtin' ? 'github' : (it.origin || 'github'));
        if (updated) { updated.trust = 1.25; updated.origin = it.origin === 'github-live' ? 'github-live' : 'github'; updated.at = now(); }
      }
    } else {
      var entry = {id:String(it.id || '').replace(/^live-/, ''), title:it.title, repo:it.repo, path:it.path, domain:it.domain, tags:it.tags, license:it.license, url:raw, kind:it.kind, trust:1.15};
      updated = makeRawItem(entry, txt);
    }
    if (!updated) throw new Error('invalid_or_unsafe_payload');
    updated.uses = (updated.uses || 0) + 1; updated.at = now();
    upsert(updated); loadIntoApp(); save();
    return {ok:true, via:'本地目录重下载', query:query, itemId:updated.id, title:updated.title, repo:updated.repo, path:updated.path, bytes:bytesOf(txt), summary:updated.summary, url:raw};
  }
  async function downloadByRawUrl(rawUrl, meta, query){
    var txt = await fetchText(rawUrl); var path = meta.path || '';
    if (!path) { try { path = new URL(rawUrl).pathname.split('/').slice(4).join('/'); } catch(_){ path = 'file'; } }
    var item = makeSearchItem({repo:meta.repo, path:path, label:meta.label || path.split('/').pop() || 'file', htmlUrl:meta.htmlUrl, license:meta.license, desc:meta.desc, tags:meta.tags}, txt);
    if (!item) throw new Error('invalid_or_unsafe_payload');
    upsert(item); loadIntoApp(); save();
    return {ok:true, via:meta.via || 'raw 地址直下', query:query, itemId:item.id, title:item.title, repo:item.repo, path:item.path, bytes:bytesOf(txt), summary:item.summary, url:rawUrl};
  }
  async function fetchRepoReadme(repo, branches, paths){
    var uniqB = [], seenB = {};
    branches.concat(['main','master']).forEach(function(b){ b = String(b || '').trim(); if (b && !seenB[b]) { seenB[b] = 1; uniqB.push(b); } });
    var uniqP = [], seenP = {};
    paths.concat(['README.md','readme.md','README.rst','README']).forEach(function(x){ if (x && !seenP[x]) { seenP[x] = 1; uniqP.push(x); } });
    for (var i=0;i<uniqB.length;i++) {
      for (var k=0;k<uniqP.length;k++) {
        var raw = ALLOWED_HOST + repo + '/' + uniqB[i] + '/' + uniqP[k];
        try { var txt = await fetchText(raw); if (txt && txt.length >= 20) return {raw:raw, text:txt, branch:uniqB[i], path:uniqP[k]}; } catch(_){}
      }
    }
    return null;
  }
  async function repoSearchDownload(query){
    var api = 'https://api.github.com/search/repositories?q=' + encodeURIComponent(query) + '&per_page=6&sort=stars&order=desc';
    var txt = await fetchGeneric(api, {'Accept':'application/vnd.github+json','User-Agent':'elbrus-1-local-client'});
    var j = parseJson(txt); if (!j || !Array.isArray(j.items)) throw new Error('github_search_bad_response');
    if (!j.items.length) throw new Error('github_search_no_result');
    var toks = queryTokens(query);
    var ranked = j.items.filter(function(x){ return x && x.full_name; }).map(function(it){
      var text = (it.full_name + ' ' + (it.description || '') + ' ' + (it.language || '') + ' ' + ((it.topics || []).join(' '))).toLowerCase();
      var sc = 0; toks.forEach(function(t){ if (text.indexOf(t) >= 0) sc += 1; });
      var _ql = query.toLowerCase().trim(), _nm = String(it.name || String(it.full_name || '').split('/').pop() || '').toLowerCase();
      if (_nm === _ql) sc += 40; else if (_nm.indexOf(_ql) >= 0) sc += 14;
      sc += Math.log(1 + (it.stargazers_count || 0)) * 0.12;
      return {it:it, sc:sc};
    }).sort(function(a,b){ return b.sc - a.sc; }).slice(0, 3);
    var lastErr = 'repo_search_no_readme';
    for (var i=0;i<ranked.length;i++) {
      var r = ranked[i].it; var repo = String(r.full_name || '');
      if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repo)) continue;
      try {
        var got = await fetchRepoReadme(repo, [r.default_branch || 'main'], []);
        if (!got) { lastErr = 'repo_search_no_readme'; continue; }
        var license = (r.license && (r.license.spdx_id || r.license.name)) || 'see-repo';
        var item = makeSearchItem({repo:repo, path:got.path, label:got.path.split('/').pop() || 'README', htmlUrl:r.html_url || ('https://github.com/' + repo), license:license, desc:r.description || '', tags:[r.language || ''].concat(r.topics || []).slice(0,6)}, got.text);
        if (!item) { lastErr = 'invalid_or_unsafe_payload'; continue; }
        upsert(item); loadIntoApp(); save();
        return {ok:true, via:'GitHub 模糊搜索', query:query, itemId:item.id, title:item.title, repo:repo, path:got.path, bytes:bytesOf(got.text), summary:item.summary, url:got.raw, license:license, stars:r.stargazers_count||0};
      } catch(e){ lastErr = (e && e.message) || String(e); }
    }
    throw new Error(lastErr);
  }
  function renderSearchResult(r){
    var el = document.getElementById('ghskills-search-result'); if (!el) return;
    if (!r) { el.className = 'gresult'; el.textContent = ''; return; }
    if (r.ok) {
      el.className = 'gresult ok';
      el.innerHTML = '<b>已找到并下载：</b>' + esc(r.title) + ' <span class="gmeta">[' + esc(r.via || '') + ' · ' + esc(r.repo || '') + (r.path ? ' / ' + esc(r.path) : '') + ' · ' + esc(r.bytes || 0) + ' 字节 · 已写入本机知识库]</span><br><span class="gmeta">' + esc(String(r.summary || '').slice(0, 220)) + '…</span>';
    } else {
      el.className = 'gresult err';
      el.innerHTML = '<b>未找到 / 下载失败：</b>' + esc(r.error || 'unknown') + ' <span class="gmeta">（已尝试本机目录与 GitHub 仓库模糊搜索）</span>';
    }
  }
  async function searchAndDownload(query){
    query = clean(query, 120); if (!query) { var er = {ok:false, error:'empty_query', query:query}; renderSearchResult(er); return er; }
    st.searches = (st.searches || 0) + 1; save();
    var el = document.getElementById('ghskills-search-result');
    if (el) { el.className = 'gresult'; el.innerHTML = '<span class="gmeta">正在解析「' + esc(query) + '」并尝试从 GitHub 下载…</span>'; }
    log('模糊搜索「' + query + '」→ 开始解析本机目录与 GitHub…', 'info'); render();
    try {
      if (/^https?:\/\//i.test(query) && !/^https?:\/\/(?:raw\.githubusercontent\.com|(?:www\.)?github\.com)\//i.test(query)) throw new Error('unsupported_url_host_only_github');
      var parsed = parseGitTarget(query), res = null;
      if (parsed && parsed.kind === 'raw') {
        var rm = parsed.path.match(/^([^\/]+)\/([^\/]+)\/([^\/]+)\/(.+)$/); // not used; keep path parsing below
        var parts = String(query).split('/');
        // https://raw.githubusercontent.com/owner/repo/branch/path...
        var idx = query.indexOf('raw.githubusercontent.com/'); var tail = query.slice(idx + 'raw.githubusercontent.com/'.length);
        var seg = tail.split('/'); var owner = seg.shift(), repoName = seg.shift(), branch = seg.shift(), rpath = seg.join('/');
        res = await downloadByRawUrl(query, {repo:owner + '/' + repoName, path:rpath, label:rpath.split('/').pop() || 'file', htmlUrl:'https://github.com/' + owner + '/' + repoName, license:'see-repo', desc:'', tags:[], via:'raw 地址直下'}, query);
      } else if (parsed && parsed.kind === 'repo') {
        if (parsed.path) {
          var rawUrl = ALLOWED_HOST + parsed.repo + '/' + (parsed.branch || 'main') + '/' + parsed.path;
          try { res = await downloadByRawUrl(rawUrl, {repo:parsed.repo, path:parsed.path, label:parsed.path.split('/').pop() || 'file', htmlUrl:'https://github.com/' + parsed.repo, license:'see-repo', desc:'', tags:[], via:'仓库地址直下'}, query); }
          catch(e0){ var got0 = await fetchRepoReadme(parsed.repo, [parsed.branch || 'main'], [parsed.path]); if (got0) res = await downloadByRawUrl(got0.raw, {repo:parsed.repo, path:got0.path, label:got0.path.split('/').pop() || 'file', htmlUrl:'https://github.com/' + parsed.repo, license:'see-repo', desc:'', tags:[], via:'仓库地址直下'}, query); }
        }
        if (!res) {
          var got1 = await fetchRepoReadme(parsed.repo, [parsed.branch || 'main'], parsed.path ? [parsed.path] : []);
          if (got1) res = await downloadByRawUrl(got1.raw, {repo:parsed.repo, path:got1.path, label:got1.path.split('/').pop() || 'README', htmlUrl:'https://github.com/' + parsed.repo, license:'see-repo', desc:'', tags:[], via:'仓库地址直下'}, query);
        }
        if (!res) throw new Error('repo_not_found_or_no_readme');
      } else {
        var ranked = list().map(function(it){ return {it:it, sc:localScore(it, query)}; }).filter(function(x){ return x.sc >= 3; }).sort(function(a,b){ return b.sc - a.sc || fitness(b.it) - fitness(a.it); });
        if (ranked.length) {
          try { res = await downloadLocalItem(ranked[0].it, query); } catch(e1){ res = null; }
          if (!res) { try { res = await repoSearchDownload(query); } catch(e2){ throw new Error('local_fetch_failed(' + ((e1 && e1.message) || e1) + '); ' + ((e2 && e2.message) || e2)); } }
        } else {
          res = await repoSearchDownload(query);
        }
      }
      if (!res || !res.ok) throw new Error((res && res.error) || 'download_failed');
      st.lastSearch = res.title; save();
      log('模糊搜索命中「' + query + '」→ ' + res.title + '（' + res.via + ' · ' + (res.bytes || 0) + ' 字节，已直接写入本机知识库）', 'ok');
      renderSearchResult(res); render();
      return res;
    } catch(e) {
      var fail = {ok:false, error:(e && e.message) || String(e), query:query};
      log('模糊搜索失败「' + query + '」：' + fail.error, 'err'); renderSearchResult(fail); render();
      return fail;
    }
  }

  /* ---------- 直接加载进应用知识库（cultureNotes），无需用户逐条审核 ---------- */
  function noteFor(it){
    var head = it.origin === 'evolved' ? '自演化技能 · ' : 'GitHub技能 · ';
    var snippet = it.summary + (it.steps && it.steps.length ? ' 步骤：' + it.steps.join('；') : '') + ' 来源：' + (it.repo||'') + (it.path?'/'+it.path:'') + ' · ' + (it.license||'') + ' · 第' + (it.gen||0) + '代';
    return {title: head + it.title, snippet: clean(snippet, 1200), domain: it.domain || 'GitHub技能', url: it.url || '', at: it.at || now(), kind:'info', source: 'GitHub:' + (it.repo || 'skills'), year:'', date:'', place:'', authors:''};
  }
  function loadIntoApp(){
    if (typeof mindEnsure !== 'function') return 0;
    var ms = mindEnsure(); if (!Array.isArray(ms.cultureNotes)) ms.cultureNotes = [];
    var map = {}; ms.cultureNotes.forEach(function(n,i){ if (n && n.title) map[n.title] = i; });
    var touched = 0;
    list().forEach(function(it){
      if (!it || !it.id) return;
      var nt = noteFor(it);
      if (has(map, nt.title)) {
        var cur = ms.cultureNotes[map[nt.title]];
        if (cur && (cur.snippet !== nt.snippet || cur.url !== nt.url || cur.domain !== nt.domain)) { cur.snippet = nt.snippet; cur.url = nt.url; cur.domain = nt.domain; cur.source = nt.source; cur.at = nt.at; touched++; }
      } else if (ms.cultureNotes.length < 10000) {
        ms.cultureNotes.push(nt); map[nt.title] = ms.cultureNotes.length - 1; touched++;
      }
    });
    if (touched) { try { if (typeof kbMarkDirty === 'function') kbMarkDirty(); } catch(_){} try { if (typeof kbStoreSaveSoon === 'function') kbStoreSaveSoon(); } catch(_){} try { if (typeof saveSettings === 'function') saveSettings(); } catch(_){} }
    return touched;
  }

  /* ---------- 自主同步：拉取 GitHub 目录 + 结构化技能 + 实时原文，全部自动校验入库 ---------- */
  function syncNow(opts){
    if (syncing) return syncing;
    opts = opts || {};
    syncing = (async function(){
      var summary = {ok:false, catalog:false, skills:0, live:0, rejected:0, errors:[], fallback:false, notes:0};
      var indexText;
      try { indexText = await fetchText(CATALOG_URL); }
      catch(e){
        st.lastSync = now(); st.lastSyncOk = false; st.lastError = 'catalog:' + ((e && e.message) || e);
        seedBuiltin(); var nt = loadIntoApp(); save(); log('离线回退：内置 ' + Object.keys(st.items).length + ' 张技能种子（联网后自动替换为 GitHub 版本）', 'err'); render();
        summary.fallback = true; summary.errors.push(st.lastError); summary.notes = nt; return summary;
      }
      var idx = parseJson(indexText);
      if (!idx || idx.schema !== 'elbrus-skill-index-v1' || !Array.isArray(idx.skills)) {
        st.lastSync = now(); st.lastSyncOk = false; st.lastError = 'bad_catalog_schema'; seedBuiltin(); loadIntoApp(); save(); log('目录 schema 校验失败，已回退内置种子', 'err'); render(); summary.errors.push(st.lastError); return summary;
      }
      summary.catalog = true; st.catalog = clean(idx.name || 'GitHub Skill Pack', 80);
      var base = String(idx.base || 'https://raw.githubusercontent.com/Junfeng2012/elbrus-1/main/');
      if (base.indexOf(ALLOWED_HOST) !== 0) base = 'https://raw.githubusercontent.com/Junfeng2012/elbrus-1/main/';
      /* 1) 结构化技能卡 */
      for (var i=0; i<idx.skills.length; i++){
        var e = idx.skills[i] || {}; var file = String(e.file || ''); if (!file || file.indexOf('..') >= 0 || file.charAt(0)==='/') { summary.rejected++; continue; }
        var url = /^https:\/\//.test(file) ? file : (base + file.replace(/^\/+/, ''));
        try {
          var txt = await fetchText(url); var j = parseJson(txt); if (!j) { summary.rejected++; continue; }
          j.repo = j.repo || j.source_repo || 'Junfeng2012/elbrus-1'; j.path = j.path || ('skills/' + file.split('/').pop());
          j.url = j.url || ('https://github.com/' + j.repo + '/blob/main/' + j.path);
          var it = normCard(j, 'github'); if (!it) { summary.rejected++; continue; }
          it.trust = 1.25; it.origin = 'github'; it.at = now(); upsert(it); summary.skills++;
        } catch(err){ summary.errors.push('skill:' + (e.id||i) + ':' + ((err && err.message)||err)); }
      }
      /* 2) 直接抓取 GitHub 仓库原文（许可证、官方模板等） */
      var live = Array.isArray(idx.live) ? idx.live : [];
      for (var k=0; k<live.length; k++){
        var le = live[k] || {};
        try {
          var ltxt = await fetchText(String(le.url || '')); var lit = makeRawItem(le, ltxt);
          if (!lit) { summary.rejected++; continue; }
          upsert(lit); summary.live++;
        } catch(err2){ summary.errors.push('live:' + (le.id||k) + ':' + ((err2 && err2.message)||err2)); }
      }
      /* 3) 在线多次同步后，已下架/失效的 GitHub 条目自然淘汰（保留本机演化出的） */
      var liveIds = {}; idx.skills.forEach(function(x){ if (x && x.id) liveIds[x.id] = 1; }); live.forEach(function(x){ if (x && x.id) liveIds['live-'+x.id] = 1; });
      for (var id in st.items) if (has(st.items,id)) { var o = st.items[id]; if ((o.origin==='github'||o.origin==='github-live') && !liveIds[id] && !liveIds[id.replace(/^live-/,'')]) delete st.items[id]; }
      var noteCount = loadIntoApp();
      summary.notes = noteCount; summary.ok = summary.skills > 0 || summary.live > 0;
      st.lastSync = now(); st.lastSyncOk = summary.ok; st.lastError = summary.errors.slice(0,3).join(' | ');
      save(); render();
      log('GitHub 自主同步：技能卡 ' + summary.skills + ' · 原文/模板 ' + summary.live + ' · 拒绝 ' + summary.rejected + (summary.errors.length?' · 错误 '+summary.errors.length:'') + ' · 入库笔记 ' + noteCount, summary.ok?'ok':'err');
      return summary;
    })();
    var p = syncing.then(function(r){ syncing = null; return r; }, function(e){ syncing = null; throw e; });
    syncing = p; return p;
  }

  /* ---------- 自演化：对已加载技能做交叉组合与变异，按适应度筛选后重新入库 ---------- */
  function fitness(it){
    var ageDays = Math.max(0, (now() - (it.at||now())) / 86400000);
    return (it.trust||1) + Math.log(1 + (it.uses||0))*0.6 + Math.log(1 + (it.children||0))*0.5 + (it.gen||0)*0.12 + 1/(1+ageDays);
  }
  function pickWeighted(pool, rng, excludeId){
    var cand = pool.filter(function(x){ return !excludeId || x.id !== excludeId; });
    if (!cand.length) return null;
    var ws = cand.map(function(x){ return Math.max(0.05, fitness(x)); }); var sum = ws.reduce(function(a,b){ return a+b; },0);
    var r = rng()*sum; for (var i=0;i<cand.length;i++){ r -= ws[i]; if (r <= 0) return cand[i]; } return cand[cand.length-1];
  }
  function shortTitle(t){ t=clean(t,40); return t.length>16?t.slice(0,15)+'…':t; }
  function evolve(n, seed){
    n = Math.max(1, Math.min(200, Math.floor(Number(n)||1)));
    var pool = list().filter(function(x){ return x && x.summary; });
    if (list().length < 2) { seedBuiltin(); pool = list(); }
    if (pool.length < 2) return {ok:false, error:'not_enough_skills', created:0};
    var rng = mulberry32((Number(seed) >>> 0) || ((now() & 0x7fffffff) >>> 0));
    var created = [], startGen = st.generation;
    for (var g=0; g<n; g++){
      var a = pickWeighted(pool, rng, null); var b = pickWeighted(pool, rng, a && a.id);
      if (!a || !b) break;
      var gen = Math.max(a.gen||0, b.gen||0) + 1;
      var mode = rng() < 0.72 ? 'cross' : 'mutate';
      var title, summary, steps = [], tags = [], parents = [a.id, b.id], domain;
      if (mode === 'cross') {
        title = '演化 G' + gen + ' · ' + shortTitle(a.title) + ' × ' + shortTitle(b.title);
        var sa = (a.steps && a.steps.length ? a.steps : [a.summary]).slice(0,2), sb = (b.steps && b.steps.length ? b.steps : [b.summary]).slice(0,2);
        steps = safeArr(sa.concat(sb, ['把两者合成一个最小可验证流程：先做小样本，再记录可复现结果并回看是否保留原技能的有效约束。']), 6, 220);
        summary = safeText('由 GitHub 已加载技能「' + a.title + '」与「' + b.title + '」自动交叉组合；继承 ' + (a.domain||'') + ' 与 ' + (b.domain||'') + ' 的规则，需在真实任务上验证后提升适应度。', 640);
        tags = safeArr((a.tags||[]).slice(0,3).concat((b.tags||[]).slice(0,3), ['演化','交叉']), 8, 24);
        domain = a.domain === b.domain ? a.domain : ((a.domain||'通用') + '×' + (b.domain||'通用')).slice(0,20);
      } else {
        title = '演化 G' + gen + ' · ' + shortTitle(a.title) + '（变异）';
        steps = (a.steps && a.steps.length ? a.steps.slice(0) : [a.summary]).slice(0,7);
        steps[Math.floor(rng()*steps.length)] = safeText(steps[Math.floor(rng()*steps.length)] + '（第' + gen + '代变异：先做最小可复现验证并写出结果与失败原因）', 220);
        summary = safeText('由已加载技能「' + a.title + '」自动变异得到第 ' + gen + ' 代流程；保留原步骤并追加可复现验证约束。', 640);
        tags = safeArr((a.tags||[]).slice(0,6).concat(['演化','变异']), 8, 24); domain = a.domain || '通用';
      }
      if (!title || !summary) continue;
      var id = 'evo-' + fnv(title + '|' + parents.join('+') + '|' + gen + '|' + g).slice(0,10);
      var _suf = ' #' + id.slice(-4); title = title.slice(0, 80 - _suf.length) + _suf;
      var it = normCard({id:id, title:title, domain:domain, kind:'skill', summary:summary, steps:steps, tags:tags, repo:'self-evolved', path:'evolved/'+id+'.json', url:'', license:(a.license||'MITNC-1.0'), trust:Math.max(a.trust||1,b.trust||1)+0.04*gen, gen:gen, parents:parents, origin:'evolved', at:now()}, 'evolved');
      if (!it) continue;
      it.at = now(); st.items[it.id] = it; a.children = (a.children||0)+1; b.children = (b.children||0)+1;
      if (gen > st.generation) st.generation = gen;
      st.evolutions = (st.evolutions||0)+1; created.push({id:it.id, title:it.title, gen:gen, mode:mode, parents:parents}); pool.push(it);
    }
    /* 适应度筛选：本机演化条目保留最多 160 个，弱的淘汰 */
    var evo = list().filter(function(x){ return x.origin === 'evolved'; }).sort(function(x,y){ return fitness(y)-fitness(x); });
    for (var d=MAX_EVOLVED; d<evo.length; d++) delete st.items[evo[d].id];
    var noteN = loadIntoApp(); save(); render();
    if (created.length) log('自演化 +' + created.length + ' 个（第 ' + startGen + ' → ' + st.generation + ' 代，池 ' + Object.keys(st.items).length + '，入库更新 ' + noteN + '）', 'ok');
    return {ok:created.length>0, created:created.length, generation:st.generation, evolutions:st.evolutions, total:Object.keys(st.items).length, sample:created.slice(0,3)};
  }
  function onSelfEvolveTick(){
    try {
      var r = evolve(1);
      if (r && r.ok && r.sample && r.sample[0] && typeof selfAgendaAdd === 'function') {
        var s = r.sample[0];
        try { selfAgendaAdd('把自演化技能「' + s.title + '」用于当前最近话题：先写出最小可复现验证，再决定是否保留。', true, '技能'); } catch(_){}
      }
      return r;
    } catch(e){ log('tick 演化失败：' + ((e && e.message) || e), 'err'); return null; }
  }

  /* ---------- 检索接口：供对话/知识查询使用，并记录适应度反馈 ---------- */
  function search(q, k){
    var raw = String(q || '').toLowerCase(); var toks = raw.match(/[a-z0-9_]{2,}/g) || [];
    raw.replace(/[^\u4e00-\u9fff]+/g, ' ').split(/\s+/).filter(Boolean).forEach(function(run){ for (var i=0;i+1<run.length;i++) toks.push(run.slice(i,i+2)); });
    if (!toks.length) return [];
    var scored = list().map(function(it){
      var text = (it.title + ' ' + it.summary + ' ' + (it.steps||[]).join(' ') + ' ' + (it.tags||[]).join(' ')).toLowerCase(); var sc=0;
      toks.forEach(function(t){ if (text.indexOf(t) >= 0) sc += t.length > 2 ? 2 : 1; });
      if (sc > 0) sc += fitness(it)*0.25;
      return {it:it, sc:sc};
    }).filter(function(x){ return x.sc>0; }).sort(function(a,b){ return b.sc-a.sc; }).slice(0, Math.max(1, Math.min(12, Number(k)||4)));
    scored.forEach(function(x){ x.it.uses = (x.it.uses||0)+1; });
    if (scored.length) { save(); }
    return scored.map(function(x){ return x.it; });
  }

  function status(){
    var its = list(), by = {github:0, 'github-live':0, 'github-search':0, evolved:0, builtin:0};
    its.forEach(function(it){ by[it.origin] = (by[it.origin]||0)+1; });
    var ms = (typeof mindEnsure === 'function') ? mindEnsure() : null;
    var noteN = 0; if (ms && Array.isArray(ms.cultureNotes)) noteN = ms.cultureNotes.filter(function(n){ return n && (String(n.title||'').indexOf('GitHub技能 · ')===0 || String(n.title||'').indexOf('自演化技能 · ')===0); }).length;
    return {ok:true, total:its.length, github:by.github, live:by['github-live'], searchItems:by['github-search'], evolved:by.evolved, builtin:by.builtin, generation:st.generation, evolutions:st.evolutions, searches:st.searches||0, lastSearch:st.lastSearch||'', lastSync:st.lastSync, lastSyncOk:st.lastSyncOk, lastError:st.lastError, catalog:st.catalog, notesInApp:noteN, syncing:!!syncing, log:st.log.slice(-12)};
  }
  function reset(){
    st = {version:1, items:{}, log:[], generation:0, evolutions:0, searches:0, lastSearch:'', lastSync:0, lastSyncOk:false, lastError:'', catalog:''};
    try { localStorage.removeItem(LS_KEY); } catch(_){}
    seedBuiltin(); loadIntoApp(); save(); render(); return status();
  }

  /* ---------- UI：不占顶栏，入口放在 AI 底座弹窗内 ---------- */
  function css(){
    if (document.getElementById('ghskills-style')) return;
    var s = document.createElement('style'); s.id='ghskills-style'; s.textContent =
      '#ghskills-modal .gbox{width:760px;max-width:96vw;max-height:88vh}'+
      '#ghskills-modal .gbody{padding:10px 12px;overflow:auto;white-space:normal;font-size:12px;line-height:1.65}'+
      '#ghskills-modal .grow{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:8px 0}'+
      '#ghskills-modal button{padding:5px 10px;border:1px solid #666;background:#151515;color:#ddd;font:inherit;cursor:pointer}'+
      '#ghskills-modal button:hover{border-color:#bbb;color:#fff}'+
      '#ghskills-modal button.primary{background:#d6d6d6;color:#111;border-color:#fff}'+
      '#ghskills-modal .gstat{padding:8px 10px;border:1px solid #444;background:#0c0c0c;margin-bottom:8px}'+
      '#ghskills-modal .glist{border:1px solid #333;max-height:38vh;overflow:auto}'+
      '#ghskills-modal .gitem{padding:6px 8px;border-bottom:1px solid #262626}'+
      '#ghskills-modal .gitem:last-child{border-bottom:0}'+
      '#ghskills-modal .gmeta{color:#9a9a9a;font-size:11px}'+
      '#ghskills-modal .glog{color:#8f8f8f;font-size:11px;margin-top:8px;white-space:pre-wrap}'+
      '#ghskills-modal .gsearch{display:flex;gap:8px;margin:8px 0 4px}'+
      '#ghskills-modal .gsearch input{flex:1;min-width:0;padding:7px 9px;background:#090909;border:1px solid #666;color:#eee;font:inherit;font-size:12px;outline:none}'+
      '#ghskills-modal .gsearch input:focus{border-color:#ddd;box-shadow:0 0 0 1px #555}'+
      '#ghskills-modal .gresult{padding:7px 9px;border:1px dashed #555;background:#0b0b0b;color:#ccc;font-size:11.5px;margin:4px 0 8px;min-height:32px}'+
      '#ghskills-modal .gresult.ok{border-style:solid;border-color:#9c9c9c;background:#111}'+
      '#ghskills-modal .gresult.err{border-style:solid;border-color:#805555;background:#140d0d}';
    document.head.appendChild(s);
  }
  function ensureUi(){
    if (uiBuilt) return; uiBuilt = true; css();
    var m = document.createElement('div'); m.id='ghskills-modal'; m.className='overlay'; m.hidden=true; m.style.zIndex='10095';
    m.innerHTML = '<div class="modal-box gbox"><div class="modal-head"><span>GITHUB 自主技能 / SELF-EVOLVING SKILLS</span><button type="button" id="ghskills-close">× 关闭</button></div>'+
      '<div class="gbody"><div id="ghskills-stat" class="gstat">读取状态中…</div>'+
      '<div class="gsearch"><input type="search" id="ghskills-query" placeholder="输入模糊名称 / 仓库地址 / 技能关键词：如 MITNC 协议、Node 忽略规则、lodash" autocomplete="off"><button type="button" id="ghskills-search-btn" class="primary">搜索并下载</button></div>'+
      '<div id="ghskills-search-result" class="gresult"><span class="gmeta">支持含糊用户词：先匹配本机技能目录，找不到时调用 GitHub 仓库搜索；输入 github.com/owner/repo 或 raw 地址会直接下载。只下载声明式 JSON/文本，不执行代码。</span></div>'+
      '<div class="grow"><button type="button" id="ghskills-sync" class="primary">立即同步 GitHub</button><button type="button" id="ghskills-evolve">自演化 20 代</button><button type="button" id="ghskills-refresh">刷新状态</button><button type="button" id="ghskills-reset">重置本地技能</button></div>'+
      '<div class="gmeta" style="margin:4px 0 6px">应用自动从 GitHub 拉取 MITNC 技能目录、技能卡与公开原文/模板，按 schema 校验后直接写入本机知识库和技能池，再交给自演化器交叉组合/变异；不需要逐条人工审核。只接受声明式 JSON 与纯文本知识，不执行外部脚本。</div>'+
      '<div id="ghskills-list" class="glist"></div><div id="ghskills-log" class="glog"></div></div></div>';
    document.body.appendChild(m);
    document.getElementById('ghskills-close').addEventListener('click', function(){ m.hidden=true; });
    m.addEventListener('click', function(e){ if (e.target === m) m.hidden=true; });
    document.getElementById('ghskills-sync').addEventListener('click', function(){ var b=this; b.disabled=true; b.textContent='同步中…'; syncNow().then(function(){ b.disabled=false; b.textContent='立即同步 GitHub'; render(); }); });
    document.getElementById('ghskills-evolve').addEventListener('click', function(){ var r=evolve(20); render(); });
    document.getElementById('ghskills-refresh').addEventListener('click', render);
    document.getElementById('ghskills-reset').addEventListener('click', function(){ reset(); renderSearchResult(null); });
    var _runSearch = function(){ var inp=document.getElementById('ghskills-query'); var btn=document.getElementById('ghskills-search-btn'); var q=inp?inp.value:''; if(!q.trim()){ if(inp) inp.focus(); return; } if(btn){ btn.disabled=true; btn.textContent='搜索中…'; } searchAndDownload(q).then(function(r){ if(btn){ btn.disabled=false; btn.textContent='搜索并下载'; } render(); }); };
    var _sb=document.getElementById('ghskills-search-btn'); if(_sb) _sb.addEventListener('click', _runSearch);
    var _qi=document.getElementById('ghskills-query'); if(_qi) _qi.addEventListener('keydown', function(e){ if(e.key==='Enter'){ e.preventDefault(); _runSearch(); } });
  }
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function render(){
    try {
      var stats = document.getElementById('ghskills-stat'); if (!stats) return;
      var s = status(); var when = s.lastSync ? new Date(s.lastSync).toLocaleString('zh-CN',{hour12:false}) : '尚未同步';
      stats.textContent = '已加载技能 ' + s.total + ' 条（GitHub 技能卡 ' + s.github + ' · 原文/模板 ' + s.live + ' · 搜索下载 ' + (s.searchItems||0) + ' · 自演化 ' + s.evolved + ' · 内置种子 ' + s.builtin + '） · 演化代数 ' + s.generation + ' · 模糊搜索 ' + (s.searches||0) + ' 次 · 已写入本机知识笔记 ' + s.notesInApp + ' 条 · 最近同步：' + when + (s.syncing?' · 正在同步…':'') + (s.lastError?' · 最近错误：'+s.lastError:'');
      var arr = list().sort(function(a,b){ return (b.origin==='evolved'?1:0)-(a.origin==='evolved'?1:0) || fitness(b)-fitness(a); });
      document.getElementById('ghskills-list').innerHTML = arr.length ? arr.map(function(it){
        var tag = it.origin==='evolved' ? '自演化 G'+it.gen : (it.origin==='github' ? 'GitHub 技能卡' : (it.origin==='github-live' ? 'GitHub 原文' : (it.origin==='github-search' ? 'GitHub 搜索下载' : '内置种子')));
        return '<div class="gitem"><div><b>'+esc(it.title)+'</b> <span class="gmeta">['+esc(tag)+' · '+esc(it.kind)+' · '+esc(it.domain)+']</span></div><div class="gmeta">'+esc(it.summary)+'</div><div class="gmeta">来源 '+esc(it.repo||'')+(it.path?' / '+esc(it.path):'')+' · '+esc(it.license||'')+' · 适应度 '+fitness(it).toFixed(2)+' · 使用 '+esc(it.uses||0)+' · 子代 '+esc(it.children||0)+'</div></div>';
      }).join('') : '<div class="gitem">暂无技能，点「立即同步 GitHub」。</div>';
      document.getElementById('ghskills-log').textContent = (s.log||[]).map(function(x){ var d=new Date(x.t); return '['+d.toLocaleTimeString('zh-CN',{hour12:false})+'] '+x.m; }).join('\n');
    } catch(_){}
  }
  function open(){ ensureUi(); render(); var m=document.getElementById('ghskills-modal'); if (m) m.hidden=false; }
  function addEntry(){
    try {
      var row = document.querySelector('#modal-foundation .test-row'); if (!row || document.getElementById('ghskills-open')) return;
      var b = document.createElement('button'); b.type='button'; b.id='ghskills-open'; b.textContent='GitHub 技能自主演化'; b.title='应用自动从 GitHub 下载技能/知识卡并直接加载到本机知识库，再由本机自演化器组合变异';
      b.addEventListener('click', open); row.appendChild(b);
    } catch(_){}
  }

  load();
  if (!list().length) { seedBuiltin(); }
  loadIntoApp();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function(){ addEntry(); setTimeout(autoSync, 6000); }); else { addEntry(); setTimeout(autoSync, 6000); }
  function autoSync(){
    if (window.__ghAutoOff) return;
    try { if (navigator.onLine === false) { seedBuiltin(); save(); render(); return; } } catch(_){}
    syncNow().then(function(r){ if (r && !r.ok && !r.fallback) seedBuiltin(); if (r && r.ok) { try { evolve(4); } catch(_){} } }).catch(function(){ seedBuiltin(); });
  }
  try { setInterval(function(){ if (!document.hidden) autoSync(); }, 30*60*1000); } catch(_){}
  try { if (typeof autoSelfEvolveTick === 'function') { var _origTick = autoSelfEvolveTick; autoSelfEvolveTick = function(){ var r = _origTick.apply(this, arguments); try { onSelfEvolveTick(); } catch(_){} return r; }; } } catch(_){}
  window.GHSKILL = { open:open, syncNow:syncNow, evolve:evolve, search:search, searchAndDownload:searchAndDownload, status:status, reset:reset, seedBuiltin:function(){ var n=seedBuiltin(); loadIntoApp(); save(); render(); return n; }, onSelfEvolveTick:onSelfEvolveTick, _items:function(){ return list(); }, _safeText:safeText, _normCard:normCard, _makeRawItem:makeRawItem, _isAllowedRaw:function(u){ return String(u||'').indexOf(ALLOWED_HOST)===0; }, _catalogUrl:CATALOG_URL };
})();
