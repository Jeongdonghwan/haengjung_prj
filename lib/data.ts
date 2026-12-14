import fs from 'fs';
import path from 'path';
// 데이터 로더 — data/site-pages.json(키워드 페이지 1,450 · scripts/build_pages.py). 빌드 전용.
import pagesData from '../data/site-pages.json';
import { OPEN_WAVE } from './site';

export interface Page {
  n: number; no: number; raw: string; kw: string; slug: string; label: string; place: string; city: string;
  word: string; service: string; mod: string; unit: string; prio: number; wave: number; parent: string; sido: string;
  bac?: number;    // 혈중알코올농도 쪽(unit '수치')
  dist?: number;   // '50미터 음주운전' 쪽(운전 거리)
  h2?: string;     // 소제목 실험: 'kw' = 절 제목 4개 이상에 키워드 / 'q' = 2개 이하 (mode 와 독립, build_pages.py)
  mode?: string;   // 'compose' = 조합기 글(lib/combo.ts). 없으면 새로 쓴 글(content/pages) — 반반 실험, slug 해시 홀짝
}

export const ALL_PAGES = pagesData.pages as Page[];
export const SIDO = pagesData.sido as string[];
const CITIES = pagesData.cities as Record<string, string[]>;
// 새로 쓴 글(content/pages/<slug>.json)이 있는 쪽과 조합기 쪽만 연다 — 글 없이는 열지 않는다(composer-patterns §5-7)
const written = new Set(fs.existsSync(path.join(process.cwd(), 'content', 'pages')) ? fs.readdirSync(path.join(process.cwd(), 'content', 'pages')).map((f) => f.normalize('NFC')) : []);
// 조합기 쪽 가운데 지역도 수치도 거리도 아닌 일반 키워드는 사실 카드(data/cards.json)가 있어야 연다 — 카드 없이 두루뭉술한 글을 싣지 않는다
import cards from './../data/cards.json';
const composable = (p: Page) => !!p.place || p.unit === '수치' || !!p.dist || p.slug in (cards as Record<string, unknown>);
export const OPEN_PAGES = ALL_PAGES.filter((p) => p.wave <= OPEN_WAVE && (p.mode === 'compose' ? composable(p) : written.has(`${p.slug}.json`)));

export const pagePath = (p: Page) => `/${p.slug}/`;
export const pageEncodedPath = (p: Page) => `/${encodeURIComponent(p.slug)}/`;
export const citySlug = (city: string) => city.replace(/ /g, '-');
export const cityPath = (city: string) => `/area/${citySlug(city)}/`;
export const cityEncodedPath = (city: string) => `/area/${encodeURIComponent(citySlug(city))}/`;

const bySlug = new Map(OPEN_PAGES.map((p) => [p.slug, p]));
export function getPage(slug: string): Page | undefined {
  let key = slug;
  try { key = decodeURIComponent(slug); } catch {}
  return bySlug.get(key);
}

// 지역 허브: 시·도 17 + 시 60. 열린 페이지가 있는 곳만
const openCity = new Set(OPEN_PAGES.map((p) => p.city));
export const openCities = (sido?: string) => (sido ? CITIES[sido] : SIDO.flatMap((s) => CITIES[s])).filter((c) => openCity.has(c));
export const cityOf = (slug: string) => { let k = slug; try { k = decodeURIComponent(slug); } catch {} return openCities().find((c) => citySlug(c) === k); };
export const cityPages = (city: string) => OPEN_PAGES.filter((p) => p.city === city);

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
};
export const seedOf = (s: string) => hash(`seulgi::${s}`);
export const rotate = <T,>(arr: T[], seed: string, salt = ''): T[] => {
  if (!arr.length) return arr;
  const k = seedOf(`${seed}::${salt}`) % arr.length;
  return [...arr.slice(k), ...arr.slice(0, k)];
};

// 관련 페이지 — 열린 페이지만.
//   지역 쪽: 같은 지역 다른 주제 / 같은 주제·같은 시·도의 다른 지역 / 같은 주제의 시·도·전국(지역 없는) 쪽
//   수치 쪽: 앞뒤 수치 / 같은 묶음의 일반 쪽 / 시·도의 '음주운전 수치'
//   일반 쪽: 같은 묶음의 다른 일반 쪽 / 다른 묶음 / 같은 말의 지역 쪽
const byPlace = new Map<string, Page[]>();
const byWord = new Map<string, Page[]>();
for (const x of OPEN_PAGES) {
  if (x.place) (byPlace.get(x.place) || byPlace.set(x.place, []).get(x.place)!).push(x);
  (byWord.get(x.word) || byWord.set(x.word, []).get(x.word)!).push(x);
}
const GEN = OPEN_PAGES.filter((x) => x.unit === '일반');
const BAC = OPEN_PAGES.filter((x) => x.unit === '수치');
export const tailOf = (p: Page) => (p.place ? p.kw.slice(p.place.length + 1) : p.kw);   // 지역을 뗀 말
export function related(p: Page) {
  const not = (x: Page) => x.slug !== p.slug;
  if (p.place) {
    const sameWord = (byWord.get(p.word) || []).filter(not);
    const samePlace = rotate((byPlace.get(p.place) || []).filter(not), p.slug, 'sp').slice(0, 6);
    const sameCity = rotate(sameWord.filter((x) => x.sido === p.sido && x.unit === '시'), p.slug, 'rel').slice(0, 6);
    const ups = [GEN.find((x) => x.kw === tailOf(p)), sameWord.find((x) => x.place === p.sido), ...rotate(sameWord.filter((x) => x.unit === '시·도' && x.place !== p.sido), p.slug, 'up').slice(0, 4)]
      .filter((x): x is Page => !!x && !sameCity.includes(x));
    return { samePlace, sameCity, otherCities: ups.slice(0, 5) };
  }
  if (p.unit === '수치') {
    const i = BAC.indexOf(p);
    const near = [-2, -1, 1, 2, 3, -3].map((d) => BAC[i + d]).filter(Boolean).slice(0, 5);
    return { samePlace: near, sameCity: rotate(GEN.filter((x) => x.service === p.service), p.slug, 'g').slice(0, 5), otherCities: rotate((byWord.get('수치') || []).filter((x) => x.unit === '시·도'), p.slug, 'r').slice(0, 5) };
  }
  const regional = OPEN_PAGES.filter((x) => x.place && tailOf(x) === p.kw);
  return {
    samePlace: rotate(GEN.filter((x) => x.service === p.service && not(x) && !!x.dist === !!p.dist), p.slug, 'g').slice(0, 6),
    sameCity: rotate(GEN.filter((x) => x.service !== p.service && !x.dist), p.slug, 'o').slice(0, 5),
    otherCities: regional.length ? rotate(regional, p.slug, 'r').slice(0, 5) : rotate(BAC, p.slug, 'b').slice(0, 4),
  };
}
