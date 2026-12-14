// 한 쪽의 조립 결과를 글자로 본다 — npx tsx scripts/x_show.ts <slug>
import { getPage } from '../lib/data';
import { ray } from '../lib/compose';
for (const s of process.argv.slice(2)) { const p = getPage(s); if (!p) { console.log('없음', s); continue; } const r = ray(p);
  console.log(`\n#### ${r.title} (${r.title.length}) [${p.mode || 'written'}]\nD(${r.description.length}) ${r.description}\ncat ${r.cat}\nLEAD ${r.lead}\nSUM ${r.summary}`); r.sections.forEach((x) => console.log(`## ${x.h}\n${x.p}`)); r.faq.forEach((f) => console.log(`Q ${f.q}\n  ${f.a}`)); }
