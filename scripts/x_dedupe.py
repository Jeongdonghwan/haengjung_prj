"""글 파일(content/pages/*.json) 안에서 20자 넘는 같은 문장이 두 번 나오면 뒤엣것을 지운다 (2026-12-15).
글은 lead → summary → sections → faq 순으로 보이므로 그 순서로 보고 나중에 나온 쪽을 뺀다.
  python -I scripts/x_dedupe.py          # 고친 파일 수 출력
"""
import glob, json, re, sys

SPLIT = re.compile(r'(?<=[.다요?])\s+')


def dedupe(d):
    seen, n = set(), 0
    def fix(s):
        nonlocal n
        out = []
        for x in SPLIT.split(s):
            k = x.strip()
            if len(k) >= 20 and k in seen:
                n += 1
                continue
            seen.add(k)
            out.append(x)
        return ' '.join(out)
    d['lead'] = fix(d['lead']); d['summary'] = fix(d['summary'])
    for s in d['sections']: s['p'] = fix(s['p'])
    for q in d['faq']:
        for k in ('a', 'p', 'answer'):
            if k in q: q[k] = fix(q[k])
    return n


def demo():
    d = {'lead': '가나다라마바사아자차카타파하 문장입니다. 짧다.', 'summary': '', 'sections': [{'h': 'x', 'p': '다른 문장이 여기 하나 있습니다 길게. 가나다라마바사아자차카타파하 문장입니다.'}], 'faq': [{'q': '?', 'a': '짧다.'}]}
    assert dedupe(d) == 1 and d['sections'][0]['p'] == '다른 문장이 여기 하나 있습니다 길게.' and d['faq'][0]['a'] == '짧다.'


if __name__ == '__main__':
    demo()
    fixed = 0
    for f in glob.glob('content/pages/*.json'):
        d = json.load(open(f, encoding='utf-8'))
        if dedupe(d):
            fixed += 1
            assert all(s['p'].strip() for s in d['sections']), f
            json.dump(d, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print('고친 파일', fixed)
