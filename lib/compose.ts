// 키워드 페이지 글 — 반반 실험: 쪽마다 새로 쓴 글(content/pages/<slug>.json, composer-patterns §5-7) 또는 조합기 글(lib/combo.ts, mode:'compose').
//   두 방식 모두 같은 형식(분류 줄 → h1(키워드+수식어) → 설명 → 핵심 요약 + 정보 칸 4 → 번호 절 7~8 → 기준표 → FAQ 5 → 관련 링크)에 싣고 title·description 만 여기서 조립한다.
import fs from 'fs';
import path from 'path';
import { Page, tailOf } from './data';
import { CONTACT, kwTitle } from './site';
import { SVC, bandOf, law } from './svc';
import { composed } from './combo';
import { regionOf } from './region';

export { SVC, SVC_ORDER } from './svc';

interface Written { h1sub: string; lead: string; summary: string; sections: { h: string; p: string }[]; faq: { q: string; a: string }[] }

// h1 수식어 앞의 지역 이름은 뗀다 — 키워드에 이미 있다(§5-1)
const subOf = (p: Page, s: string) => {
  const names = new Set([...p.kw.split(' '), p.place].filter(Boolean));
  const a = s.split(' ');
  while (a.length > 1 && names.has(a[0])) a.shift();
  return a.join(' ');
};

// description 45~80자(§5-3): 키워드 → 같은 묶음의 다른 검색어 2~3개 → 이 쪽 사실(h1 수식어) → 전화
function describe(p: Page, sub: string): string {
  const base = tailOf(p);
  const skip = (x: string) => p.kw.includes(x) || base.includes(x) || x.includes(base);
  const rels = SVC[p.service].words.map((x) => x.replace(/^음주운전 /, '')).filter((x) => !skip(x) && !p.kw.includes(x));
  const tail = `상담 ${CONTACT.phone}`;
  let best = `${p.kw} ${sub}. ${tail}`;
  for (let k = 1; k <= Math.min(3, rels.length); k++) for (const mid of [' ', ' 24시간 접수 ']) {
    const d = `${p.kw} ${sub}. ${rels.slice(0, k).join('·')}까지.${mid}${tail}`.replace('까지. 24시간 접수 상담', '까지. 24시간 상담 접수').replace(`상담 접수 상담 ${CONTACT.phone}`, `상담 접수 ${CONTACT.phone}`);
    if (d.length <= 80 && d.length > best.length) best = d;
  }
  return best;
}

const cache = new Map<string, ReturnType<typeof build>>();
function build(p: Page) {
  const w: Written = p.mode === 'compose' ? composed(p) : JSON.parse(fs.readFileSync(path.join(process.cwd(), 'content', 'pages', `${p.slug}.json`), 'utf8'));
  const svc = SVC[p.service];
  const r = p.place ? regionOf(p.place) : undefined;
  const b = p.bac != null ? bandOf(p.bac) : undefined;
  const facts: [string, string][] = [
    b ? ['면허 처분', b.lic] : ['주제', svc.one],
    b ? ['형사처벌 범위', b.crime] : r ? ['처분청', `${r.agency} (${r.full})`] : ['근거', svc.gear],
    ['기한', '이의신청 60일(처분을 받은 날부터) · 행정심판 90일(처분을 안 날부터)'],
    ['상담', `전화 ${CONTACT.phone} · ${CONTACT.hours}`],
  ];
  const h1sub = subOf(p, w.h1sub);
  return {
    ...w, lead: law(w.lead), summary: law(w.summary), sections: w.sections.map((x) => ({ h: x.h, p: law(x.p) })), faq: w.faq.map((x) => ({ q: x.q, a: law(x.a) })),
    h1sub, title: kwTitle(p.kw, h1sub), cat: [p.place ? (p.sido === p.place ? p.place : `${p.sido} ${p.place}`) : '', svc.short].filter(Boolean).join(' · '), facts, svc, description: describe(p, h1sub),
  };
}
export function ray(p: Page) {
  let r = cache.get(p.slug);
  if (!r) cache.set(p.slug, (r = build(p)));
  return r;
}
