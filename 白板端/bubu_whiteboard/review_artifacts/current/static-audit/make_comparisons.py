from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
root = Path(r'C:\Users\Stardust\Desktop\群项目')
anchor_dir = root / 'Plan' / 'Plan_2' / '白板端UI概念图_新版锚点' / '已确认样式锚点_可拖动边栏'
shot_dir = root / 'bubu-prototype-design' / '白板端' / 'bubu_whiteboard' / 'review_artifacts' / 'current' / 'static-audit'
out_dir = shot_dir / 'comparisons'
out_dir.mkdir(parents=True, exist_ok=True)
files = {
 'A01':'W00A01_悬浮球_点击笔_二三环展开.png',
 'A02':'W00A02_v2_悬浮球_板擦_单二环擦除模式.png',
 'A03':'W00A03_悬浮球_点击截屏_三向拖动目标.png',
 'A04':'W00A04_v7_悬浮球_学科工具_左下锚点展开_文字修正.png',
 'A05':'W00A05_悬浮球_点击选择_智能选区菜单.png',
 'A06':'W00A06_悬浮球_点击更多_语音设置随机点名.png',
 'A07':'W00A07_悬浮球_点击撤销_直接撤销反馈.png',
}
try:
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 18)
    small = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 14)
except Exception:
    font = small = None
summary=[]
for view, fname in files.items():
    anchor_path = anchor_dir / fname
    shot_path = shot_dir / f'whiteboard-static-audit-{view}.png'
    anchor = Image.open(anchor_path).convert('RGB')
    shot = Image.open(shot_path).convert('RGB')
    anchor_r = anchor.resize(shot.size, Image.Resampling.LANCZOS)
    gap=24; top=42
    canvas=Image.new('RGB',(shot.width*2+gap, shot.height+top),(246,248,252))
    canvas.paste(anchor_r,(0,top))
    canvas.paste(shot,(shot.width+gap,top))
    d=ImageDraw.Draw(canvas)
    d.text((12,10),f'{view} 锚点 resized',fill=(15,23,42),font=font)
    d.text((shot.width+gap+12,10),f'{view} 当前截图',fill=(15,23,42),font=font)
    out=out_dir / f'{view}-anchor-vs-current.png'
    canvas.save(out)
    w,h=shot.size
    crop_specs={
      'center': (int(w*0.30), int(h*0.18), int(w*0.68), int(h*0.62)),
      'right': (int(w*0.55), int(h*0.10), int(w*0.98), int(h*0.72)),
      'bottom': (int(w*0.15), int(h*0.68), int(w*0.92), int(h*0.98)),
    }
    for cname, box in crop_specs.items():
        a_crop=anchor_r.crop(box); s_crop=shot.crop(box)
        c=Image.new('RGB',(a_crop.width*2+gap,a_crop.height+top),(246,248,252))
        c.paste(a_crop,(0,top)); c.paste(s_crop,(a_crop.width+gap,top))
        dc=ImageDraw.Draw(c)
        dc.text((8,10),f'{view} {cname} anchor',fill=(15,23,42),font=small)
        dc.text((a_crop.width+gap+8,10),f'{view} {cname} current',fill=(15,23,42),font=small)
        c.save(out_dir / f'{view}-{cname}-crop.png')
    summary.append(str(out))
print('\n'.join(summary))
