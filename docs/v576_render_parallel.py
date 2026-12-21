#!/usr/bin/env python3
import os, subprocess, time, sys, json
ROOT='/home/user/Doubao/chats/38460859722799618'
SEG_DIR=ROOT+'/tests/v576_segments'
os.makedirs(SEG_DIR, exist_ok=True)
TOTAL=3600; SEG=300; WORKERS=2
jobs=[(i, i*SEG, min(SEG, TOTAL-i*SEG)) for i in range(TOTAL//SEG)]
# skip already complete segments
def ok(path, dur):
    if not os.path.exists(path) or os.path.getsize(path) < 50000: return False
    try:
        out=subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',path],text=True).strip()
        return abs(float(out)-dur) < 0.2
    except Exception: return False
pending=[]
for i,st,dur in jobs:
    out=f'{SEG_DIR}/seg_{i:02d}.mp4'
    if ok(out,dur): print(f'SKIP {i:02d} ok', flush=True)
    else: pending.append((i,st,dur,out))
print('pending',len(pending),'workers',WORKERS, flush=True)
running=[]; start=time.time(); done=0; total_jobs=len(jobs)
while pending or running:
    while pending and len(running)<WORKERS:
        i,st,dur,out=pending.pop(0)
        log=open(f'{SEG_DIR}/seg_{i:02d}.log','w')
        p=subprocess.Popen([sys.executable,'-u',ROOT+'/tests/v576_render_growth_video.py','--start',str(st),'--duration',str(dur),'--out',out],stdout=log,stderr=subprocess.STDOUT)
        running.append((i,p,log,out,dur)); print(f'START seg_{i:02d} t={st}-{st+dur}', flush=True)
    time.sleep(2)
    for item in running[:]:
        i,p,log,out,dur=item
        rc=p.poll()
        if rc is not None:
            log.close(); running.remove(item); done+=1
            good=rc==0 and ok(out,dur)
            print(f'END seg_{i:02d} rc={rc} good={good} elapsedWall={time.time()-start:.0f}s done={done}/{total_jobs}', flush=True)
            if not good:
                print('FAIL seg',i,'log:',open(f'{SEG_DIR}/seg_{i:02d}.log').read()[-800:], flush=True); sys.exit(1)
print('ALL SEGMENTS DONE wall',round(time.time()-start),'s', flush=True)
# concat
lst=f'{SEG_DIR}/concat.txt'
with open(lst,'w') as f:
    for i,_,_ in jobs: f.write(f"file '{SEG_DIR}/seg_{i:02d}.mp4'\n")
final=ROOT+'/dist/elbrus-v576-growth-timespan-1h-3x.mp4'
subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',lst,'-c','copy','-movflags','+faststart',final],check=True)
print('FINAL',final,os.path.getsize(final), flush=True)
