// 새로 쓴 글(content/pages/*.json, composer-patterns §5-7) 점검 — OPEN_WAVE=4 npx tsx scripts/x_written.ts
// 형식(절 7~8·키워드 h2 2개 이하·FAQ 5·답 첫 문장·문단 2~6문장·접속어 시작·같은 끝맺음) + 서로 같은 문장 비율(30% 이하) + 도입 첫 문장 중복 0
// 쪽수가 많아 쪽별 줄은 찍지 않고 항목별 수와 예 3개만 찍는다.
import fs from 'fs';
import path from 'path';
import { getPage } from '../lib/data';
import { ray } from '../lib/compose';

const dir = path.join(process.cwd(), 'content', 'pages');
const sents = (t: string) => t.split(/(?<=[.?!])\s+/).map((x) => x.trim()).filter((x) => x.length > 8);
const bad: Record<string, string[]> = {};
const add = (k: string, v: string) => { (bad[k] ||= []).push(v); };
const S = new Map<string, Set<string>>(), first = new Map<string, string>(), subs = new Map<string, string>();
const len: number[] = [], kwc: number[] = [];
for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const slug = f.replace(/\.json$/, '');
  const p = getPage(slug);
  if (!p) { add('키워드 목록에 없는 파일', slug); continue; }
  let r: ReturnType<typeof ray>;
  try { r = ray(p); } catch (e) { add('읽기 실패', `${slug}: ${String(e).slice(0, 60)}`); continue; }
  const kw = p.kw;
  if (!r.h1sub) add('h1 수식어 없음', kw);
  else if (subs.has(`${kw} ${r.h1sub}`)) add('h1 수식어 중복', `'${r.h1sub}' ${kw} ↔ ${subs.get(`${kw} ${r.h1sub}`)}`);
  subs.set(`${kw} ${r.h1sub}`, kw); // h1(키워드+수식어) 중복 0 — §5-1. 수식어 앞 지역 이름은 조합 때 뗀다
  if (r.title.length > 40 || !r.title.startsWith(kw)) add('title 40자 초과·앞이 키워드 아님', `${r.title.length}자 ${r.title}`);
  if (r.sections.length < 7 || r.sections.length > 8) add('절 7~8개 아님', `${kw}: ${r.sections.length}개`);
  if (r.sections.filter((x) => x.h.includes(kw)).length > 2) add('키워드 h2 2개 초과', kw);
  if (r.faq.length !== 5) add('FAQ 5개 아님', `${kw}: ${r.faq.length}개`);
  for (const q of r.faq) { if (q.a.split(/(?<=[.?!])\s+/)[0].length < 14) add('답 첫 문장 짧음', `${kw} | ${q.q}`); if (sents(q.a).length < 2) add('답 2문장 미만', `${kw} | ${q.q}`); }
  for (const x of r.sections) {
    const ss = sents(x.p);
    if (ss.length < 2 || ss.length > 6) add('문단 2~6문장 밖', `${kw}: ${ss.length}문장 | ${x.h}`);
    if (/^(그래서|그래도|그럴 때|그다음|그러면|반대로|다만|이때|이럴 때|또한)/.test(ss[0] || '')) add('문단이 접속어로 시작', `${kw} | ${x.h}`);
    const ends = new Map<string, number>(); for (const t of ss) { const e = t.replace(/[.?!]$/, '').split(' ').pop()!; ends.set(e, (ends.get(e) || 0) + 1); }
    for (const [e, c] of ends) if (c >= 3) add('한 문단 같은 끝맺음 3회', `${kw}: '${e}' | ${x.h}`);
  }
  const all = [r.lead, r.summary, ...r.sections.map((x) => x.p), ...r.faq.map((q) => q.a)].join(' ');
  const kwN = [r.summary, ...r.sections.flatMap((x) => [x.h, x.p]), ...r.faq.flatMap((q) => [q.q, q.a])].join(' ').split(kw).length - 1;
  if (kwN > 20) add('키워드 20회 초과', `${kw}: ${kwN}회`);
  if (/임대|렌탈|렌트|대여/.test(all + r.h1sub)) add('임대·렌탈·대여 낱말', kw);
  S.set(kw, new Set(sents(all.split(kw).join('○').split(p.label).join('○'))));
  first.set(kw, sents(r.lead.split(p.label).join('○'))[0]);
  len.push(all.replace(/\s/g, '').length); kwc.push(kwN);
}
// 같은 문장 비율 — 문장 → 쪽 목록으로 뒤집어 같은 문장이 있는 쌍만 센다
const inv = new Map<string, string[]>();
for (const [k, set] of S) for (const s of set) (inv.get(s) || inv.set(s, []).get(s)!).push(k);
const pair = new Map<string, number>();
for (const ks of inv.values()) if (ks.length > 1 && ks.length < 400) for (let i = 0; i < ks.length; i++) for (let k = i + 1; k < ks.length; k++) { const id = `${ks[i]} ↔ ${ks[k]}`; pair.set(id, (pair.get(id) || 0) + 1); }
let mx = 0;
for (const [id, n] of pair) { const [a, b] = id.split(' ↔ '); const same = n / Math.min(S.get(a)!.size, S.get(b)!.size); mx = Math.max(mx, same); if (same > 0.3) add('같은 문장 30% 초과', `${(same * 100).toFixed(0)}% ${id}`); }
for (const [s, ks] of inv) if (ks.length >= 400) console.log(`참고 — ${ks.length}쪽에 같은 문장: ${s.slice(0, 40)}`); // 전화 문장 같은 것. 미달로 세지 않는다
const fi = new Map<string, string>();
for (const [k, s] of first) { if (fi.has(s)) add('도입 첫 문장 같음', `${k} ↔ ${fi.get(s)}`); fi.set(s, k); }
const stat = (a: number[]) => a.length ? `${Math.min(...a)}~${Math.max(...a)} 평균 ${Math.round(a.reduce((x, y) => x + y, 0) / a.length)}` : '-';
console.log(`글 ${S.size}쪽 · 글자 ${stat(len)} · 키워드 ${stat(kwc)}회 · 쌍 최대 같은 문장 ${(mx * 100).toFixed(0)}%`);
for (const [k, v] of Object.entries(bad)) console.log(`미달 ${k}: ${v.length}건 — 예) ${v.slice(0, 3).join(' / ')}`);
if (!Object.keys(bad).length) console.log('미달 0');
process.exit(Object.keys(bad).length ? 1 : 0);
