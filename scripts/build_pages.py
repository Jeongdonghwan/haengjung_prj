"""keywords/keywords.txt(1,450줄, 붙여 쓴 키워드) → data/site-pages.json
  python -I scripts/build_pages.py

키워드 세 묶음: 지역(77곳) × 주제 15 = 1,155 / 혈중알코올농도 0.030~0.199% = 170 / 일반·상황 125.
- kw = 띄어 쓴 표기(화면·title), slug = kw 의 공백을 '-' 로(수치의 '.' 과 '%' 는 뺀다 — 주소 끝에 점이 있으면 Next 가 파일로 본다).
- service = 주제 묶음 6개(lib/svc.ts SVC 키 = /service/<키>/). city = 지역 허브(/area/<지역>/), 지역 없는 쪽은 ''.
- mode: 반반 실험(seo-experiment 실험 3) — slug 의 md5 홀짝으로 'compose'(조합기 글, lib/combo.ts) / 없음(새로 쓴 글, content/pages). 사람이 고르지 않는다.
- h2: 소제목 실험 — 'h2:'+slug 의 md5 홀짝으로 'kw'(키워드 든 소제목) / 'q'(키워드 거의 없는 소제목). mode 와 독립이라 네 묶음.
- wave: 4묶음(오픈일·2일·4일·6일, 누적 25→50→75→100%).
"""
import hashlib, json, re, sys
from collections import Counter
from pathlib import Path

sys.stdout.reconfigure(encoding='utf-8')
ROOT = Path(__file__).resolve().parent.parent

SIDO = ['서울', '경기', '인천', '부산', '대구', '광주', '대전', '울산', '세종', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']
CITY = {
    '경기': '수원 성남 용인 고양 화성 부천 안산 안양 남양주 평택 시흥 파주 의정부 김포 광명 군포 하남 오산 이천 안성 구리 의왕 포천 양주 여주 동두천 과천',
    '강원': '춘천 원주 강릉 속초', '충북': '청주 충주 제천', '충남': '천안 아산 서산 당진 논산', '전북': '전주 익산 군산',
    '전남': '여수 순천 목포 광양 나주', '경북': '포항 구미 경주 안동 김천 영주', '경남': '창원 김해 진주 양산 거제 통영 사천',
}
SIDO_OF = {s: s for s in SIDO}
for s, cs in CITY.items(): SIDO_OF.update({c: s for c in cs.split()})
REGIONS = SIDO + [c for s in SIDO for c in CITY.get(s, '').split()]
assert len(REGIONS) == 77

# 지역 뒤에 붙는 주제 15가지: 붙여 쓴 꼬리 → (word, 띄어 쓴 표기, service). 긴 것부터 맞춘다
TOPIC = [
    ('음주운전면허취소구제', '면허취소구제', '음주운전 면허취소 구제', '면허구제'),
    ('음주운전', '음주운전', '음주운전', '면허구제'),
    ('음주운전면허취소', '면허취소', '음주운전 면허취소', '면허구제'),
    ('음주운전행정심판', '행정심판', '음주운전 행정심판', '면허구제'),
    ('음주운전행정사', '행정사', '음주운전 행정사', '면허구제'),
    ('숙취운전면허취소구제', '숙취면허취소구제', '숙취운전 면허취소 구제', '면허구제'),
    ('숙취운전면허취소', '숙취면허취소', '숙취운전 면허취소', '면허구제'),
    ('숙취운전', '숙취운전', '숙취운전', '수치·단속'),
    ('음주운전수치', '수치', '음주운전 수치', '수치·단속'),
    ('음주운전처벌', '처벌', '음주운전 처벌', '처벌·벌금'),
    ('음주운전벌금', '벌금', '음주운전 벌금', '처벌·벌금'),
    ('음주운전변호사', '변호사', '음주운전 변호사', '처벌·벌금'),
    ('음주운전사고', '사고', '음주운전 사고', '사고'),
    ('음주운전반성문', '반성문', '음주운전 반성문', '서류'),
    ('자전거음주운전', '자전거', '자전거 음주운전', '상황별'),
]
TAIL = {t[0]: t for t in TOPIC}

# 일반 키워드 띄어쓰기 — 긴 낱말부터 끊는다
VOCAB = sorted('''음주운전 숙취운전 무면허운전 무면허 면허취소 구제 기간 기준 벌금 처벌 초범 재범 감면 감형 검찰송치 경찰조사 공소시효 교육 구공판 구속 근절서약서
기소유예 누범기간 단속기준 대물사고 대인사고 동승자 무죄 무혐의 반성문 방조 벌점 범칙금 변호사 보험면책금 뺑소니 사고 합의금 사례 사망사고 사면 상담 수치 실형 약식기소
양형자료 의견서 이의신청 재판 집행유예 채혈측정 처벌불원서 측정거부 치상 카페 탄원서 특별사면 판례 피해자 항소 행정사 행정소송 행정심판 행정처분 현행범 공무원 교사 군인 단순
생계형 시동만걸어도 아파트주차장 주차장 오토바이 외국인 중국인 운전자보험 자전거 킥보드 택시기사 화물기사 집행유예중 출근길 행정사무소 슬기 2회 3회 4회 1년 2년'''.split(), key=len, reverse=True)
FIX = {'시동만걸어도': '시동만 걸어도', '집행유예중': '집행유예 중', '아파트주차장': '아파트 주차장', '행정사무소': '행정사사무소'}   # 표기만 바로잡는다(키워드 원문은 raw 에 남긴다)


def spaced(k):
    out, i = [], 0
    while i < len(k):
        m = re.match(r'\d+미터', k[i:])
        w = m.group(0) if m else next((v for v in VOCAB if k.startswith(v, i)), None)
        assert w, (k, k[i:])
        out.append(FIX.get(w, w)); i += len(w)
    return ' '.join(out)


def service(k):
    has = lambda *xs: any(x in k for x in xs)
    if has('반성문', '탄원서', '의견서', '양형자료', '서약서', '처벌불원서'): return '서류'
    if has('사고', '치상', '뺑소니', '합의금', '면책금', '피해자'): return '사고'
    if has('공무원', '교사', '군인', '택시', '화물', '외국인', '중국인', '자전거', '킥보드', '오토바이', '생계형', '동승자', '방조', '무면허', '집행유예중', '운전자보험'): return '상황별'
    if has('면허취소', '구제', '이의신청', '행정심판', '행정소송', '행정처분', '행정사', '벌점', '감면', '사면', '교육', '슬기', '상담', '카페'): return '면허구제'
    if has('수치', '단속기준', '측정거부', '채혈', '미터', '시동만', '주차장', '숙취', '현행범'): return '수치·단속'
    return '처벌·벌금'


raw = [l.strip() for l in open(ROOT / 'keywords/keywords.txt', encoding='utf-8-sig') if l.strip()]
assert len(raw) == len(set(raw)) == 1450
gen, reg, bac = [], [], []
for k in raw:
    m = re.fullmatch(r'혈중알코올농도(0\.\d{3})%', k)
    if m:
        bac.append(dict(raw=k, kw=f'혈중알코올농도 {m.group(1)}%', slug='혈중알코올농도-' + m.group(1).replace('.', '-'), word='혈중알코올농도', service='수치·단속', unit='수치', bac=float(m.group(1))))
        continue
    hit = next(((r, k[len(r):]) for r in REGIONS if k.startswith(r) and k[len(r):] in TAIL), None)
    if hit:
        r, (_, word, disp, svc) = hit[0], TAIL[hit[1]]
        reg.append(dict(raw=k, kw=f'{r} {disp}', word=word, service=svc, unit='시·도' if r in SIDO else '시', place=r))
        continue
    d = spaced(k)
    p = dict(raw=k, kw=d, word=d, service=service(k), unit='일반')
    m = re.match(r'(\d+)미터', k)
    if m: p.update(word='거리', dist=int(m.group(1)))
    gen.append(p)
assert (len(reg), len(bac), len(gen)) == (1155, 170, 125), (len(reg), len(bac), len(gen))

ti = {t[1]: i for i, t in enumerate(TOPIC)}
reg.sort(key=lambda p: (ti[p['word']], REGIONS.index(p['place'])))
cut = 77 * 5
order = gen + reg[:cut] + bac + reg[cut:]   # 머리 키워드·구제 주제 먼저, 수치는 가운데
pages, seen = [], set()
N = len(order)
for i, p in enumerate(order, 1):
    place = p.get('place', '')
    slug = p.get('slug') or p['kw'].replace(' ', '-')
    assert slug not in seen, slug
    seen.add(slug)
    q = dict(n=i, no=i, raw=p['raw'], kw=p['kw'], slug=slug, label=place, place=place, city=place, word=p['word'], service=p['service'], mod='', unit=p['unit'],
             prio=1 if p['unit'] == '일반' else 2, wave=(i - 1) * 4 // N + 1, parent='' if p['unit'] != '시' else SIDO_OF[place], sido=SIDO_OF.get(place, ''))
    for k in ('bac', 'dist'):
        if k in p: q[k] = p[k]
    if int(hashlib.md5(slug.encode()).hexdigest(), 16) % 2: q['mode'] = 'compose'
    # 소제목 실험(2026-12-15 사용자 결정): mode 와 따로 던진 동전 — 'kw' = 절 제목 4개 이상에 키워드, 'q' = 키워드 2개 이하(질문형·주제어)
    q['h2'] = 'q' if int(hashlib.md5(('h2:' + slug).encode()).hexdigest(), 16) % 2 else 'kw'
    pages.append(q)

cities = {s: [s] + CITY.get(s, '').split() for s in SIDO}
(ROOT / 'data').mkdir(exist_ok=True)
json.dump({'pages': pages, 'sido': SIDO, 'cities': cities}, open(ROOT / 'data/site-pages.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=0)
C = lambda f: dict(Counter(f(p) for p in pages))
print('페이지', len(pages), '| 묶음', C(lambda p: p['wave']), '| 단위', C(lambda p: p['unit']))
print('주제 묶음', C(lambda p: p['service']))
print('방식', C(lambda p: p.get('mode', 'written')), '| 단위×방식', C(lambda p: (p['unit'], p.get('mode', 'written'))))
print('묶음×방식', C(lambda p: (p['wave'], p.get('mode', 'written'))))
print('가장 긴 키워드', max(pages, key=lambda p: len(p['kw']))['kw'])
print('일반:', ' / '.join(f"{p['kw']}[{p['service'][:2]}]" for p in pages if p['unit'] == '일반'))
