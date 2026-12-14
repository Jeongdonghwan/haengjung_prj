// 열린 페이지 점검(빌드 없이) — OPEN_WAVE=4 npx tsx scripts/x_check.ts
// h1·title·description 중복, title 40자·앞부분==h1, description 45~80자, 조사 의심
// 금지 표현(구제율·승소율·보장·대리 등) 0, 전화는 대표 번호만.
// 문장 규칙(composer-patterns §5-6·§5-7): 절 7~8개·한 문단 2~6문장·접속어로 시작하지 않음·같은 끝맺음 3회 미만, 질문 5개·답 2문장 이상,
//   키워드 h2 2개 이하, 키워드 20회 이하, 지역 이름(키워드 안에 든 것 빼고) 18회 이하. 임대·렌탈·대여 낱말 0, 전화는 1577-4962 만.
import { OPEN_PAGES } from '../lib/data';
import { ray } from '../lib/compose';
import { BRAND, CONTACT } from '../lib/site';

const nsp = (t: string) => t.replace(/\s/g, '').length;
const sents = (t: string) => t.split(/(?<=[.?!])\s+/).map((x) => x.trim()).filter((x) => x.length > 8);
const bad: Record<string, string[]> = {};
const add = (k: string, v: string) => { (bad[k] ||= []).push(v); };
const h1 = new Set<string>(), ti = new Set<string>(), de = new Set<string>();
const body = new Map<string, Set<string>>(), fact = new Map<string, Set<string>>();
const regc: number[] = [], plen: number[] = [], tot: number[] = [], kwc: number[] = [], dlen: number[] = [];
let noSub = 0;
const SUS = /(을를|를을|은는|는은|으로로|(?<![결효성사])과와|undefined|NaN|\$\{| ,|\.\.| {2})/;
for (const p of OPEN_PAGES) {
  const r = ray(p);
  const front = `${p.kw} ${r.h1sub}`.trim();
  if (!r.h1sub) add('수식어 없음', p.kw);
  if (h1.has(front)) add('h1 중복', front); h1.add(front);
  if (ti.has(r.title)) add('title 중복', r.title); ti.add(r.title);
  if (de.has(r.description)) add('description 중복', r.description); de.add(r.description);
  if (r.title.length > 40) add('title 40자 초과', r.title);
  if (!r.title.startsWith(p.kw)) add('title 앞 != 키워드', r.title);
  if (!r.title.startsWith(front)) noSub++;
  dlen.push(r.description.length);
  if (r.description.length < 45 || r.description.length > 80) add('description 범위 밖', `${r.description.length} ${r.description}`);
  if (r.sections.length < 7 || r.sections.length > 8) add('절 7~8개 아님', `${p.kw}: ${r.sections.length}`);
  for (const x of r.sections) { const c = sents(x.p).length; plen.push(nsp(x.p)); if (c < 2 || c > 6) add('문단 2~6문장 밖', `${c}문장 ${p.kw} | ${x.h}`); }
  if (r.sections.filter((x) => x.h.includes(p.kw)).length > 2) add('키워드 h2 2개 초과', p.kw);
  if (r.faq.length !== 5 || new Set(r.faq.map((f) => f.q)).size !== 5) add('FAQ 5개 아님', p.kw);
  for (const f of r.faq) {
    if (sents(f.a).length < 2) add('FAQ 답 2문장 미만', `${p.kw} | ${f.q}`);
    if (f.a.split(/(?<=[.?!])\s+/)[0].length < 14) add('FAQ 답 첫 문장이 한두 마디', `${p.kw} | ${f.a.slice(0, 20)}`);
  }
  for (const x of r.sections) {
    const ss = sents(x.p);
    if (/^(그래서|그래도|그럴 때|그다음|그러면|반대로|다만|이때|이럴 때|또한)/.test(ss[0] || '')) add('문단이 접속어로 시작', `${p.kw} | ${ss[0].slice(0, 30)}`);
    const ends = new Map<string, number>(); for (const t of ss) { const e = t.replace(/[.?!]$/, '').split(' ').pop()!; ends.set(e, (ends.get(e) || 0) + 1); }
    for (const [e, c] of ends) if (c >= 3) add('한 문단 같은 끝맺음 3회', `${p.kw} | ${e} | ${x.h}`);
    if (x.p.split(p.kw).length - 1 > 3) add('한 문단 키워드 3회 초과', p.kw);
  }
  const all = [r.lead, r.summary, ...r.sections.flatMap((x) => [x.h, x.p]), ...r.faq.flatMap((f) => [f.q, f.a])].join(' ');
  const k = (`${p.kw} ${p.kw} 핵심 요약 ${p.kw} 자주 묻는 질문 ${p.kw} 관련 안내 ${all}`).split(p.kw).length - 1; kwc.push(k);
  if (k > 20) add('키워드 20회 초과', `${k} ${p.kw}`);
  if (p.label) { const c = all.split(p.kw).join('').split(p.label).length - 1; regc.push(c); if (c > 18) add('지역 이름 18회 초과', `${c} ${p.kw}`); }
  if (/[§¤]/.test(all)) add('§ 찌꺼기', p.kw);
  { const m = (all + r.h1sub + r.description).match(/.{0,10}(구제율|승소율|성공률|인용률|(?<![\\d.])100%|무조건|보장합니다|보장해|업계 최고|1위|전문 변호사|저희 변호사|대리합니다|대리해 드|\{전력\}).{0,10}/); if (m) add('금지 표현', `${p.kw}: ${m[0]}`); }
  for (const m of all.match(/\d{2,4}-\d{3,4}(-\d{4})?/g) || []) if (m !== CONTACT.phone) add('다른 전화번호', `${p.kw}: ${m}`);
  tot.push(nsp(all));
  { const ss = sents(r.sections.map((x) => x.p).join(' ')); if (new Set(ss).size !== ss.length) add('한 페이지 안 같은 문장', p.kw); }
  if (SUS.test(all + r.title + r.description)) add('조사·치환 의심', `${p.kw}: ${((all + r.title + r.description).match(new RegExp(`.{0,12}${SUS.source}.{0,12}`)) || [''])[0]}`);
  fact.set(p.slug, new Set(sents([r.lead, r.summary, r.sections[1]?.p || ''].join(' '))));
  body.set(p.slug, new Set(sents([r.lead, r.summary, ...r.sections.map((x) => x.p), ...r.faq.map((f) => f.a)].join(' '))));
}
const stat = (a: number[]) => a.length ? `${Math.min(...a)}~${Math.max(...a)} 평균 ${Math.round(a.reduce((x, y) => x + y, 0) / a.length)}` : '-';
console.log(`페이지 ${OPEN_PAGES.length} · 상호 ${BRAND} · 문단 ${stat(plen)} · 본문 글자 ${stat(tot)} · 키워드 ${stat(kwc)} · 지역 이름 ${stat(regc)} · description ${stat(dlen)} · title 에서 수식어 빠짐 ${noSub}`);
for (const [k, v] of Object.entries(bad)) console.log(`미달 ${k}: ${v.length}쪽 — 예) ${v.slice(0, 3).join(' / ')}`);
if (!Object.keys(bad).length) console.log('미달 0');

// 같은 문장 비율: 표본 400쌍씩
const rnd = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; })();
function overlap(key: (p: typeof OPEN_PAGES[0]) => string, label: string, M = body) {
  const g = new Map<string, typeof OPEN_PAGES>();
  for (const p of OPEN_PAGES) (g.get(key(p)) || g.set(key(p), []).get(key(p))!).push(p);
  const groups = [...g.values()].filter((x) => x.length > 1);
  if (!groups.length) return;
  const r: number[] = [];
  for (let i = 0; i < 400; i++) {
    const G = groups[Math.floor(rnd() * groups.length)];
    const a = G[Math.floor(rnd() * G.length)], b = G[Math.floor(rnd() * G.length)];
    if (a === b) continue;
    const A = M.get(a.slug)!, B = M.get(b.slug)!;
    r.push(Math.round(([...A].filter((x) => B.has(x)).length / Math.min(A.size, B.size)) * 100));
  }
  if (r.length) console.log(`같은 문장 — ${label}: 평균 ${Math.round(r.reduce((x, y) => x + y, 0) / r.length)}% 최대 ${Math.max(...r)}%`);
}
overlap((p) => p.word, '같은 단어·다른 곳');
overlap((p) => p.place || p.unit, '같은 곳·다른 단어');
overlap((p) => `${p.city}|${p.service}`, '같은 시·군·같은 묶음');
overlap((p) => p.word, '도입·요약·둘째 절만 — 같은 단어·다른 곳(판정: 30% 이하)', fact);
process.exit(Object.keys(bad).length ? 1 : 0);
