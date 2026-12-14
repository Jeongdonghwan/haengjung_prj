#!/usr/bin/env bash
# 빌드 결과(out/)만 deploy 브랜치로 올린다. GitHub Actions(.github/workflows/deploy.yml)가 main 푸시마다 + 매일 06:00 KST 실행.
#   bash scripts/deploy.sh <https://도메인>
# 열 묶음은 날짜로 정한다(data/drip.json — lib/site.ts OPEN_WAVE·make_og.py 가 같은 계산). 점검용 전체 빌드는 OPEN_WAVE=4 를 앞에.
# 서버 갱신: cd /var/www/seulgi && git fetch -q origin deploy && git reset -q --hard origin/deploy
set -euo pipefail
URL=${1:?https://도메인}
cd "$(dirname "$0")/.."
python3 -I scripts/make_og.py 2>/dev/null || python -I scripts/make_og.py   # og 이미지(public/og, git 제외): 열린 묶음까지 없는 것만
rm -rf out
SITE_URL=$URL npx next build
rm -rf out/_none out/_none.txt out/area/_none out/area/_none.txt out/blog/_none out/blog/_none.txt out/qna/_none out/qna/_none.txt  # 목록이 비었을 때 빌드용 자리표시
grep -q "$URL" out/sitemap.xml || { echo "sitemap에 도메인이 없음"; exit 1; }
PY=$(command -v python3 || command -v python)
$PY -I scripts/postbuild.py out   # sitemap 나누기·llms.txt
$PY -I scripts/x_info.py out      # 업체 정보 일치·블로그 날짜·한 페이지 안 같은 문장 — 어긋나면 멈춘다(2026-12-15)
# 열린 페이지가 쓰는 og 이미지만 남긴다 (안 열린 키워드 파일명 노출·용량 방지)
$PY -I - <<'PY'
import json
from pathlib import Path
out = Path('out')
sub = lambda d: [x.name for x in (out / d).iterdir() if x.is_dir()] if (out / d).is_dir() else []
keep = {'home', 'area', 'service', 'qna', 'blog'}
for d in ('area', 'service', 'qna', 'blog'):
    keep |= {f'{d}-{n}' for n in sub(d)}
keep |= {p['slug'] for p in json.load(open('data/site-pages.json', encoding='utf-8'))['pages'] if (out / p['slug'] / 'index.html').exists()}
n = 0
for f in (out / 'og').glob('*.jpg'):
    if f.stem not in keep:
        f.unlink(); n += 1
print('og 정리: 지운 파일', n)
PY
python -I scripts/rss_posts.py out   # RSS = 블로그 글 최신 50편·본문 전체 (네이버 RSS 가이드, 2026-12-03)
REMOTE=$(git remote get-url origin)
# 바뀐 파일만 올린다 — deploy 브랜치 최신 커밋 위에 덧붙인다(og 이미지까지 매번 통째로 올리지 않게)
GD="$PWD/.deploy.git"
rm -rf "$GD"; git --git-dir="$GD" init -q -b deploy
git --git-dir="$GD" fetch -q --depth 1 "$REMOTE" deploy 2>/dev/null && git --git-dir="$GD" reset -q --soft FETCH_HEAD || true
git --git-dir="$GD" --work-tree=out add -A
git --git-dir="$GD" --work-tree=out -c user.name="$(git config user.name)" -c user.email="$(git config user.email)" \
  commit -q -m "deploy: $(date +%F)" || echo "바뀐 파일 없음"
git --git-dir="$GD" push -q "$REMOTE" deploy
rm -rf "$GD"
echo "deploy 브랜치 갱신 완료: $(find out -name '*.html' | wc -l) html"
