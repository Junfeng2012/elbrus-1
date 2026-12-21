#!/usr/bin/env python3
# v5.77 1小时 3× 长测：左半 3D 网络单点生长 + 固定比例连续平滑旋转（30fps，无缩放跳变），右半 GitHub 模糊搜索下载面板
import os, sys, math, json, time, argparse, subprocess
import numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont

ROOT='/home/user/Doubao/chats/38460859722799618'
ASSETS=ROOT+'/tests/v575_long_assets'
GRAPH=ROOT+'/tests/v576_growth_graph.json'
W,H=1280,720
FPS=30
FULL_SECONDS=3600
BASE_SECONDS=10800
LEFT_W=640
TOP_H=44
BOT_H=64
NET_TOP=96
NET_H=552
RIGHT_TOP=44
RIGHT_H=H-TOP_H-BOT_H
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
FONTB='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
FONTM='/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf'
FONTMB='/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf'

EVENTS=[
    (0.00,-10000,'旧石器时代','打制石器 · 狩猎采集 · 火与洞穴（约公元前 10,000 年）','PALEOLITHIC'),
    (0.055,-3300,'文字与青铜','楔形文字 · 古埃及 · 青铜器 · 早期城市','BRONZE AGE'),
    (0.11,-500,'古典文明','雅典 · 孔子 · 波斯 · 印度 · 早期帝国','CLASSICAL'),
    (0.155,1500,'科学革命','印刷术 · 大航海 · 日心说 · 望远镜','SCIENCE'),
    (0.20,1760,'工业革命','蒸汽机 · 铁路 · 电力 · 现代城市','INDUSTRY'),
    (0.25,1969,'太空时代','登月 · 互联网 · 卫星 · 个人计算机','SPACE AGE'),
    (0.30,2026,'现在','本机 AI 自演化 · GitHub 技能自主下载','NOW'),
    (0.37,100000,'未来 · 太阳系文明','推测阶段：地外定居与恒星尺度工程（非预测）','FUTURE · SPECULATIVE'),
    (0.49,1000000000,'约 10 亿年后','太阳辐射持续增强 · 地球海洋逐步蒸发','+1 Gyr'),
    (0.61,3500000000,'约 35 亿年后','太阳光度继续升高 · 地表环境炽热','+3.5 Gyr'),
    (0.72,5000000000,'约 50 亿年后 · 红巨星','核心氢耗尽，外层膨胀逼近地球轨道','RED GIANT'),
    (0.84,5000000000,'红巨星最大','水星、金星被吞没 · 地球轨道受热潮汐影响','MAX RED GIANT'),
    (0.92,5000000000,'外层抛散','太阳不会“爆炸”：外层缓慢抛散成行星状星云','PLANETARY NEBULA'),
    (1.00,5000000000,'太阳终局 · 白矮星','致密核心成为白矮星并逐渐冷却 · 约 50 亿年后','WHITE DWARF'),
]

def F(sz,bold=False,mono=False):
    if mono: return ImageFont.truetype(FONTMB if bold else FONTM, sz)
    return ImageFont.truetype(FONTB if bold else FONT, sz, index=2)

def event_index(p):
    p=max(0.0,min(1.0,p)); idx=0
    for i,e in enumerate(EVENTS):
        if p>=e[0]: idx=i
        else: break
    return idx
def year_at(p):
    p=max(0.0,min(1.0,p)); i=event_index(p); e=EVENTS[i]
    if i>=len(EVENTS)-1: return e[1]
    n=EVENTS[i+1]; span=n[0]-e[0]
    if span<=0: return e[1]
    k=(p-e[0])/span
    return int(round(e[1]+(n[1]-e[1])*k))
def fmt_year(y):
    if y<0: return f'公元前 {abs(y):,} 年'
    if y<=2026: return f'公元 {y:,} 年'
    if y>=1_000_000_000: return f'公元 +{y/1_000_000_000:.2f} 十亿年'.replace('.00 十亿年',' 十亿年')
    if y>=10000: return f'公元 +{round(y/10000)} 万年'
    return f'公元 {y:,} 年'
def fmt_hms(sec):
    sec=max(0,int(sec)); h=sec//3600; m=(sec%3600)//60; s=sec%60
    return f'{h:02d}:{m:02d}:{s:02d}'

# -------- graph: app brainGrowOne algorithm, 1 core -> 180 nodes --------
G=json.load(open(GRAPH))
NODES=G['nodes']; LINKS=G['links']; N=len(NODES)
# birth time of node i: slow start from single core, continuous growth over the full hour
BIRTH=[0.0]+[FULL_SECONDS*((i/N)**1.15) for i in range(1,N)]
COORDS=np.array([[n['x'],n['y'],n['z']] for n in NODES],dtype=np.float64)
NODE_TYPE=[n['type'] for n in NODES]
LINK_A=np.array([l['a'] for l in LINKS],dtype=np.int32)
LINK_B=np.array([l['b'] for l in LINKS],dtype=np.int32)
LINK_CORE=np.array([1 if l.get('core') else 0 for l in LINKS],dtype=np.int32)

def active_count(t):
    # number of active nodes at time t (monotonic)
    lo,hi=0,N
    while lo<hi:
        mid=(lo+hi)//2
        if BIRTH[mid]<=t: lo=mid+1
        else: hi=mid
    return max(1,lo)

# v5.77：固定中心 + 固定比例投影（不再按当前节点包围盒逐帧重算，避免新节点出生时整体缩放/中心跳变造成卡顿感）
_FIXED_SCALE=min(LEFT_W*0.42, NET_H*0.80)
def _raw_project(P, t, w=LEFT_W, top=NET_TOP, h=NET_H):
    yaw=-0.35 + t*0.32          # 18.3°/s 连续旋转：30fps 下外圈每帧约 2px 位移，肉眼连续平滑
    pitch=0.18 + 0.12*math.sin(t*0.55)
    cy,sy=math.cos(yaw),math.sin(yaw); cp,sp=math.cos(pitch),math.sin(pitch)
    x1=P[:,0]*cy + P[:,2]*sy
    z1=-P[:,0]*sy + P[:,2]*cy
    y1=P[:,1]*cp - z1*sp
    z2=P[:,1]*sp + z1*cp
    persp=2.9/(4.4-z2)
    sx=x1*persp*_FIXED_SCALE
    sy_=-y1*persp*_FIXED_SCALE
    return sx,sy_,z2
def _compute_global_fit():
    maxdx=0.001; maxdy=0.001
    for t in np.linspace(0, TWO_PI/0.32, 120):  # 一整圈旋转
        sx,sy_,_=_raw_project(COORDS, float(t))
        maxdx=max(maxdx, float(np.max(np.abs(sx))))
        maxdy=max(maxdy, float(np.max(np.abs(sy_))))
    # 留出边距，保证 180 节点在任意旋转角度都完整留在左半画布内
    fx=(LEFT_W/2-30)/maxdx; fy=(NET_H/2-24)/maxdy
    return min(fx,fy)
import math as _m
TWO_PI=_m.pi*2
_GLOBAL_FIT=_compute_global_fit()
def project_network(t, n_active, w=LEFT_W, top=NET_TOP, h=NET_H):
    sx,sy_,z2=_raw_project(COORDS[:n_active], t)
    tx=w/2; ty=top+h/2
    return tx+sx*_GLOBAL_FIT, ty+sy_*_GLOBAL_FIT, z2

def draw_network(frame, t, sec):
    n_active=active_count(t)
    # subtle vertical divider & left background
    cv2.line(frame,(LEFT_W,TOP_H),(LEFT_W,H-BOT_H),(92,92,92),1,cv2.LINE_AA)
    # faint watermark like the app
    try:
        ov=frame[380:470, 30:420]
        cv2.putText(frame,'ELBRUS-1',(54,452),cv2.FONT_HERSHEY_SIMPLEX,2.2,(24,24,24),5,cv2.LINE_AA)
    except Exception: pass
    sx,sy_,z2=project_network(t,n_active)
    depth=np.clip((z2+1.6)/3.2,0,1)
    # links whose both endpoints active
    for k in range(len(LINKS)):
        a=int(LINK_A[k]); b=int(LINK_B[k])
        if b>=n_active: break
        d=float((depth[a]+depth[b])*0.5)
        core=int(LINK_CORE[k])
        val=int((78 if core else 40) + d*70)
        cv2.line(frame,(int(round(sx[a])),int(round(sy_[a]))),(int(round(sx[b])),int(round(sy_[b]))),(val,val,val),1,cv2.LINE_AA)
    # nodes far -> near
    order=np.argsort(z2)[::-1]
    viewK=max(0.78,min(1.04,LEFT_W/744.0))
    for idx in order:
        i=int(idx)
        if i>=n_active: continue
        d=float(depth[i]); r=(3.35 if NODE_TYPE[i]=='knowledge' else 3.05)*(0.80+d*0.44)*viewK
        r=max(2.25,min(4.4,r))
        x=int(round(sx[i])); y=int(round(sy_[i]))
        age=t-BIRTH[i]
        flash=0.0
        if i>0 and age>=0 and age<6.0: flash=1.0 if age<3.6 else max(0.0,1.0-(age-3.6)/2.4)
        if i==0:
            # single core point: bright white dot with slow pulse rings (especially clear at the beginning)
            cv2.circle(frame,(x,y),int(round(4.2+0.5*math.sin(t*2.0))),(245,245,245),-1,cv2.LINE_AA)
            for j in range(2):
                ph=((t*0.33)+j*0.5)%1.0
                rr=int(round(7+ph*21)); col=int(85*(1.0-ph)+18)
                cv2.circle(frame,(x,y),rr,(col,col,col),1,cv2.LINE_AA)
            continue
        if flash>0:
            ring_r=int(round(r*2.3+1.2+(1.0-flash)*5.5))
            cv2.circle(frame,(x,y),ring_r,(255,200,69),1,cv2.LINE_AA)
            cv2.circle(frame,(x,y),int(round(r*1.8+0.6)),(55,78,95),1,cv2.LINE_AA)
        rp=max(2,int(round(r)))
        if NODE_TYPE[i]=='knowledge':
            col=(255,255,255) if flash<=0 else (255,210,130)
            cv2.circle(frame,(x,y),rp,col,-1,cv2.LINE_AA)
        else:
            cv2.circle(frame,(x,y),rp,(8,8,8),-1,cv2.LINE_AA)
            col=(255,225,150) if flash>0 else (240,240,240)
            cv2.circle(frame,(x,y),rp,col,1,cv2.LINE_AA)
    # active links count
    link_active=int(np.sum(LINK_B<n_active))
    return n_active,link_active

# -------- right half: real app GitHub skills / fuzzy search screenshots, smooth crossfade --------
GH_NAMES=['gh_00_synced.png','gh_01_mitnc.png','gh_02_python.png','gh_03_java.png','gh_04_access.png','gh_05_repo.png','gh_06_raw.png','gh_07_docs.png','gh_08_evolved.png','gh_09_list.png']
GH_IMGS=[cv2.resize(cv2.imread(os.path.join(ASSETS,n),cv2.IMREAD_COLOR),(LEFT_W,RIGHT_H),interpolation=cv2.INTER_AREA) for n in GH_NAMES]
SLIDE_SEC=50.0; XFADE=0.8
def right_slide(t):
    ph=t%SLIDE_SEC; idx=int(t//SLIDE_SEC)%len(GH_IMGS); prev=(idx-1)%len(GH_IMGS)
    if ph<XFADE and t>0:
        k=ph/XFADE; k=k*k*(3-2*k)
        img=(GH_IMGS[prev].astype(np.float32)*(1-k)+GH_IMGS[idx].astype(np.float32)*k).astype(np.uint8)
    else: img=GH_IMGS[idx]
    return img

# -------- cached opaque text strips (BGR), regenerated once per second; all pasted by direct slice copy --------
_STATIC={}
def _pil_to_bgr(im):
    return cv2.cvtColor(np.array(im.convert('RGB')),cv2.COLOR_RGB2BGR)
def static_strips():
    if _STATIC: return _STATIC
    # top bar
    im=Image.new('RGB',(W,TOP_H),(5,5,5)); d=ImageDraw.Draw(im)
    d.text((16,10),'ЭЛЬБРУС-1  //  单点生长三维网络 × GitHub 自主下载  ·  3× 加速  ·  成片 01:00:00',font=F(13,True),fill=(236,236,236))
    d.text((W-16,11),'旧石器时代 → 太阳终局（约 50 亿年后）',font=F(13,True),fill=(196,196,196),anchor='ra')
    d.line([(0,TOP_H-1),(W,TOP_H-1)],fill=(95,95,95),width=1)
    _STATIC['top']=_pil_to_bgr(im)
    # right caption
    im=Image.new('RGB',(LEFT_W,26),(5,5,5)); d=ImageDraw.Draw(im)
    d.text((12,5),'GitHub · 模糊搜索框 → 找到并下载 → 直接写入本机知识库（实际应用画面）',font=F(11,True),fill=(222,222,222))
    d.line([(0,0),(LEFT_W,0)],fill=(70,70,70),width=1)
    _STATIC['cap']=_pil_to_bgr(im)
    return _STATIC
_HUD_CACHE={}
def left_hud(n_active):
    key=n_active
    if key in _HUD_CACHE: return _HUD_CACHE[key]
    link_active=int(np.sum(LINK_B<n_active))
    im=Image.new('RGB',(LEFT_W,48),(8,8,8)); d=ImageDraw.Draw(im)
    d.text((14,4),'三维代码意识网络 · 单点生长 · 固定比例连续旋转（30fps）',font=F(12,True),fill=(232,232,232))
    d.text((14,22),f'NODES {n_active:03d} / {N:03d}   SYNPSES {link_active:04d}   CENTER = 1 SEED',font=F(10,False,True),fill=(172,172,172))
    d.line([(0,47),(LEFT_W,47)],fill=(72,72,72),width=1)
    arr=_pil_to_bgr(im); _HUD_CACHE[key]=arr; return arr
_BOT_CACHE={}
def bottom_strip(sec):
    if sec in _BOT_CACHE: return _BOT_CACHE[sec]
    t=float(sec); p=t/FULL_SECONDS; idx=event_index(p); e=EVENTS[idx]; y=year_at(p)
    im=Image.new('RGB',(W,BOT_H),(5,5,5)); d=ImageDraw.Draw(im)
    d.line([(0,0),(W,0)],fill=(95,95,95),width=1)
    # static timeline + ticks (progress/playhead drawn per-frame on top)
    x0,x1=32,W-32; ly=20
    d.line([(x0,ly),(x1,ly)],fill=(70,70,70),width=2)
    for ev in EVENTS:
        ex=int(round(x0+(x1-x0)*ev[0])); near=abs(ev[0]-p)<=0.022
        col=(255,255,255) if (p>=ev[0] and near) else ((170,170,170) if p>=ev[0] else (75,75,75))
        rr=4 if near else 2
        d.ellipse([ex-rr,ly-rr,ex+rr,ly+rr],fill=col)
    d.text((30,25),e[2],font=F(17,True),fill=(248,248,248))
    wlab=d.textlength(e[2],font=F(17,True))
    d.text((30+wlab+16,29),fmt_year(y),font=F(14,True),fill=(215,215,215))
    d.text((W-30,26),f'{fmt_hms(t)} / 01:00:00',font=F(15,True,True),fill=(250,250,250),anchor='ra')
    d.text((W-30,45),f'等价基准 {fmt_hms(p*BASE_SECONDS)} / 03:00:00（×3 加速）',font=F(11,False),fill=(166,166,166),anchor='ra')
    arr=_pil_to_bgr(im); _BOT_CACHE[sec]=arr
    if len(_BOT_CACHE)>4: _BOT_CACHE.pop(next(iter(_BOT_CACHE)))
    return arr

def draw_timeline_progress(frame,p):
    x0,x1=32,W-32; y=H-BOT_H+20
    xp=int(round(x0+(x1-x0)*p))
    cv2.line(frame,(x0,y),(xp,y),(245,245,245),2,cv2.LINE_AA)
    cv2.circle(frame,(xp,y),5,(255,255,255),-1,cv2.LINE_AA)
    cv2.circle(frame,(xp,y),8,(185,185,185),1,cv2.LINE_AA)

def make_frame(t, sec, strips=None):
    st=static_strips()
    frame=np.full((H,W,3),8,dtype=np.uint8)
    rimg=right_slide(t)
    frame[RIGHT_TOP:RIGHT_TOP+RIGHT_H,LEFT_W:W]=rimg
    draw_network(frame,t,sec)
    frame[0:TOP_H,0:W]=st['top']
    frame[TOP_H+2:TOP_H+50,0:LEFT_W]=left_hud(active_count(t))
    frame[H-BOT_H-28:H-BOT_H-2,LEFT_W:W]=st['cap']
    frame[H-BOT_H:H,0:W]=bottom_strip(sec)
    draw_timeline_progress(frame,t/FULL_SECONDS)
    return frame

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--start',type=float,default=0.0)
    ap.add_argument('--duration',type=float,default=3600.0)
    ap.add_argument('--out',default=ROOT+'/tests/v577_smooth_raw.mp4')
    ap.add_argument('--bench',action='store_true')
    args=ap.parse_args()
    start=args.start; duration=min(args.duration,FULL_SECONDS-start)
    frames=int(round(duration*FPS))
    cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-vcodec','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-crf','24','-threads','1','-pix_fmt','yuv420p','-g','60','-keyint_min','30','-sc_threshold','0','-movflags','+faststart',args.out]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    t0=time.time(); sec_last=-1; strips=None
    for fi in range(frames):
        t=start+fi/FPS; sec=int(t)
        if sec!=sec_last: strips=True; sec_last=sec
        fr=make_frame(t,sec)
        proc.stdin.write(fr.tobytes())
    proc.stdin.close(); rc=proc.wait(); dt=time.time()-t0
    print(f'DONE {args.out} frames={frames} start={start} dur={duration} renderSec={dt:.2f} fps={frames/max(0.001,dt):.1f} rc={rc}')
if __name__=='__main__':
    main()
