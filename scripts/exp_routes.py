# 練等路線圖：從區域大地圖裁切 → img/exp/*.webp，座標換成圖上百分比 → data/exproutes.js
# 用法：python scripts/exp_routes.py <放區域地圖 png 的資料夾>（區域圖：artalemaplestory.com/images/maps/zh/<區域>.png）
# 點的座標（%）取自同一網站各區域地圖上的地圖點位置
import json, os, sys
from PIL import Image

W0, H0 = 1760, 1292
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..') + '/'
SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
TOWN, ROUTE, SPOT, SPOT2, GRAY = '#6B7A90', '#3B7DD8', '#E0662B', '#8A4FD0', '#6B7A90'

MAPS = [
  dict(id='henesys', src='victoria-island', crop=(30, 60, 64, 90), title='弓箭手村一帶（維多利亞島）',
    pts=dict(town=(45.7, 80.7), empty=(42.3, 76.9), hill=(53.5, 80.1), bush=(55.4, 75.6), forest=(56.5, 70.1), blue=(57.5, 74.5)),
    lines=[(SPOT, ['town', 'empty']), (SPOT2, ['town', 'hill', 'bush', 'forest'])],
    marks=[('弓箭手村', 'town', TOWN, 2), ('① 空屋：菇菇寶貝', 'empty', SPOT, 0), ('東部小山', 'hill', GRAY, 1), ('② 藍菇菇樹林入口', 'forest', SPOT2, 0)],
    ways=[['① 空屋（菇菇寶貝 Lv8）', '弓箭手村', '計程車上面的樹屋', '按 ↑ 進空屋'],
          ['② 藍菇菇樹林（藍菇菇 Lv20）', '弓箭手村', '往右：東部小山', '東部草叢', '東部森林', '最上面的木頭路標按 ↑']]),
  dict(id='perion', src='victoria-island', crop=(27, 11, 54, 42), title='勇士之村一帶（維多利亞島）',
    pts=dict(town=(38.3, 19.2), ent=(44.6, 24), boar=(44.6, 26.3), d1=(38.2, 28.7), d2=(35.6, 34.4), f1=(39.4, 35.5), f2=(43.2, 34.7)),
    lines=[(SPOT2, ['town', 'ent', 'boar']), (SPOT, ['town', 'd1', 'd2', 'f1', 'f2'])],
    marks=[('勇士之村', 'town', TOWN, 0), ('① 黑肥肥領土', 'boar', SPOT2, 0), ('② 火焰之地Ⅰ・Ⅱ：火肥肥', 'f2', SPOT, 0)],
    ways=[['① 黑肥肥領土（黑肥肥 Lv25，隱藏地圖）', '勇士之村', '東入口', '隱藏傳點進黑肥肥領土'],
          ['② 火焰之地（火肥肥 Lv32）', '勇士之村', '往下：幽深的峽谷Ⅰ', '幽深的峽谷Ⅱ', '火焰之地Ⅰ、Ⅱ']]),
  dict(id='nihal', src='nihal-desert', crop=(18, 50, 50, 84), title='納希沙漠',
    pts=dict(town=(25.3, 59.2), gate=(37.7, 57.6), tent=(44.5, 62.8), dry=(41.1, 72.1), scarf=(42.1, 76.5), burn=(31.9, 76.4)),
    lines=[(SPOT, ['town', 'gate', 'tent', 'dry', 'burn']), (SPOT2, ['dry', 'scarf'])],
    marks=[('納希綠洲城', 'town', TOWN, 0), ('東門外', 'gate', GRAY, 1), ('乾旱沙漠', 'dry', GRAY, 1), ('① 灼熱沙漠：耳罩蜥蜴', 'burn', SPOT, 0), ('② 圍巾蜥蜴棲息地', 'scarf', SPOT2, 2)],
    ways=[['① 灼熱沙漠（耳罩蜥蜴 Lv24）', '天空之城坐船到納希', '納希綠洲城', '東門外', '流浪團的帳棚', '乾旱沙漠', '灼熱沙漠'],
          ['② 圍巾蜥蜴棲息地（圍巾蜥蜴 Lv27，隱藏地圖）', '同上走到乾旱沙漠', '隱藏傳點進去']]),
  dict(id='taipei', src='taipei-101', crop=(20, 10, 80, 94), title='台北101',
    pts=dict(ave=(50.9, 89.5), fe=(34, 63.4), me=(37.5, 43.9), ce=(30.7, 22.9), cs=(50.2, 28.2), cw=(70.5, 22.9)),
    lines=[(SPOT, ['ave', 'fe', 'me', 'ce', 'cs'])],
    marks=[('101大道', 'ave', TOWN, 0), ('時尚大道東部', 'fe', GRAY, 1), ('都會廣場東部', 'me', GRAY, 1), ('① 名人大道南部：CD', 'cs', SPOT, 2), ('② 魔法音響', 'ce', SPOT2, 0), ('② 魔法音響', 'cw', SPOT2, 0)],
    ways=[['① 名人大道南部（CD）', '西門町坐捷運', '101大道', '時尚大道東部', '都會廣場東部', '名人大道東部', '名人大道南部'],
          ['② 魔法音響（名人大道東部／西部）', '同上走到名人大道東部（西部從右邊上去）']]),
  dict(id='elnath', src='el-nath-mts', crop=(12, 10, 72, 92), title='天空之城・冰原雪域（艾納斯大陸）',
    pts=dict(orbis=(19.6, 20.1), p1=(37.2, 20.6), road=(50.7, 23.1), b1=(57.9, 32.2), b2=(69.2, 32.1), tt=(20.7, 33.8), tb=(22, 69.2), hill=(26.3, 71.1), eln=(36.1, 76.2), i1=(44.8, 83), i2=(50.9, 88.2)),
    lines=[(SPOT2, ['orbis', 'p1', 'road', 'b1', 'b2']), (SPOT, ['orbis', 'tt', 'tb', 'hill', 'eln', 'i1', 'i2'])],
    marks=[('天空之城', 'orbis', TOWN, 0), ('① 藍光庭園 II：藍獨角獅', 'b2', SPOT2, 0), ('天空之塔（往下走）', 'tt', GRAY, 1), ('冰原雪域', 'eln', TOWN, 0), ('② 冰面Ⅰ・Ⅱ：小雪球', 'i2', SPOT, 0)],
    ways=[['① 藍光庭園 II（藍獨角獅 Lv53）', '魔法森林碼頭坐船到天空之城', '雲彩公園Ⅰ', '前往三色庭園的路', '藍光庭園Ⅰ', '藍光庭園 II'],
          ['② 冰面（小雪球 Lv50）', '天空之城', '天空之塔一路往下', '冰雪山丘', '冰原雪域', '冰面Ⅰ、Ⅱ']]),
  dict(id='aqua', src='aqua-road', crop=(20, 33, 56, 78), title='水世界',
    pts=dict(city=(49.9, 40.9), west=(26.9, 43.7), d1=(30.2, 60.8), d2=(36.4, 71.6)),
    lines=[(SPOT, ['city', 'west', 'd1', 'd2'])],
    marks=[('水之都', 'city', TOWN, 0), ('西海岔道', 'west', GRAY, 1), ('深海峽谷 1', 'd1', GRAY, 1), ('① 深海峽谷 2：魚屋', 'd2', SPOT, 0)],
    ways=[['① 魚屋（深海峽谷 2 的刺鰭魚之屋）', '水之都', '往左過橋：西海岔道', '深海峽谷 1', '深海峽谷 2']]),
  dict(id='sleepy', src='sleepywood', crop=(30, 24, 76, 84), title='奇幻村（維多利亞島中間）',
    pts=dict(town=(35.3, 29.5), a1=(33.9, 52), a2=(36.6, 54.4), a3=(38.3, 57.9), a4=(36.8, 61.7), dk=(36.1, 65.3), bat=(38.4, 69), da1=(41.1, 72.2), da2=(43.3, 75.6), mine=(47.4, 76.2),
             e1=(52.1, 76.6), e2=(55.1, 78.1), e3=(58.4, 79.4), e4=(62, 80.3), hunt=(64.6, 77.4), c1=(66.4, 73.5), c2=(68.7, 70.3), other=(70.6, 67.2), lair=(70.3, 60), kargo=(70.5, 52.9)),
    lines=[(SPOT, ['town', 'a1', 'a2', 'a3', 'a4', 'dk', 'bat', 'da1', 'da2', 'mine', 'e1', 'e2', 'e3', 'e4', 'hunt', 'c1', 'c2', 'other', 'lair', 'kargo'])],
    marks=[('奇幻村', 'town', TOWN, 0), ('螞蟻洞', 'a1', GRAY, 1), ('火獨眼獸洞穴', 'e2', GRAY, 1), ('龍穴', 'lair', GRAY, 1), ('① 魔龍領土：魔龍', 'kargo', SPOT, 0)],
    ways=[['① 魔龍領土（魔龍 Lv62）', '奇幻村', '螞蟻洞一路往深處', '蝙蝠洞', '螞蟻礦坑', '火獨眼獸洞穴', '龍族狩獵場', '冰獨眼獸洞穴', '另外的入口', '龍穴', '魔龍領土']]),
]

H = 560
out = {}
for m in MAPS:
    c = m['crop']
    im = Image.open(os.path.join(SRC, m['src'] + '.png')).convert('RGB')
    box = (int(c[0] * W0 / 100), int(c[1] * H0 / 100), int(c[2] * W0 / 100), int(c[3] * H0 / 100))
    cr = im.crop(box)
    s = min(1, H / cr.height)
    hh = round(cr.height * s)
    cr = cr.resize((round(cr.width * s), hh), Image.LANCZOS)
    cr.save(OUT + 'img/exp/' + m['id'] + '.webp', quality=82)
    def pc(k):
        x, y = m['pts'][k]
        return [round((x * W0 / 100 - box[0]) / (box[2] - box[0]) * 100, 1), round((y * H0 / 100 - box[1]) / (box[3] - box[1]) * 100, 1)]
    for k in m['pts']:
        px, py = pc(k)
        assert 0 <= px <= 100 and 0 <= py <= 100, (m['id'], k, px, py)
    out[m['id']] = dict(
        img=m['id'] + '.webp', title=m['title'], w=cr.width, h=cr.height,
        lines=[dict(c=col, p=[pc(k) for k in ks]) for col, ks in m['lines']],
        marks=[dict(t=t, x=pc(k)[0], y=pc(k)[1], c=col, **({'small': 1} if sm == 1 else {'below': 1} if sm == 2 else {})) for t, k, col, sm in m['marks']],
        ways=m['ways'])
    print(m['id'], cr.size)

js = '// 練等路線圖（tmp 腳本從遊戲區域地圖產生；座標＝圖上百分比）\nwindow.EXPROUTES = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
open(OUT + 'data/exproutes.js', 'w', encoding='utf-8').write(js)
