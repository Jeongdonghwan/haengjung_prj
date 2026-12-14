"""배포 전 검사(2026-12-15) — 하나라도 어긋나면 종료 코드 1, deploy.sh 가 멈춘다.

  python -I scripts/x_info.py out

1. 업체 정보 일치: lib/site.ts 의 상호·대표·전화·사업자등록번호·주소가 메인 화면(푸터), 업체 JSON-LD(ProfessionalService), llms.txt 세 곳에 모두 같은 값으로 있는지.
2. 날짜: 블로그 글 Article 의 dateModified >= datePublished.
3. 한 페이지 안 같은 문장: 키워드·지역·글 페이지 <main> 에서 20자 넘는 같은 문장이 두 번 나오면 미달 (FAQ 접기 등 같은 문장을 일부러 두 번 쓰지 않는다).
"""
import glob, html, json, os, re, sys

for _s in (sys.stdout, sys.stderr):
    try: _s.reconfigure(encoding='utf-8')
    except Exception: pass


def text(h):
    return html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', h, flags=re.S)))).strip()


def jsonld(h):
    for s in re.findall(r'<script type="application/ld\+json">(.*?)</script>', h, re.S):
        try: d = json.loads(s)
        except ValueError: continue
        for x in d if isinstance(d, list) else [d]: yield x


def main(out):
    root = os.path.dirname(os.path.abspath(out))
    st = open(os.path.join(root, 'lib', 'site.ts'), encoding='utf-8').read()
    g = lambda k: (re.search(rf"{k}:\s*'([^']*)'", st) or [None, ''])[1]
    vals = {'상호': re.search(r"BRAND\s*=\s*'([^']*)'", st).group(1), '대표': g('ceo'), '전화': g('phone'), '사업자등록번호': g('bizNo'), '주소': g('address').split(',')[0]}
    home = open(os.path.join(out, 'index.html'), encoding='utf-8').read()
    foot = text((re.search(r'<footer.*?</footer>', home, re.S) or [''])[0])
    biz = next((x for x in jsonld(home) if x.get('@type') == 'ProfessionalService'), {})
    bj = json.dumps(biz, ensure_ascii=False)
    llms = open(os.path.join(out, 'llms.txt'), encoding='utf-8').read()
    bad = []
    for k, v in vals.items():
        for where, t in (('푸터', foot), ('JSON-LD', bj), ('llms.txt', llms)):
            # JSON-LD 주소는 지역·도로명이 칸으로 나뉘어 있어 도로명만 본다
            need = v.split()[-1] if k == '주소' and where == 'JSON-LD' else v
            if k == '사업자등록번호' and where == 'JSON-LD': continue   # 스키마에 사업자번호 칸을 두지 않는다
            if need and need not in t: bad.append(f'{k} "{need}" 가 {where}에 없음')
    for f in glob.glob(os.path.join(out, 'blog', '*', 'index.html')):
        for x in jsonld(open(f, encoding='utf-8').read()):
            if x.get('@type') == 'Article' and x.get('dateModified', '') < x.get('datePublished', ''):
                bad.append(f'수정일이 발행일보다 앞섬: {f}')
    dup = 0
    pages = [f for f in glob.glob(os.path.join(out, '*', 'index.html')) + glob.glob(os.path.join(out, '*', '*', 'index.html'))]
    for f in pages:
        m = re.search(r'<main.*?</main>', open(f, encoding='utf-8').read(), re.S)
        ss = [x.strip() for x in re.split(r'(?<=[.다요?])\s+', text(m.group(0) if m else '')) if len(x.strip()) >= 20]
        rep = {x for x in ss if ss.count(x) > 1}
        if rep:
            dup += 1
            if dup <= 5: bad.append(f'한 페이지 안 같은 문장: {os.path.relpath(f, out)} — {next(iter(rep))[:40]}')
    if dup > 5: bad.append(f'… 같은 문장이 있는 페이지 모두 {dup}개')
    print(f'x_info: 업체 정보 {len(vals)}칸 × 3곳, 블로그 날짜, 페이지 {len(pages)}쪽 문장 반복 —', '통과' if not bad else f'미달 {len(bad)}')
    for b in bad: print('  ✗', b)
    return 1 if bad else 0


def demo():
    s = ['가나다라마바사아자차카타파하 문장입니다.', '가나다라마바사아자차카타파하 문장입니다.', '다른 문장이 하나 더 있습니다 아주 길게요.']
    assert len({x for x in s if s.count(x) > 1}) == 1
    print('demo ok')


if __name__ == '__main__':
    if len(sys.argv) < 2: demo(); sys.exit()
    sys.exit(main(sys.argv[1]))
