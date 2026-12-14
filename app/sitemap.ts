import type { MetadataRoute } from 'next';
import { SITE_URL, UPDATED } from '../lib/site';
import { getPosts, postEncodedPath } from '../lib/blog';
import { getQnas, qnaEncodedPath } from '../lib/qna';
import { SVC_ORDER } from '../lib/svc';
import { OPEN_PAGES, openCities, cityEncodedPath, pageEncodedPath } from '../lib/data';

// lastmod = 본문 개정일(lib/site.ts UPDATED) — 빌드 시각을 쓰지 않는다. 글·Q&A 는 발행일.
const MOD = new Date(UPDATED);

// 빌드 시 out/sitemap.xml — 열린 묶음(OPEN_WAVE)이고 글이 있는 페이지만. scripts/postbuild.py 가 lastmod 를 다듬는다.
export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getPosts();
  const qnas = getQnas();
  const later = (d?: string) => (d && d > UPDATED ? new Date(d) : MOD);
  return [
    { url: `${SITE_URL}/`, lastModified: MOD, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITE_URL}/area/`, lastModified: MOD, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/about/`, lastModified: MOD, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/blog/`, lastModified: later(posts[0]?.publishedAt), changeFrequency: 'daily', priority: 0.8 },
    { url: `${SITE_URL}/service/`, lastModified: MOD, changeFrequency: 'monthly', priority: 0.8 },
    ...SVC_ORDER.map((k) => ({ url: `${SITE_URL}/service/${encodeURIComponent(k)}/`, lastModified: MOD, changeFrequency: 'weekly' as const, priority: 0.8 })),
    { url: `${SITE_URL}/qna/`, lastModified: later(qnas[0]?.date), changeFrequency: 'daily', priority: 0.8 },
    ...qnas.map((x) => ({ url: `${SITE_URL}${qnaEncodedPath(x)}`, lastModified: new Date(x.date), changeFrequency: 'monthly' as const, priority: 0.7 })),
    ...posts.map((p) => ({ url: `${SITE_URL}${postEncodedPath(p)}`, lastModified: new Date(p.publishedAt), changeFrequency: 'monthly' as const, priority: 0.6 })),
    ...openCities().map((c) => ({ url: `${SITE_URL}${cityEncodedPath(c)}`, lastModified: MOD, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...OPEN_PAGES.map((p) => ({
      url: `${SITE_URL}${pageEncodedPath(p)}`,
      lastModified: MOD,
      changeFrequency: 'monthly' as const,
      priority: p.unit === '시·도' || p.unit === '일반' ? 0.8 : p.unit === '시' ? 0.7 : 0.6,
    })),
  ];
}
