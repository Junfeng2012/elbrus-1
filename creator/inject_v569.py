from pathlib import Path
import re
root=Path(__file__).resolve().parent.parent
html_path=root/'dist/elbrus-1.html'
s=html_path.read_text(encoding='utf-8')
bundle=(root/'creator/creator_bundle.js').read_text(encoding='utf-8')
feat=(root/'creator/v569_features.js').read_text(encoding='utf-8')
# 1 creator bundle replace
m=re.search(r'<script id="creator-bundle">.*?</script>\s*<script id="creator-wire">', s, re.S)
assert m, 'creator-bundle block not found'
new_block='<script id="creator-bundle">\n/* ================= ELBRUS CREATOR · 本机创作工坊 v5.69 ================= */\n'+bundle+'\n</script>\n<script id="creator-wire">'
s=s[:m.start()]+new_block+s[m.end():]
# 2 route autoswipe
old="""      } else if (_creatorReq.kind === 'capability') {
        assistant.genPending = false; assistant.finish = 'creator_capability'; assistant.content = Creator.capabilityText();
        addLog('sys', 'MODE = creator-capability');
      } else { assistant.genPending = false; assistant.finish = 'creator'; }"""
new="""      } else if (_creatorReq.kind === 'capability') {
        assistant.genPending = false; assistant.finish = 'creator_capability'; assistant.content = Creator.capabilityText();
        addLog('sys', 'MODE = creator-capability');
      } else if (_creatorReq.kind === 'autoswipe') {
        Creator.runAutoSwipeIntent(_creatorReq, assistant);
      } else { assistant.genPending = false; assistant.finish = 'creator'; }"""
if old in s:
    s=s.replace(old,new,1)
elif "kind === 'autoswipe'" not in s:
    raise SystemExit('route anchor not found')
# 3 topbar buttons
if 'id="btn-autoswipe"' not in s:
    anchor='      <button id="btn-creator"'
    assert anchor in s
    s=s.replace(anchor,'      <button id="btn-autoswipe" title="接管滑动：方块光标自动上滑；安卓 APK 可接管抖音/快手，手动滑动时自动让路不冲突">接管</button>\n'+anchor,1)
if 'id="btn-macro"' not in s:
    anchor='      <button id="btn-creator"'
    assert anchor in s
    s=s.replace(anchor,'      <button id="btn-macro" title="连点器：先手动示范一遍，再单次或循环复现，可开关、停止、保存操作">连点</button>\n'+anchor,1)
# 4 features + macro scripts before </body>
macro=(root/'creator/v569_macro.js').read_text(encoding='utf-8')
v570=(root/'creator/v570_features.js').read_text(encoding='utf-8')
v571e=(root/'creator/v571_engine.js').read_text(encoding='utf-8')
v571g=(root/'creator/v571_grower.js').read_text(encoding='utf-8')
v572c=(root/'creator/v572_continue.js').read_text(encoding='utf-8')
v574g=(root/'creator/v574_github_skills.js').read_text(encoding='utf-8')
v575t=(root/'creator/v575_timespan.js').read_text(encoding='utf-8')
for sid in ('v569-features','v569-macro','v570-features','v571-engine','v571-grower','v572-continue','v574-github-skills','v575-timespan'):
    s=re.sub(r'\n<script id="'+sid+r'">.*?</script>\s*(?=</body>)', '\n', s, flags=re.S)
assert s.count('</body>')>=1
idx=s.rfind('</body>')
s=s[:idx]+'\n<script id="v569-features">\n'+feat+'\n</script>\n<script id="v569-macro">\n'+macro+'\n</script>\n<script id="v570-features">\n'+v570+'\n</script>\n<script id="v571-engine">\n'+v571e+'\n</script>\n<script id="v571-grower">\n'+v571g+'\n</script>\n<script id="v572-continue">\n'+v572c+'\n</script>\n<script id="v574-github-skills">\n'+v574g+'\n</script>\n<script id="v575-timespan">\n'+v575t+'\n</script>\n'+s[idx:]
html_path.write_text(s,encoding='utf-8')
print('injected v5.69 bytes',len(s.encode('utf-8')),'chars',len(s))
