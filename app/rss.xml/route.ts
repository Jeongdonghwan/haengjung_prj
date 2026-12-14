// out/rss.xml — 네이버 서치어드바이저 제출용. 글(발행 시각)·Q&A + 열린 키워드 페이지 앞 50개.
// 배포 때 scripts/rss_posts.py 가 "글 최신 50편·본문 전체"(글이 없으면 페이지 앞 50개·본문 전체)로 다시 쓴다. 글이 0편이어도 깨지지 않는다.
import { SITE_URL, SITE_NAME, BRAND } from '../../lib/site';
import { OPEN_PAGES, pageEncodedPath } from '../../lib/data';
import { ray } from '../../lib/compose';
import { getPosts, postEncodedPath } from '../../lib/blog';
import { getQnas, qnaEncodedPath } from '../../lib/qna';

export const dynamic = 'force-static';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const item = (title: string, link: string, desc: string, date?: string) =>
  `<item><title>${esc(title)}</title><link>${link}</link><description>${esc(desc)}</description>${date ? `<pubDate>${new Date(`${date}T09:00:00+09:00`).toUTCString()}</pubDate>` : ''}<guid isPermaLink="true">${link}</guid></item>`;

export function GET() {
  const posts = getPosts().map((p) => item(p.title, `${SITE_URL}${postEncodedPath(p)}`, p.description, p.publishedAt));
  const qnas = getQnas().map((x) => item(x.title, `${SITE_URL}${qnaEncodedPath(x)}`, x.description, x.date));
  const items = OPEN_PAGES.slice(0, 50).map((p) => { const r = ray(p); return item(r.title, `${SITE_URL}${pageEncodedPath(p)}`, r.description); });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>${esc(SITE_NAME)}</title><link>${SITE_URL}/</link><description>${esc(`${BRAND} 음주운전 면허취소 구제·행정심판·이의신청. 주제별·지역별 페이지와 자주 묻는 질문.`)}</description><language>ko</language>
${[...posts, ...qnas, ...items].join('\n')}
</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
