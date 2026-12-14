"""키워드 페이지 글을 Claude API(Sonnet)로 쓴다 → content/pages/<slug>.json

  python -I scripts/write_pages.py pilot 20        # 새 글 쪽에서 고르게 20쪽, 바로 호출(시험·정가)
  python -I scripts/write_pages.py retry           # content/_bad 의 미달 쪽만 다시
  python -I scripts/write_pages.py submit [N]      # 아직 없는 쪽을 배치(반값)로 제출 → .batch_id
  python -I scripts/write_pages.py collect         # 끝난 배치 결과 저장 + 점검
  python -I scripts/write_pages.py check           # 저장된 글 점검만

키는 C:/side_Prj/crain_prj/.env 의 api_key 줄만 읽고 출력하지 않는다(환경변수 ANTHROPIC_API_KEY 가 있으면 그것).
"""
import concurrent.futures as cf, json, os, re, sys, time
from pathlib import Path
import anthropic

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'content' / 'pages'
MODEL, BRAND, PHONE = 'claude-sonnet-5-5', '행정사사무소 슬기', '010-2213-7243'
PRICE = (2.0, 10.0, 0.10, 2.5)   # $/100만 토큰: 입력, 출력, 캐시 읽기, 캐시 쓰기(1.25배)
ANGLES = ['통지서를 받은 날부터 세는 기한', '감경 대상인지 먼저 가르는 조건', '이의신청과 행정심판 가운데 무엇부터', '생계 사정을 증빙으로 보여 주는 법', '면허 처분과 형사 절차가 따로 가는 이유',
          '집행정지가 필요한 경우와 한계', '수치 구간이 가르는 것', '전력이 있을 때 달라지는 것', '직업상 운전이 필요한 사람의 준비', '상담 전에 적어 둘 것', '혼자 준비할 때 놓치기 쉬운 것',
          '결격기간과 다시 면허를 따기까지', '처분 전 임시운전증명서 기간에 할 일', '서류에 들어가는 것과 빠져야 할 것', '행정사가 맡는 일과 변호사가 맡는 일', '취소 기간에 운전하면 생기는 일',
          '측정 과정에서 확인할 것', '기한을 넘겼을 때 남는 길', '가족이 대신 알아볼 때 챙길 것', '결과가 나오기까지의 흐름']
EFFORT = os.environ.get('EFFORT', 'low')
BAN = re.compile(r'구제율|승소율|성공률|인용률|(?<![\d.])100%|무조건|보장합니다|보장해|업계 최고|1위|전문 변호사|저희 변호사|대리합니다|대리해 드|대리인|검찰|검사가|만족도|년 경력|\d+건 이상|후기|의뢰인 [가-힣]씨|(지난 |과거 )?5년 ?(안|이내)[에의]? ?(음주|전력)')


def key():
    if os.environ.get('ANTHROPIC_API_KEY'): return os.environ['ANTHROPIC_API_KEY']
    for line in open('C:/side_Prj/crain_prj/.env', encoding='utf-8'):
        m = re.match(r'\s*(?:ANTHROPIC_API_KEY|api_key)\s*=\s*["\']?([^"\'\s]+)', line)
        if m: return m.group(1)
    sys.exit('키 없음')


def pages():   # 새 글 쪽 = mode 가 'compose' 가 아닌 쪽(slug 해시 홀짝, scripts/build_pages.py)
    return [p for p in json.loads((ROOT / 'data/site-pages.json').read_text(encoding='utf-8'))['pages'] if p.get('mode') != 'compose']


REG = {r['name']: r for r in json.loads((ROOT / 'data/regions.json').read_text(encoding='utf-8'))['regions']}


def facts(p):   # 그 쪽에서만 쓰는 사실 — 지역 관할 기관(data/regions.json), 수치 구간
    out = []
    r = REG.get(p['place'])
    if r:
        out.append(f"지역: {p['place']} ({r['full']}) — 처분청·이의신청: {r.get('agency_full') or r['agency']}"
                   + (f" / 경찰서: {', '.join(r['stations'])}" if r.get('stations') else '') + (f" / 1심 법원: {r['court']}" if r.get('court') else '')
                   + (f" / 공소청: {r['prosecutor']}" if r.get('prosecutor') else '') + (f" / 운전면허시험장: {', '.join(r['license'])}" if r.get('license') else ''))
    if p.get('bac') is not None:
        v = p['bac']
        out.append(f"수치 {v:.3f}%: " + ('면허정지 100일 구간(0.03% 이상 0.08% 미만)' if v < 0.08 else '면허취소 구간(0.08% 이상), ' + ('0.1% 초과라 감경 제외' if v > 0.1 else '0.1% 이하라 감경을 살펴볼 수 있는 수치')))
    if p.get('dist'):
        out.append(f"운전 거리 {p['dist']}미터: 거리에 따른 예외 기준은 없다. 수치로 처분이 정해지고, 거리와 경위는 이의신청·행정심판에서 설명하는 자료가 된다.")
    return '\n'.join(out) or '없음(전국 공통 주제)'


def request(p):
    kw = p['kw']
    mx = 40 - len(kw) - 1 - len(f' | {BRAND}')
    user = (f"키워드: {kw}\n슬러그: {p['slug']}\n주제 묶음: {p['service']}\n이 쪽의 사실:\n{facts(p)}\n"
            f"h1sub 글자 수: 공백 포함 {max(6, mx - 7)}~{mx - 3}자 (넘으면 미달 — 쓰고 나서 한 글자씩 세어 볼 것)\n글의 각도: {ANGLES[(p['n'] * 7 + len(kw)) % len(ANGLES)]}\n\n"
            f"위 키워드의 글 한 편을 JSON 으로 써 주세요. 꼭 지킬 것: 절은 7개 또는 8개(9개 금지), 절마다 4~5문장으로 채워 전체가 공백 빼고 1,900자 안팎(1,700자 미만은 미달), "
            + (f"절 제목 가운데 5개(첫째·둘째·셋째·넷째 절과 마지막 절)에 '{kw}' 를 글자 그대로 넣을 것 — 4개 미만이면 미달이니 다 쓰고 세어 볼 것, " if p.get('h2') == 'kw' else f"첫 절과 마지막 절 제목에만 '{kw}' 를 글자 그대로(나머지 절 제목에는 키워드 전체를 넣지 않는다), ")
            + f"마지막 절 본문에 전화 {PHONE}, FAQ 답은 2문장 이상이고 첫 문장은 14자 이상의 온전한 문장('네, 가능합니다.' 같은 짧은 답 금지). 질문형 절 제목은 물음표로 끝낼 것.")
    return dict(model=MODEL, max_tokens=8000, output_config={'effort': EFFORT},
                system=[{'type': 'text', 'text': (ROOT / 'scripts/write_brief.md').read_text(encoding='utf-8'), 'cache_control': {'type': 'ephemeral'}}],
                messages=[{'role': 'user', 'content': user}])


def parse(msg):
    t = ''.join(b.text for b in msg.content if b.type == 'text').strip()
    t = re.sub(r'^```(?:json)?\s*|\s*```$', '', t)
    return json.loads(t[t.index('{'):t.rindex('}') + 1])


sents = lambda t: [x.strip() for x in re.split(r'(?<=[.?!])\s+', t) if len(x.strip()) > 8]


def check(p, d):
    """다뚜러 x_written.ts 와 같은 기준. 미달 목록을 돌려준다."""
    kw, bad = p['kw'], []
    if len(f"{kw} {d['h1sub']}") > 40: bad.append('title 40자 초과')   # 상호까지 40자를 넘으면 사이트가 상호를 뺀다(lib/site.ts kwTitle) — 수식어가 빠지는 길이만 미달
    S = d['sections']
    if not 7 <= len(S) <= 8: bad.append(f'절 {len(S)}개')
    if kw not in S[0]['h'] or kw not in S[-1]['h']: bad.append('첫·끝 절 제목에 키워드 없음')
    nk = sum(kw in s['h'] for s in S)   # 소제목 실험(build_pages.py h2): 'kw' 4개 이상 / 'q' 2개 이하
    if p.get('h2') == 'kw' and nk < 4: bad.append('키워드 h2 4개 미만')
    if p.get('h2') != 'kw' and nk > 2: bad.append('키워드 h2 2개 초과')
    if not any(s['h'].endswith('?') for s in S): bad.append('질문형 절 없음')
    if len(d['faq']) != 5: bad.append(f"FAQ {len(d['faq'])}개")
    for q in d['faq']:
        if len(sents(q['a'])) < 2 or len(re.split(r'(?<=[.?!])\s+', q['a'])[0]) < 14: bad.append('FAQ 답 짧음')
    for s in S:
        ss = sents(s['p'])
        if not 2 <= len(ss) <= 6: bad.append(f"문단 {len(ss)}문장")
        if re.match('그래서|그래도|그다음|그러면|반대로|다만|이때|또한', ss[0] if ss else ''): bad.append('접속어로 시작')
        ends = [t.rstrip('.?!').split(' ')[-1] for t in ss]
        if any(ends.count(e) >= 3 for e in ends): bad.append('같은 끝맺음 3회')
    allt = ' '.join([d['lead'], d['summary']] + [s['p'] for s in S] + [q['a'] for q in d['faq']])
    n = len(re.sub(r'\s', '', allt))
    if not 1300 <= n <= 2300: bad.append(f'글자 {n}')
    ss = [x.strip() for x in re.split(r'(?<=[.다요?])\s+', allt) if len(x.strip()) >= 20]
    if len(ss) != len(set(ss)): bad.append('같은 문장 두 번')   # x_info.py 3번과 같은 기준(2026-12-15)
    k = ' '.join([d['summary']] + [s['h'] + ' ' + s['p'] for s in S] + [q['q'] + ' ' + q['a'] for q in d['faq']]).count(kw)
    if not 2 <= k <= 20: bad.append(f'키워드 {k}회')
    m = BAN.search(json.dumps(d, ensure_ascii=False).replace(kw, ''))   # 키워드 자체에 든 말(예: '음주운전 검찰송치')은 금지어로 보지 않는다
    if m: bad.append(f'금지어 {m.group(0)}')
    if PHONE not in S[-1]['p']: bad.append('끝 절에 전화 없음')
    return bad, n


def cost(u, batch=False):
    c = (u.input_tokens * PRICE[0] + u.output_tokens * PRICE[1] + (u.cache_read_input_tokens or 0) * PRICE[2] + (u.cache_creation_input_tokens or 0) * PRICE[3]) / 1e6
    return c / 2 if batch else c


def save(p, msg, batch=False):
    try: d = parse(msg)
    except Exception as e: return p['kw'], [f'JSON 오류 {e}'], 0, msg.usage
    try:
        for s in d['sections'][1:-1]:   # 물음표만 빠진 질문형 제목은 붙여 준다
            if re.search('(나요|까요|ㄹ까|을까|일까|할까|인가요|는가|하나|되나)$', s['h']): s['h'] += '?'
        bad, n = check(p, d)
    except Exception as e: return p['kw'], [f'형식 오류 {type(e).__name__}'], 0, msg.usage
    OUT.mkdir(parents=True, exist_ok=True)
    if bad:   # 미달은 content/_bad 에 사유와 함께 둔다 → 다시 쓰거나 고친다
        (ROOT / 'content/_bad').mkdir(exist_ok=True); d['_bad'] = bad
        (ROOT / 'content/_bad' / f"{p['slug']}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding='utf-8', newline='\n')
        return p['kw'], bad, n, msg.usage
    (ROOT / 'content/_bad' / f"{p['slug']}.json").unlink(missing_ok=True)
    (OUT / f"{p['slug']}.json").write_text(json.dumps(d, ensure_ascii=False, indent=2), encoding='utf-8', newline='\n')
    return p['kw'], bad, n, msg.usage


def report(res, batch=False):
    tot = sum(cost(u, batch) for *_, u in res); out = sum(u.output_tokens for *_, u in res); cr = sum(u.cache_read_input_tokens or 0 for *_, u in res)
    for kw, bad, n, u in res: print(f"{'X' if bad else 'O'} {kw} · {n}자 · 출력 {u.output_tokens}토큰" + (' · ' + ', '.join(bad) if bad else ''))
    print(f"\n{len(res)}쪽 · 미달 {sum(1 for r in res if r[1])}쪽 · 평균 출력 {out // max(1, len(res))}토큰 · 캐시 읽기 {cr} · 비용 ${tot:.2f} (쪽당 ${tot / max(1, len(res)):.4f})")


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    cmd = sys.argv[1]; P = pages(); by = {p['slug']: p for p in P}
    if cmd == 'check':
        for f in sorted(OUT.glob('*.json')):
            bad, n = check(by[f.stem], json.loads(f.read_text(encoding='utf-8')))
            if bad: print(by[f.stem]['kw'], n, bad)
        sys.exit()
    client = anthropic.Anthropic(api_key=key())
    todo = [p for p in P if not (OUT / f"{p['slug']}.json").exists()]
    if cmd in ('pilot', 'retry'):   # retry = content/_bad 에 남은 미달 쪽만 다시(정가)
        n = int(sys.argv[2]) if cmd == 'pilot' else 0
        pick = todo[::max(1, len(todo) // n)][:n] if n else [p for p in todo if (ROOT / 'content/_bad' / f"{p['slug']}.json").exists()]
        if not pick: sys.exit('다시 쓸 쪽 없음')
        first = save(pick[0], client.messages.create(**request(pick[0])))   # 첫 호출로 캐시를 만든 뒤 나머지를 동시에
        with cf.ThreadPoolExecutor(4) as ex:
            res = [first] + list(ex.map(lambda p: save(p, client.messages.create(**request(p))), pick[1:]))
        report(res)
    elif cmd == 'submit':
        todo = todo[:int(sys.argv[2])] if len(sys.argv) > 2 else todo
        b = client.messages.batches.create(requests=[{'custom_id': f"p{p['n']}", 'params': request(p)} for p in todo])
        (ROOT / '.batch_id').write_text(b.id); print('제출', len(todo), b.id)
    elif cmd == 'collect':
        bid = (ROOT / '.batch_id').read_text().strip(); b = client.messages.batches.retrieve(bid)
        print(b.processing_status, b.request_counts)
        if b.processing_status != 'ended': sys.exit()
        num = {f"p{p['n']}": p for p in P}
        report([save(num[r.custom_id], r.result.message, True) for r in client.messages.batches.results(bid) if r.result.type == 'succeeded'], True)
