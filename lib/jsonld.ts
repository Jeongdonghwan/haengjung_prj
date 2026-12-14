import { SITE_URL, SITE_NAME, BRAND, CONTACT, OFFICE, UPDATED } from './site';
import { existsSync } from 'fs';
import { join } from 'path';

// ListItem 썸네일(필수 — site-launch 체크리스트) — 그 페이지 og 카드: /<slug>/ → /og/<slug>.jpg, /qna/<slug>/ → /og/qna-<slug>.jpg.
// 파일이 실제로 있을 때만 붙인다(없는 이미지 주소는 넣지 않는다)
const withOg = (li: Record<string, unknown>) => {
  if (li.image || typeof li.url !== 'string') return li;
  const m = li.url.slice(SITE_URL.length).match(/^\/(?:(blog|qna|service|area)\/)?([^/]+)\/$/);
  if (!m) return li;
  const name = `${m[1] ? m[1] + '-' : ''}${m[2]}.jpg`;
  return existsSync(join(process.cwd(), 'public', 'og', decodeURIComponent(name))) ? { ...li, image: `${SITE_URL}/og/${name}` } : li;
};

// 업체 — 상호·전화·주소·대표(원 사이트 seulgi24.co.kr 표기). 영업 지역은 전국
export const businessJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'ProfessionalService',
  '@id': `${SITE_URL}/#business`,
  name: BRAND,
  url: `${SITE_URL}/`,
  image: `${SITE_URL}/og/home.jpg`,
  logo: `${SITE_URL}/img/logo.jpg`,
  telephone: CONTACT.phone,
  email: CONTACT.email,
  address: { '@type': 'PostalAddress', addressCountry: 'KR', addressRegion: '경기도', addressLocality: '수원시 팔달구', streetAddress: '팔달로 31, 4층 406호' },
  founder: { '@type': 'Person', name: OFFICE.ceo, jobTitle: '행정사' },
  openingHours: 'Mo-Su 00:00-24:00',
  areaServed: { '@type': 'Country', name: '대한민국' },
  knowsAbout: ['음주운전 면허취소 구제', '운전면허 행정심판', '운전면허 이의신청', '집행정지', '면허정지', '숙취운전'],
});

// 작성·검토자 — 대표 행정사(키워드 페이지·블로그 글). 소개 페이지 /about/ 에 등록번호·사업자번호
export const authorJsonLd = () => ({ '@type': 'Person', name: OFFICE.ceo, jobTitle: '대표 행정사', url: `${SITE_URL}/about/`, worksFor: { '@id': `${SITE_URL}/#business` } });

// 키워드 페이지 — 수정일만(게시일 없음, composer-patterns §5-4). 값은 사이트맵 lastmod·화면 <time> 과 같은 UPDATED
export const webPageJsonLd = (o: { name: string; description: string; path: string; author?: boolean }) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  name: o.name,
  description: o.description,
  url: `${SITE_URL}${o.path}`,
  dateModified: UPDATED,
  inLanguage: 'ko',
  isPartOf: { '@id': `${SITE_URL}/#website` },
  ...(o.author ? { author: authorJsonLd(), reviewedBy: authorJsonLd() } : {}),
});

export const webSiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  name: SITE_NAME,
  url: `${SITE_URL}/`,
  inLanguage: 'ko',
  publisher: { '@id': `${SITE_URL}/#business` },
});

export const breadcrumbJsonLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: i === 0 ? BRAND : it.name, item: `${SITE_URL}${it.path}` })),
});

export const faqJsonLd = (faqs: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});

export const serviceJsonLd = (o: { name: string; type: string; description: string; path: string; area: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name: o.name,
  serviceType: o.type,
  description: o.description,
  url: `${SITE_URL}${o.path}`,
  areaServed: { '@type': 'Place', name: o.area },
  provider: { '@id': `${SITE_URL}/#business` },
});

// 캐러셀 ItemList — 같은 도메인 절대 URL, path 는 인코딩된 경로. 개수는 호출하는 쪽에서(메인 30·허브 전체·상세 관련)
export const itemListJsonLd = (items: { name: string; path: string; image?: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem', position: i + 1, url: `${SITE_URL}${it.path}`, name: it.name,
    ...(it.image ? { image: `${SITE_URL}${it.image}` } : {}),
  })).map(withOg),
});
