"""일반 키워드 조합 쪽의 사실 카드(data/cards.json) — 카드가 없으면 그 쪽은 열리지 않는다(lib/data.ts).
근거는 FACTS.md 만. Claude API(Sonnet 5.5) 바로 호출, 키는 write_pages.py 와 같은 곳에서 읽고 출력하지 않는다.

  python -I scripts/x_cards.py        # 카드 없는 조합 쪽 전부
"""
import concurrent.futures as cf, json, re, sys
from pathlib import Path
import anthropic
sys.path.insert(0, str(Path(__file__).parent))
from write_pages import key, BAN, MODEL   # 같은 키·금지어·모델

ROOT = Path(__file__).resolve().parent.parent
F = ROOT / 'data' / 'cards.json'
BRIEF = """당신은 음주운전 면허취소·정지 구제(이의신청·행정심판) 서류를 맡는 행정사사무소 홈페이지의 '사실 카드'를 쓴다. 카드는 조합기가 글 앞부분에 끼워 쓰는 조각이다.

규칙
- 숫자·기간·금액·조문은 아래 FACTS 에 있는 것만. FACTS 에 없는 숫자, 통계, 판례, 사건번호, 구제율은 쓰지 않는다. "확인 못 함"으로 적힌 것은 쓰지 않는다.
- 행정사는 형사 변론·수사 입회·합의 대행을 하지 않는다. "대리"라는 말 금지(서류 작성·제출 대행만). 형사 쪽은 기준만 설명.
- '검찰'·'검사' 대신 FACTS 의 현행 표기(공소청 등)를 따른다.
- 해요체와 합니다체를 섞되 과장·광고 문구 금지("최고", "무조건", "보장").
- 감경 제외 사유 가운데 '5년 안 음주운전 전력'은 법이 2027-02-25 에 바뀐다. 숫자를 쓰지 말고 글자 그대로 {전력} 이라고 쓴 뒤 '있으면'·'없으면'을 붙인다(예: "{전력} 없으면 감경을 살펴볼 수 있어요"). 늘어놓을 때는 숫자 없이 "과거 음주운전 전력"이라고만 쓴다.
- '무조건'이라는 말은 쓰지 않는다("수치와 관계없이"처럼 쓴다).
- 키워드 자리는 {kw} 로 쓴다(조사는 {kw}은, {kw}를 처럼 붙여 쓰면 조합기가 고친다).

JSON 하나만 출력:
{"sub": "h1 뒤에 붙는 수식어 8~14자, 키워드 낱말로 시작하지 않음",
 "lead": "1문장. {kw} 를 찾는 사람에게 바로 쓸모 있는 사실",
 "summary": "3문장. {kw} 를 한 번 넣는다",
 "first": {"h": "'{kw} ' 또는 '{kw}, ' 로 시작하는 절 제목", "p": "4문장 문단"},
 "fact": {"h": "키워드 없이 그 주제의 사실을 담은 절 제목", "p": "4문장 문단, FACTS 의 조문·숫자 한두 개"}}
"""


def check(c):
    bad = []
    for k in ('sub', 'lead', 'summary'):
        if not isinstance(c.get(k), str) or not c[k]: bad.append(k)
    for k in ('first', 'fact'):
        if not isinstance(c.get(k), dict) or not c[k].get('h') or not c[k].get('p'): bad.append(k)
    if not bad:
        if not re.match(r'\{kw\},? ', c['first']['h']): bad.append('first.h 가 {kw} 로 시작 안 함')
        if '{kw}' in c['fact']['h']: bad.append('fact.h 에 키워드')
        m = BAN.search(json.dumps(c, ensure_ascii=False))
        if m: bad.append('금지어 ' + m.group(0))
    return bad


def main():
    P = json.load(open(ROOT / 'data/site-pages.json', encoding='utf-8'))['pages']
    cards = json.load(open(F, encoding='utf-8')) if F.exists() else {}
    todo = [p for p in P if p.get('mode') == 'compose' and not (p['place'] or p['unit'] == '수치' or p.get('dist')) and p['slug'] not in cards]
    client = anthropic.Anthropic(api_key=key())
    system = [{'type': 'text', 'text': BRIEF + '\n\nFACTS\n' + (ROOT / 'FACTS.md').read_text(encoding='utf-8'), 'cache_control': {'type': 'ephemeral'}}]

    def one(p):
        c = None
        for _ in range(2):
            m = client.messages.create(model=MODEL, max_tokens=8000, output_config={'effort': 'low'}, system=system,
                                       messages=[{'role': 'user', 'content': f"키워드: {p['kw']}\n주제 묶음: {p['service']}"}])
            t = ''.join(b.text for b in m.content if b.type == 'text')
            try: c = json.loads(t[t.index('{'):t.rindex('}') + 1])
            except ValueError: continue
            if not check(c): return p['slug'], c, []
        return p['slug'], None, check(c) if c else ['JSON']

    first = one(todo[0]) if todo else None   # 첫 호출로 캐시를 만든 뒤 나머지를 동시에
    with cf.ThreadPoolExecutor(4) as ex:
        res = ([first] if first else []) + list(ex.map(one, todo[1:]))
    for slug, c, bad in res:
        if c: cards[slug] = c
        else: print('X', slug, bad)
    json.dump(cards, open(F, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
    print(f'카드 {sum(1 for _, c, _ in res if c)} / {len(res)} 저장, 전체 {len(cards)}')


if __name__ == '__main__':
    main()
