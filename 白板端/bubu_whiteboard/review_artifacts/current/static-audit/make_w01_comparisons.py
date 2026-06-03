from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
root = Path(r'C:\Users\Stardust\Desktop\群项目')
anchor_dir = root / 'Plan' / 'Plan_2' / '白板端UI概念图_新版锚点' / '未固化_随堂练语音助手_暂存'
shot_dir = root / 'bubu-prototype-design' / '白板端' / 'bubu_whiteboard' / 'review_artifacts' / 'current' / 'static-audit'
out_dir = shot_dir / 'comparisons'
out_dir.mkdir(parents=True, exist_ok=True)
files = {
 'W01A':'W01A_v3_随堂练推送后_等待统计回收界面.png',
 'W01B':'W01B_v3_随堂练自动批阅后_讲解白板端界面.png',
 'W01C':'W01C_v3_语音助手_Apple边缘柔光形态.png',
}
try:
    font = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 18)
except Exception:
    font = None
for view, fname in files.items():
    anchor = Image.open(anchor_dir / fname).convert('RGB')
    shot = Image.open(shot_dir / f'whiteboard-static-fix-{view}.png').convert('RGB')
    anchor_r = anchor.resize(shot.size, Image.Resampling.LANCZOS)
    gap=24; top=42
    canvas=Image.new('RGB',(shot.width*2+gap, shot.height+top),(246,248,252))
    canvas.paste(anchor_r,(0,top)); canvas.paste(shot,(shot.width+gap,top))
    d=ImageDraw.Draw(canvas)
    d.text((12,10),f'{view} v3 锚点 resized',fill=(15,23,42),font=font)
    d.text((shot.width+gap+12,10),f'{view} 当前截图',fill=(15,23,42),font=font)
    out=out_dir / f'{view}-v3-anchor-vs-current.png'
    canvas.save(out)
    print(out)
