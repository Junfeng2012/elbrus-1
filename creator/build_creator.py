import json
ow=open('creator/openworld_template.html',encoding='utf-8').read()
arc=open('creator/arcade2d_template.html',encoding='utf-8').read()
src=open('creator/creator_src.js',encoding='utf-8').read()
out=src.replace('__OPENWORLD_TEMPLATE__',json.dumps(ow,ensure_ascii=False).replace('</','<\\/')).replace('__ARCADE_TEMPLATE__',json.dumps(arc,ensure_ascii=False).replace('</','<\\/'))
open('creator/creator_bundle.js','w',encoding='utf-8').write(out)
print('bundle bytes',len(out))
