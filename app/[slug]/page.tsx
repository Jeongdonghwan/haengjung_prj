import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { OPEN_PAGES, getPage, pagePath, pageEncodedPath, cityPath, cityEncodedPath, related, openCities } from '../../lib/data';
import { ray, SVC, SVC_ORDER } from '../../lib/compose';
import { BANDS, BAN_ROWS } from '../../lib/svc';
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd, serviceJsonLd, webPageJsonLd } from '../../lib/jsonld';
import { BRAND, OFFICE, UPDATED, shareMeta } from '../../lib/site';
import { pickCases } from '../../lib/photos';
import { Actions, CaseCard, CaseNote, IconArrow, Inquiry, JsonLd, PhotoTop } from '../../components/Common';

export const dynamicParams = false;

// 순차 오픈: OPEN_WAVE 이하이고 글이 있는 페이지만 생성. 0쪽이면 정적 export 가 빈 목록을 거부하므로 자리표시 1개 → notFound
export function generateStaticParams() {
  return OPEN_PAGES.length ? OPEN_PAGES.map((p) => ({ slug: p.slug })) : [{ slug: '_none' }];
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = getPage(params.slug);
  if (!p) return {};
  const r = ray(p);
  const url = pageEncodedPath(p);
  return {
    title: r.title,
    description: r.description,
    keywords: [BRAND, p.kw, p.raw, r.svc.short, ...r.svc.words.slice(0, 3), p.place].filter((x, i, a) => x && a.indexOf(x) === i).join(', '),
    alternates: { canonical: url },
    ...shareMeta(p.slug, `${p.kw} - ${BRAND}`, { title: r.title, description: r.description, url }),
  };
}

// 레이 구조(composer-patterns §5-4·§5-7): 분류 줄 → h1(키워드+수식어) → 설명 → 핵심 요약 → 번호 절 7~8개(한 문단) → 기준표 → 결과 문서 → FAQ → 관련 링크 → 최종 수정
export default function KeywordPage({ params }: { params: { slug: string } }) {
  const p = getPage(params.slug);
  if (!p) notFound();
  const r = ray(p);
  const rel = related(p);
  const path = pageEncodedPath(p);
  const shots = pickCases(p.slug);
  const heads = p.place ? [`${p.place} 다른 주제`, `${p.sido} 다른 지역`, '넓은 지역에서 보기'] : p.unit === '수치' ? ['가까운 수치', '수치·단속 주제', '지역별 음주운전 수치'] : ['같은 주제', '다른 주제', '함께 찾는 페이지'];
  const groups = [rel.samePlace.slice(0, 5), rel.sameCity.slice(0, 5), rel.otherCities.slice(0, 4)].map((items, i) => ({ h: heads[i], items })).filter((g) => g.items.length);
  const relList = groups.flatMap((g) => g.items).map((x) => ({ name: x.kw, path: pageEncodedPath(x) }));
  // 경로(composer-patterns §5-8, 2026-12-15): 지역 쪽은 홈 › 시·도 › 시 › 키워드 — 계층을 건너뛰지 않고 '지역' 칸을 두지 않는다. 지역 없는 쪽은 홈 › 주제 › 키워드
  const up = p.city && p.sido && p.sido !== p.city && openCities().includes(p.sido) ? p.sido : '';
  const crumbs = p.city
    ? [...(up ? [{ name: `${up} 음주운전`, label: up, path: cityEncodedPath(up), href: cityPath(up) }] : []), { name: `${p.city} 음주운전`, label: p.city, path: cityEncodedPath(p.city), href: cityPath(p.city) }]
    : [{ name: r.svc.name, label: r.svc.name, path: `/service/${encodeURIComponent(p.service)}/`, href: `/service/${p.service}/` }];
  // 소제목 실험(build_pages.py h2): 'q' 묶음은 고정 소제목에도 키워드를 넣지 않는다
  const kwH = p.h2 === 'q' ? '' : `${p.kw} `;

  return (
    <main>
      <JsonLd
        data={[
          breadcrumbJsonLd([{ name: '홈', path: '/' }, ...crumbs, { name: p.kw, path }]),
          webPageJsonLd({ name: r.title, description: r.description, path, author: true }),
          serviceJsonLd({ name: p.kw, type: r.svc.name, description: r.description, path, area: p.place || '대한민국' }),
          faqJsonLd(r.faq),
          itemListJsonLd(relList.length ? relList : SVC_ORDER.map((k) => ({ name: SVC[k].name, path: `/service/${encodeURIComponent(k)}/` }))),
        ]}
      />

      <PhotoTop className="hero" alt={`${p.kw} 상담 - ${BRAND}`}>
        <nav className="crumbs" aria-label="경로">
          <Link href="/" prefetch={false}>홈</Link>{crumbs.map((c) => <span key={c.href} className="crumb"><span>/</span><Link href={c.href} prefetch={false}>{c.label}</Link></span>)}
        </nav>
        <p className="eye">{r.cat}</p>
        <h1 className="ray-h1"><span>{p.kw}</span>{r.h1sub && <>{' '}<span className="hero-sub">{r.h1sub}</span></>}</h1>
        <p className="hero-lead">{r.lead}</p>
        <Actions />
      </PhotoTop>

      <div className="wrap">
        <section className="answer" data-reveal>
          <h2>{kwH}핵심 요약</h2>
          <p>{r.summary}</p>
          <dl>{r.facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        </section>
      </div>

      <div className="wrap ray">
        <article className="ray-article">
          {r.sections.map((x) => (
            <section key={x.h} data-reveal>
              <h2>{x.h}</h2>
              <p>{x.p}</p>
            </section>
          ))}
        </article>

        <section className="ray-table" data-reveal>
          <h2>혈중알코올농도별 처분 기준표</h2>
          <div className="tbl"><table>
            <caption>초범이고 사고가 없는 경우의 기준 (도로교통법 제148조의2, 시행규칙 별표 28)</caption>
            <thead><tr><th scope="col">혈중알코올농도</th><th scope="col">면허 처분</th><th scope="col">형사처벌 범위</th><th scope="col">결격기간</th></tr></thead>
            <tbody>{BANDS.map((b) => <tr key={b.range} className={p.bac != null && p.bac >= b.lo && p.bac < b.hi ? 'on' : undefined}><th scope="row">{b.range}</th><td>{b.lic}</td><td>{b.crime}</td><td>{b.ban}</td></tr>)}</tbody>
          </table></div>
          <div className="tbl"><table>
            <caption>면허를 다시 딸 수 없는 결격기간 (도로교통법 제82조)</caption>
            <thead><tr><th scope="col">취소 사유</th><th scope="col">결격기간</th></tr></thead>
            <tbody>{BAN_ROWS.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
          </table></div>
        </section>

        <section className="ray-cases" data-reveal>
          <h2>행정심판 결과 문서</h2>
          <div className="cases cases-2">{shots.map((c) => <CaseCard key={c.id} c={c} kw={p.kw} />)}</div>
          <CaseNote />
        </section>

        <section className="ray-faq" id="faq">
          <h2>{kwH}자주 묻는 질문</h2>
          <div className="faq">
            {r.faq.map((f) => <details key={f.q} open data-reveal><summary>{f.q}<i /></summary><p>{f.a}</p></details>)}
          </div>
        </section>

        <section className="ray-rel">
          <h2>{kwH}관련 안내</h2>
          <div className="related">
            {groups.map((g) => <div key={g.h}><h3>{g.h}</h3><ul>{g.items.map((x) => <li key={x.slug}><Link href={pagePath(x)} prefetch={false}>{x.kw}<IconArrow /></Link></li>)}</ul></div>)}
            <div><h3>구제 안내</h3><ul>
              {SVC_ORDER.map((k) => <li key={k}><Link href={`/service/${k}/`} prefetch={false}>{SVC[k].name}<IconArrow /></Link></li>)}
            </ul></div>
            <div><h3>함께 보기</h3><ul>
              {p.city && <li><Link href={cityPath(p.city)} prefetch={false}>{p.city} 페이지 전체<IconArrow /></Link></li>}
              <li><Link href="/qna/" prefetch={false}>자주 묻는 질문<IconArrow /></Link></li>
              <li><Link href="/about/" prefetch={false}>{BRAND} 소개<IconArrow /></Link></li>
            </ul></div>
          </div>
          <p className="x-updated">작성·검토 <Link href="/about/" prefetch={false}>대표 행정사 {OFFICE.ceo}</Link> · 최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></p>
        </section>
      </div>

      <section className="closing">
        <div className="wrap closing-in" data-reveal>
          <div>
            <h2>{p.place ? `${p.place} ` : ''}면허 구제 상담 신청</h2>
            <p>처분 통지서를 받은 날짜와 측정 수치를 알려 주세요. 이의신청과 행정심판 가운데 남은 기한 안에 할 수 있는 절차부터 확인합니다.</p>
            <Actions />
          </div>
          <Inquiry />
        </div>
      </section>
    </main>
  );
}
