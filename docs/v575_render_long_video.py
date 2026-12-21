#!/usr/bin/env python3
import os, sys, math, time, argparse, subprocess
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT='/home/user/Doubao/chats/38460859722799618'
ASSETS=ROOT+'/tests/v575_long_assets'
W,H=1280,720
FPS=2
FULL_SECONDS=3600
BASE_SECONDS=10800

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
FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Medium.ttc'
FONTB='/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
def F(sz,bold=False):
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

def load_assets():
    nets=[]; i=0
    while os.path.exists(f'{ASSETS}/net_{i:02d}.png'):
        nets.append(Image.open(f'{ASSETS}/net_{i:02d}.png').convert('RGB').resize((640,720), Image.LANCZOS)); i+=1
    gh_names=['gh_00_synced.png','gh_01_mitnc.png','gh_02_python.png','gh_03_java.png','gh_04_access.png','gh_05_repo.png','gh_06_raw.png','gh_07_docs.png','gh_08_evolved.png','gh_09_list.png']
    ghs=[Image.open(f'{ASSETS}/{n}').convert('RGB').resize((640,720), Image.LANCZOS) for n in gh_names]
    return nets, ghs

def blend(a,b,k):
    if k<=0: return a
    if k>=1: return b
    return Image.blend(a,b,k)

def draw_center_text(d, box, text, font, fill):
    x,y=box
    d.text((x,y), text, font=font, fill=fill, anchor='mm')

def draw_frame(t, nets, ghs, dur, fonts, title_alpha=0.0):
    p=max(0.0,min(1.0,t/dur))
    # left network frame: slow rotation cycle (36s per revolution at full hour scale)
    if dur>100:
        ni=int((t*1.0)%len(nets))
    else:
        ni=int(t*2.5)%len(nets)
    fr=Image.new('RGB',(W,H),(8,8,8))
    fr.paste(nets[ni],(0,0))
    # right GitHub frames: 40s each cycle over 10 frames (400s cycle at full hour)
    if dur>100:
        period=400.0; step=40.0; ph=(t%period); gi=int(ph//step)%len(ghs); prev=(gi-1)%len(ghs); local=ph-gi*step
        k=min(1.0,local/2.0) if gi!=0 or ph>=0 else 1.0
        # at cycle start, ph near 0 is within gi=0 local small: blend from previous cycle's last frame
        if gi==0 and local<2.0: k=local/2.0; prev=len(ghs)-1
        else: k=1.0 if local>=2.0 else local/2.0
        gimg=blend(ghs[prev],ghs[gi],k) if k<1.0 else ghs[gi]
    else:
        gimg=ghs[int(t/3.0)%len(ghs)]
    fr.paste(gimg,(640,0))
    d=ImageDraw.Draw(fr,'RGBA')
    # center divider
    d.line([(639,0),(639,H)], fill=(120,120,120,180), width=1)
    # top HUD
    d.rectangle([0,0,W,50], fill=(5,5,5,242))
    d.line([(0,50),(W,50)], fill=(105,105,105,230), width=1)
    d.text((20,10),'ЭЛЬБРУС-1  //  极限时间跨度长测 · 3× 加速  ·  成片 01:00:00',font=fonts['top'],fill=(235,235,235,255))
    d.text((W-20,12),'旧石器时代 → 太阳终局（约 50 亿年后）',font=fonts['top2'],fill=(190,190,190,255),anchor='ra')
    d.text((20,30),'PALEOLITHIC → WHITE DWARF   ·   基准 03:00:00 极限跨度 ÷ 3× = 01:00:00   ·   非等比例叙事时间轴',font=fonts['tiny'],fill=(130,130,130,255))
    # scene badges
    d.rectangle([14,58,452,84], fill=(4,4,4,205))
    d.text((22,62),'01 / 三维代码意识网络 · 121 节点 · 实时旋转',font=fonts['badge'],fill=(235,235,235,245))
    d.rectangle([654,58,1266,84], fill=(4,4,4,215))
    d.text((662,62),'02 / GitHub 模糊搜索 → 下载 → 直接加载 → 自演化',font=fonts['badge'],fill=(235,235,235,245))
    # bottom HUD
    by=594
    d.rectangle([0,by,W,H], fill=(5,5,5,238))
    d.line([(0,by),(W,by)], fill=(120,120,120,235), width=1)
    idx=event_index(p); e=EVENTS[idx]; y=year_at(p)
    d.text((24,by+10),f'{e[4]}  //  {idx+1:02d} / {len(EVENTS):02d}',font=fonts['tag'],fill=(170,170,170,255))
    d.text((24,by+21),e[2],font=fonts['era'],fill=(245,245,245,255))
    d.text((24,by+55),f'{fmt_year(y)}   ·   {e[3]}',font=fonts['sub'],fill=(190,190,190,255))
    # right: clock + base + sun
    d.text((W-24,by+12),f'{fmt_hms(t)} / {fmt_hms(dur)}',font=fonts['clock'],fill=(240,240,240,255),anchor='ra')
    d.text((W-24,by+38),f'等价基准 {fmt_hms(t*BASE_SECONDS/dur)} / {fmt_hms(BASE_SECONDS)}（3× 加速）',font=fonts['sub'],fill=(175,175,175,255),anchor='ra')
    # sun phase icon
    sx,sy=W-58,by+80
    if p>=0.985: sr,sc=6,(250,250,250,255)
    elif p>=0.92: sr,sc=9,(240,240,240,255)
    elif p>=0.72: sr,sc=18,(220,140,100,245)
    elif p>=0.60: sr,sc=12+(p-0.60)*45,(235,205,170,245)
    else: sr,sc=9,(235,235,235,245)
    d.ellipse([sx-sr,sy-sr,sx+sr,sy+sr],fill=sc)
    d.text((W-76,by+72),('白矮星' if p>=0.985 else ('行星状星云' if p>=0.92 else ('红巨星' if p>=0.72 else ('地球轨道升温' if p>=0.60 else '太阳')))),font=fonts['tiny'],fill=(175,175,175,255),anchor='ra')
    # progress bar with ticks
    x0,x1=24,W-24; yy=H-12
    d.rectangle([x0,yy,x1,yy+4],fill=(55,55,55,255))
    d.rectangle([x0,yy,x0+int((x1-x0)*p),yy+4],fill=(225,225,225,255))
    for i,ev in enumerate(EVENTS):
        ex=x0+int((x1-x0)*ev[0]); near=abs(ev[0]-p)<0.015
        r=4 if near else 2
        d.ellipse([ex-r,yy+2-r,ex+r,yy+2+r],fill=(255,255,255,255) if p>=ev[0] else (100,100,100,255))
    # opening title overlay
    if title_alpha>0:
        ov=Image.new('RGBA',(W,H),(0,0,0,0)); od=ImageDraw.Draw(ov)
        od.rectangle([0,0,W,H],fill=(0,0,0,int(215*title_alpha)))
        od.text((W//2,H//2-92),'ЭЛЬБРУС-1 · 极限时间跨度长测',font=fonts['title1'],fill=(190,190,190,int(255*title_alpha)),anchor='mm')
        od.text((W//2,H//2-18),'旧石器时代 → 太阳终局',font=fonts['title2'],fill=(250,250,250,int(255*title_alpha)),anchor='mm')
        od.text((W//2,H//2+52),'成片 1 小时（3600 秒） · 3× 加速 · 基准 3 小时',font=fonts['title3'],fill=(225,225,225,int(255*title_alpha)),anchor='mm')
        od.text((W//2,H//2+96),'左半：三维代码意识网络　｜　右半：GitHub 模糊搜索 → 下载 → 知识库 → 自演化',font=fonts['title4'],fill=(180,180,180,int(255*title_alpha)),anchor='mm')
        fr=Image.alpha_composite(fr.convert('RGBA'),ov).convert('RGB')
    return fr

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('--seconds',type=float,default=FULL_SECONDS)
    ap.add_argument('--fps',type=int,default=FPS)
    ap.add_argument('--out',default=ROOT+'/dist/elbrus-v575-timespan-1h-3x.mp4')
    ap.add_argument('--frames-dir',default='')
    ap.add_argument('--bench',type=int,default=0)
    args=ap.parse_args()
    nets,ghs=load_assets()
    assert len(nets)>=36 and len(ghs)>=10, (len(nets),len(ghs))
    fonts={
      'top':F(17,True),'top2':F(14),'tiny':F(11),'badge':F(13,True),'tag':F(11),'era':F(25,True),
      'sub':F(13),'clock':F(17,True),'title1':F(16),'title2':F(42,True),'title3':F(19),'title4':F(14),
    }
    if args.bench:
        t0=time.time()
        for i in range(args.bench):
            t=i*args.seconds/args.bench
            fr=draw_frame(t,nets,ghs,args.seconds,fonts,0)
        dt=time.time()-t0
        print(f'bench {args.bench} frames {dt:.2f}s => {dt/args.bench*1000:.1f} ms/frame; full {args.seconds*args.fps:.0f} frames ~ {dt/args.bench*args.seconds*args.fps/60:.1f} min')
        if args.frames_dir:
            os.makedirs(args.frames_dir,exist_ok=True)
            for i in [0,int(args.seconds*0.3*args.fps),int(args.seconds*0.72*args.fps),int(args.seconds*args.fps)-1]:
                if 0<=i<args.seconds*args.fps:
                    draw_frame(i/args.fps,nets,ghs,args.seconds,fonts,1.0 if i==0 else 0.0).save(f'{args.frames_dir}/preview_{i:05d}.jpg',quality=90)
        return
    total=int(round(args.seconds*args.fps))
    cmd=['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(args.fps),'-i','-',
         '-t',str(args.seconds),'-c:v','libx264','-preset','superfast','-crf','27','-pix_fmt','yuv420p','-movflags','+faststart',args.out]
    proc=subprocess.Popen(cmd,stdin=subprocess.PIPE)
    t0=time.time()
    try:
        for i in range(total):
            t=i/args.fps
            ta=0.0
            if t<4.0: ta=min(1.0,t/0.7)
            elif t<5.2: ta=max(0.0,(5.2-t)/1.2)
            fr=draw_frame(t,nets,ghs,args.seconds,fonts,ta)
            proc.stdin.write(fr.tobytes())
            if i%300==0:
                el=time.time()-t0; print(f'frame {i}/{total} t={t:.1f}s elapsed={el:.0f}s',flush=True)
        proc.stdin.close(); rc=proc.wait()
    except BrokenPipeError:
        rc=proc.wait()
    print('done rc',rc,'elapsed',round(time.time()-t0,1),'bytes',os.path.getsize(args.out) if os.path.exists(args.out) else 0,flush=True)
    if rc!=0: raise SystemExit(rc)

if __name__=='__main__':
    main()
