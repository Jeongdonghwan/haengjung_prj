// 사이트 설정 — 연락처·도메인은 이 파일만 고치면 전 페이지에 반영된다.
// 근거: 원 사이트 seulgi24.co.kr(업체 허락, PLAN.md). 행정사 등록번호는 원 사이트에도 비어 있어 받으면 OFFICE.regNo 에 넣는다.

export const SITE_URL = process.env.SITE_URL || 'https://seulg-i24.co.kr';
export const BRAND = '행정사사무소 슬기';
export const BRAND_SHORT = '슬기';
export const SITE_NAME = `음주운전 면허취소 구제 | ${BRAND}`;
export const REGIONS = '전국';

export const CONTACT = { phone: '010-2213-7243', kakao: 'https://open.kakao.com/o/srcseJ6f', email: 'seulgi-24@naver.com', hours: '365일 24시간 상담 접수' };
export const OFFICE = {
  ceo: '김슬기', regNo: '', bizNo: '560-23-02038',
  address: '경기도 수원시 팔달구 팔달로 31, 4층 406호 (고등동, 서영아너시티온)',
};

// 순차 오픈: 이 묶음 이하의 페이지만 빌드·사이트맵·내부링크에 포함된다 (data/drip.json: 오픈일·2일·4일·6일, 4묶음 — 누적 25·50·75·100%)
import drip from '../data/drip.json';
const kstToday = (process.env.BUILD_DATE || new Date(Date.now() + 9 * 3600e3).toISOString()).slice(0, 10);
export const OPEN_WAVE = Number(process.env.OPEN_WAVE) ||
  Math.max(1, Math.min(drip.maxWave, Math.floor((Date.parse(kstToday) - Date.parse(drip.launch)) / 864e5 / drip.everyDays) + 1));

export const UPDATED = '2026-12-24'; // 본문 개정일 — 본문·title·h1 을 바꾼 날 올린다(sitemap lastmod·화면 '최종 수정'·dateModified 가 여기서 나온다)

export const tel = `tel:${CONTACT.phone.replace(/[^0-9]/g, '')}`;

// title: `{키워드} {h1 수식어} | {상호}` — 40자를 넘으면 상호를 빼고, 그래도 넘으면 수식어도 뺀다(composer-patterns §5-3)
export const kwTitle = (kw: string, sub: string) => {
  const h = sub && `${kw} ${sub}`.length <= 40 ? `${kw} ${sub}` : kw;
  return !h.includes(BRAND) && `${h} | ${BRAND}`.length <= 40 ? `${h} | ${BRAND}` : h;
};

// og·트위터 카드: public/og/<key>.jpg (scripts/make_og.py 로 생성)
export const shareMeta = (key: string, alt: string, o: { title?: string; description?: string; url?: string } = {}) => {
  const images = [{ url: `${SITE_URL}/og/${encodeURIComponent(key)}.jpg`, width: 1200, height: 630, alt }];
  return {
    openGraph: { type: 'website' as const, siteName: BRAND, locale: 'ko_KR', ...o, images },
    twitter: { card: 'summary_large_image' as const, title: o.title, description: o.description, images },
  };
};

// 서치어드바이저(네이버)·서치콘솔(구글) 소유확인 — content 값만 (도메인 연결 뒤 받기)
export const NAVER_VERIFY = '27854dbf8baaa3606744b0fba0c31324bc70d4fa';
export const GOOGLE_VERIFY = 'BBgnRN2PcfbsngA7oB-0RHL6YYp5_JrUOyO78c5BePs';
