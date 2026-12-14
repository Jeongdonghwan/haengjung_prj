import type { Metadata } from 'next';
import Link from 'next/link';
import { isLive } from '../../../lib/links';
import { notFound } from 'next/navigation';
import { getPosts, getPost, postPath, postEncodedPath, ogKey } from '../../../lib/blog';
import { authorJsonLd, breadcrumbJsonLd } from '../../../lib/jsonld';
import { Actions, IconArrow, JsonLd, PhotoTop } from '../../../components/Common';
import { BRAND, OFFICE, SITE_URL, shareMeta } from '../../../lib/site';

export const dynamicParams = false;

// 글이 0편이면 정적 export 가 빈 목록을 거부하므로 자리표시 1개 → notFound (sitemap·목록에는 안 나감)
export function generateStaticParams() {
  const posts = getPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: '_none' }];
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getPost(params.slug);
  if (!p) return {};
  const url = postEncodedPath(p);
  const share = shareMeta(ogKey(p), `${p.title} - ${BRAND}`, { title: p.title, description: p.description, url });
  return {
    title: `${p.title} | ${BRAND}`,
    description: p.description,
    alternates: { canonical: url },
    ...share,
    openGraph: { ...share.openGraph, type: 'article', publishedTime: p.publishedAt },
  };
}

const fmt = (d: string) => d.replace(/-/g, '.');

// 본문 인라인: [글자](/경로) 만 링크로. 내부 경로만 Link, 나머지는 글자만
const Inline = ({ text }: { text: string }) => (
  <>{text.split(/(\[[^\]]+\]\([^)]+\))/g).map((t, i) => {
    const m = t.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (!m) return t;
    return m[2].startsWith('/') && isLive(m[2]) ? <Link key={i} href={m[2]} prefetch={false}>{m[1]}</Link> : m[1];
  })}</>
);

export default function BlogPost({ params }: { params: { slug: string } }) {
  const p = getPost(params.slug);
  if (!p) notFound();
  const path = postEncodedPath(p);
  const others = getPosts().filter((x) => x.slug !== p.slug).slice(0, 5);

  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '글', path: '/blog/' }, { name: p.title, path }]),
        {
          '@context': 'https://schema.org', '@type': 'Article',
          headline: p.title, description: p.description, inLanguage: 'ko',
          datePublished: p.publishedAt, dateModified: p.publishedAt,
          image: `${SITE_URL}/og/${encodeURIComponent(ogKey(p))}.jpg`,
          mainEntityOfPage: `${SITE_URL}${path}`,
          author: authorJsonLd(),
          publisher: { '@id': `${SITE_URL}/#business` },
          keywords: p.keyword,
        },
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link prefetch={false} href="/">홈</Link><span>/</span><Link prefetch={false} href="/blog/">글</Link></nav>
        <h1 className="page-title">{p.title}</h1>
        <p className="page-lead">{fmt(p.publishedAt)} · {BRAND} 대표 행정사 {OFFICE.ceo}</p>
      </PhotoTop>
      <div className="wrap content">
        <article className="prose post">
          {p.sections.map((s, i) => (
            <section key={s.h} data-reveal>
              <h2>{s.h}</h2>
              {s.blocks.map((b, j) => {
                if (typeof b === 'string') return <p key={j} className={i === 0 && j === 0 ? 'first' : ''}><Inline text={b} /></p>;
                const Tag = b.ol ? 'ol' : 'ul';
                return <Tag key={j}>{b.items.map((t, k) => <li key={k}><Inline text={t} /></li>)}</Tag>;
              })}
            </section>
          ))}
        </article>
        <section className="sec">
          <h2 className="area-h">상담 문의</h2>
          <p className="prose-p">처분 통지서를 받은 날짜와 측정 수치를 알려 주세요. 남은 기한 안에 할 수 있는 절차부터 확인합니다.</p>
          <Actions />
        </section>
        {others.length > 0 && (
          <section className="sec">
            <h2 className="area-h">다른 글</h2>
            <ul className="linklist">{others.map((x) => <li key={x.slug}><Link prefetch={false} href={postPath(x)}>{x.title}<IconArrow /></Link></li>)}</ul>
          </section>
        )}
        <p><Link prefetch={false} href="/blog/" className="more">글 전체 <IconArrow /></Link></p>
      </div>
    </main>
  );
}
