import type { Metadata } from 'next';
import Link from 'next/link';
import { getPosts, postPath, postEncodedPath } from '../../lib/blog';
import { OPEN_PAGES, pagePath, pageEncodedPath } from '../../lib/data';
import { breadcrumbJsonLd, itemListJsonLd } from '../../lib/jsonld';
import { Actions, IconArrow, JsonLd, PhotoTop } from '../../components/Common';
import { BRAND, shareMeta } from '../../lib/site';

const TITLE = `음주운전 면허취소·행정심판·처벌 기준 정리 | ${BRAND}`;
const DESC = '음주운전 면허취소 구제와 이의신청·행정심판 기한, 처벌·벌금, 혈중알코올농도 수치 기준을 질문 하나에 글 한 편으로 정리합니다.';
export const metadata: Metadata = {
  title: TITLE,
  description: DESC,
  alternates: { canonical: '/blog/', types: { 'application/rss+xml': '/rss.xml' } },
  ...shareMeta('blog', `${BRAND} 음주운전 면허 구제 글`, { title: TITLE, description: DESC, url: '/blog/' }),
};

const fmt = (d: string) => d.replace(/-/g, '.');

export default function BlogIndex() {
  const posts = getPosts();
  // 글이 없을 때도 목록이 비지 않게 열린 대표 페이지로 이어 준다
  const hubs = OPEN_PAGES.filter((p) => p.unit === '일반').slice(0, 8);
  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '글', path: '/blog/' }]),
        itemListJsonLd(posts.length
          ? posts.map((p) => ({ name: p.title, path: postEncodedPath(p) }))
          : hubs.map((p) => ({ name: p.kw, path: pageEncodedPath(p) }))),
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link prefetch={false} href="/">홈</Link><span>/</span><span>글</span></nav>
        <h1 className="page-title">음주운전 면허 구제 전에 알아 둘 것</h1>
        <p className="page-lead">절차와 기한, 처분 기준을 질문 하나에 글 한 편으로 씁니다.</p>
      </PhotoTop>
      <div className="wrap content">
        <section className="sec">
          <h2 className="area-h">최근 글</h2>
          {posts.length > 0 ? (
            <ol className="post-list">
              {posts.map((p) => (
                <li key={p.slug} data-reveal>
                  <Link prefetch={false} href={postPath(p)}>
                    <span className="meta">{fmt(p.publishedAt)}</span>
                    <h3>{p.title}</h3>
                    <p>{p.description}</p>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <p className="prose-p">주제별 내용은 <Link prefetch={false} href="/service/">구제 안내</Link>와 <Link prefetch={false} href="/qna/">자주 묻는 질문</Link>에 있습니다.</p>
          )}
        </section>
        <section className="sec">
          <h2 className="area-h">많이 찾는 페이지</h2>
          <ul className="linklist">{hubs.map((p) => <li key={p.slug}><Link prefetch={false} href={pagePath(p)}>{p.kw}<IconArrow /></Link></li>)}</ul>
          <Actions />
        </section>
      </div>
    </main>
  );
}
