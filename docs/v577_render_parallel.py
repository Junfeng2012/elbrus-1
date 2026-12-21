#!/usr/bin/env python3
import os, sys, time, subprocess, json
ROOT='/home/user/Doubao/chats/38460859722799618'
SCRIPT=ROOT+'/tests/v577_render_growth_smooth.py'
SEGDIR=ROOT+'/tests/v577_segments'
FULL=3600.0
SEG=300.0
WORKERS=2
os.makedirs(SEGDIR,exist_ok=True)
segs=[(i*SEG,min(SEG,FULL-i*SEG)) for i in range(int(FULL/SEG))]
pending=list(enumerate(segs))
running=[]
logf=open(ROOT+'/tests/v577_render_parallel.log','a',buffering=1)
def log(m): logf.write(time.strftime('%H:%M:%S ')+m+'\n')
log(f'START segs={len(segs)} workers={WORKERS} seg={SEG}')
while pending or running:
    while pending and len(running)<WORKERS:
        idx,(st,du)=pending.pop(0)
        out=f'{SEGDIR}/seg_{idx:02d}.mp4'
        ok=os.path.exists(out) and os.path.getsize(out)>100000
        if ok:
            log(f'SKIP seg {idx:02d} exists {os.path.getsize(out)}'); continue
        cmd=[sys.executable,SCRIPT,'--start',str(st),'--duration',str(du),'--out',out]
        f=open(f'{SEGDIR}/seg_{idx:02d}.log','w')
        p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT)
        running.append((idx,p,time.time(),f)); log(f'LAUNCH seg {idx:02d} start={st} dur={du} pid={p.pid}')
    time.sleep(2)
    for item in list(running):
        idx,p,t0,f=item
        rc=p.poll()
        if rc is not None:
            f.close(); running.remove(item)
            out=f'{SEGDIR}/seg_{idx:02d}.mp4'; sz=os.path.getsize(out) if os.path.exists(out) else 0
            log(f'DONE seg {idx:02d} rc={rc} sec={time.time()-t0:.0f} bytes={sz}')
            if rc!=0 or sz<100000: log(f'ERROR seg {idx:02d} failed'); sys.exit(2)
log('ALL SEGMENTS DONE')
lst=ROOT+'/tests/v577_segments/concat_list.txt'
with open(lst,'w') as f:
    for i in range(len(segs)): f.write(f"file '{SEGDIR}/seg_{i:02d}.mp4'\n")
full_raw=ROOT+'/tests/v577_smooth_raw_full.mp4'
r=subprocess.run(['ffmpeg','-y','-loglevel','error','-f','concat','-safe','0','-i',lst,'-c','copy',full_raw])
log(f'CONCAT rc={r.returncode} bytes={os.path.getsize(full_raw) if os.path.exists(full_raw) else 0}')
sys.exit(r.returncode)
