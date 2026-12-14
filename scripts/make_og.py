"""페이지별 og 이미지(1200x630 JPEG) → public/og/<key>.jpg  (home, area, service, qna, blog, area-<시군>, service-<종류>, <키워드 슬러그>, qna-<슬러그>, blog-<글 슬러그>)
   python -I scripts/make_og.py           # 없는 것만 생성
   python -I scripts/make_og.py --force   # 전부 다시
배경 = 원 사이트의 도시 야경 사진(public/img/city.webp) 어둡게, 글자 = 굵은 한글 키워드.
키워드 페이지는 열린 묶음(OPEN_WAVE, 없으면 data/drip.json 으로 오늘 묶음 계산)이고 글(content/pages/<슬러그>.json)이 있는 것만 만든다.
Q&A(content/qna)·블로그는 공개일이 지난 것만.
네이버는 og 이미지를 가운데 정사각형으로 잘라 보여 주므로 글자는 가운데 630px 안쪽에 둔다.
"""
import datetime, json, os, re, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'og'
W, H = 1200, 630
SAFE_L, SAFE_W = 300, 600  # 가운데 정사각형(285~915) 안쪽
BRAND, PHONE = '행정사사무소 슬기', '010-2213-7243'  # lib/site.ts 와 맞출 것
NAVY, ACCENT = (13, 27, 54), (0, 183, 215)  # globals.css --ink · --cyan
# 윈도우는 맑은 고딕, 리눅스(예약 작업)는 Noto CJK — fonts-noto-cjk 패키지
_FONTS = [(r'C:\Windows\Fonts\malgunbd.ttf', r'C:\Windows\Fonts\malgun.ttf'),
          ('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'),
          ('/usr/share/fonts/google-noto-cjk/NotoSansCJK-Bold.ttc', '/usr/share/fonts/google-noto-cjk/NotoSansCJK-Regular.ttc')]
BOLD, REG = next((f for f in _FONTS if Path(f[0]).exists()), _FONTS[0])


def fnv(s):  # lib/data.ts hash 와 같은 FNV-1a
    h = 2166136261
    for ch in s:
        h = ((h ^ ord(ch)) * 16777619) & 0xFFFFFFFF
    return h


def base(path):
    im = Image.open(path).convert('RGB')
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2
    im = ImageEnhance.Brightness(im.crop((l, t, l + W, t + H))).enhance(0.38)
    return Image.blend(im, Image.new('RGB', (W, H), NAVY), 0.35)


def wrap(d, text, font, maxw):
    lines, cur = [], ''
    for w in text.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw:
            cur = t
        else:
            lines.append(cur); cur = w
    return lines + [cur] if cur else lines


def render(bases, key, title, sub):
    im = bases[fnv(key) % len(bases)].copy()
    d = ImageDraw.Draw(im)
    size = 76
    while True:
        f = ImageFont.truetype(BOLD, size)
        lines = wrap(d, title, f, SAFE_W)
        if (len(lines) <= 3 and all(d.textlength(x, font=f) <= SAFE_W for x in lines)) or size <= 40:
            break
        size -= 4
    y = 300 - len(lines) * size * 0.62
    d.rectangle((SAFE_L, y - 34, SAFE_L + 70, y - 26), fill=ACCENT)
    for ln in lines:
        d.text((SAFE_L, y), ln, font=f, fill='white'); y += size * 1.2
    d.text((SAFE_L, y + 14), sub, font=ImageFont.truetype(REG, 28), fill=(214, 226, 236))
    d.text((SAFE_L, 540), f'{BRAND}  ·  {PHONE}', font=ImageFont.truetype(BOLD, 28), fill=ACCENT)
    im.save(OUT / f'{key}.jpg', 'JPEG', quality=72, optimize=True, progressive=True)


def blog_posts(folder='blog', key='title'):  # content/<folder>/*.md ('_' 시작 = 비공개, 공개일이 빌드일보다 미래면 제외 — lib/blog.ts 와 같은 규칙) → [(slug, title)]
    today = os.environ.get('BUILD_DATE') or (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).strftime('%Y-%m-%d')
    out = []
    for f in sorted((ROOT / 'content' / folder).glob('[!_]*.md')):
        head = f.read_text(encoding='utf-8').split('\n---', 1)[0]  # 첫 '---' ~ 닫는 '---' 앞
        meta = dict(re.findall(r'^(\w+):\s*(.*?)\s*$', head, re.M))
        date = meta.get('date') or meta.get('publishedAt') or ''
        if meta.get('slug') and meta.get(key) and re.fullmatch(r'\d{4}-\d{2}-\d{2}', date) and date <= today:
            out.append((meta['slug'], meta[key].strip('\'"')))
    return out


def main():
    force = '--force' in sys.argv
    OUT.mkdir(parents=True, exist_ok=True)
    data = json.loads((ROOT / 'data' / 'site-pages.json').read_text(encoding='utf-8'))
    wave = int(os.environ.get('OPEN_WAVE') or 0)
    if not wave:
        sys.path.insert(0, str(ROOT / 'scripts' / 'drip'))
        from drip_status import status
        today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).date()
        wave = max(1, status(json.loads((ROOT / 'data' / 'drip.json').read_text(encoding='utf-8')), today)[0])
    written = {f.stem for f in (ROOT / 'content' / 'pages').glob('*.json')}
    cards = json.loads((ROOT / 'data' / 'cards.json').read_text(encoding='utf-8'))
    ok = lambda p: (p['place'] or p['unit'] == '수치' or p.get('dist') or p['slug'] in cards) if p.get('mode') == 'compose' else p['slug'] in written
    pages = [p for p in data['pages'] if p['wave'] <= wave and ok(p)]  # lib/data.ts OPEN_PAGES 와 같은 조건
    cities = sorted({p['city'] for p in pages if p['city']})
    svc = {'면허구제': '음주운전 면허취소 구제', '처벌·벌금': '음주운전 처벌·벌금 기준', '수치·단속': '음주운전 수치·단속 기준',
           '사고': '음주운전 사고 처분', '서류': '반성문·탄원서 서류', '상황별': '직업·상황별 음주운전'}
    sub = '이의신청 · 행정심판 · 24시간 상담'
    jobs = [('home', '음주운전 면허취소 구제', sub),
            ('area', '지역별 음주운전 면허취소 구제', '시·도 · 시별 관할 처분청'),
            ('service', '음주운전 면허취소 구제 방법', '이의신청 · 행정심판 · 집행정지'),
            ('qna', '음주운전 자주 묻는 질문', '기한 · 처분 기준 · 결격기간'),
            ('blog', '음주운전 면허 구제 전에 알아 둘 것', '절차 · 기한 · 처분 기준')] + \
           [(f"area-{c.replace(' ', '-')}", f'{c} 음주운전 면허취소 구제', '관할 처분청 · 주제별') for c in cities] + \
           [(f'service-{k}', v, sub) for k, v in svc.items()] + \
           [(p['slug'], p['kw'], sub) for p in pages] + \
           [(f'blog-{s}', t, '음주운전 면허 구제') for s, t in blog_posts()] + \
           [(f'qna-{s}', t, '자주 묻는 질문') for s, t in blog_posts('qna', 'q')]
    jobs = [j for j in jobs if force or not (OUT / f'{j[0]}.jpg').exists()]
    bases = [base(p) for p in [ROOT / 'public' / 'img' / 'city.webp']] if jobs else []
    assert not jobs or bases, 'og 배경 사진 없음'
    for i, (key, title, sub) in enumerate(jobs, 1):
        render(bases, key, title, sub)
        if i % 200 == 0:
            print(i, '/', len(jobs))
    print('생성', len(jobs))


if __name__ == '__main__':
    assert fnv('a') == 0xE40C292C  # FNV-1a 기준값
    main()
