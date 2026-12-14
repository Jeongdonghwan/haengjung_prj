import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SVC, SVC_ORDER } from '../../../lib/svc';
import { OPEN_PAGES, pagePath, pageEncodedPath } from '../../../lib/data';
import { getQnas, qnaPath } from '../../../lib/qna';
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd, serviceJsonLd } from '../../../lib/jsonld';
import { BRAND, CONTACT, UPDATED, shareMeta } from '../../../lib/site';
import { ADMIN_CASES } from '../../../lib/photos';
import { Actions, CaseCard, CaseNote, IconArrow, JsonLd, PhotoTop } from '../../../components/Common';

export const dynamicParams = false;
export const generateStaticParams = () => SVC_ORDER.map((svc) => ({ svc }));
const key = (v: string) => { try { return decodeURIComponent(v); } catch { return v; } };
const titleOf = (t: string) => (`${t} | ${BRAND}`.length <= 40 && !t.includes(BRAND) ? `${t} | ${BRAND}` : t);

export function generateMetadata({ params }: { params: { svc: string } }): Metadata {
  const k = key(params.svc); const s = SVC[k];
  if (!s) return {};
  const title = titleOf(s.title);
  const url = `/service/${encodeURIComponent(k)}/`;
  return { title, description: s.desc, keywords: [...new Set([BRAND, ...s.words])].join(', '), alternates: { canonical: url }, ...shareMeta(`service-${k}`, `${s.name} - ${BRAND}`, { title, description: s.desc, url }) };
}

export default function ServicePage({ params }: { params: { svc: string } }) {
  const k = key(params.svc); const s = SVC[k];
  if (!s) notFound();
  const pages = OPEN_PAGES.filter((p) => p.service === k);
  const top = pages.filter((p) => p.unit === '일반' || p.unit === '수치').slice(0, 40);
  const local = pages.filter((p) => !!p.place).slice(0, 60);
  const qnas = getQnas().filter((x) => x.service === k).slice(0, 6);
  const shots = k === '면허구제' ? ADMIN_CASES.slice(0, 3) : [];
  const url = `/service/${encodeURIComponent(k)}/`;
  const others = SVC_ORDER.filter((x) => x !== k);
  const list = (top.length ? top : pages.slice(0, 20)).map((p) => ({ name: p.kw, path: pageEncodedPath(p) }));

  return (
    <main>
      <JsonLd data={[
        breadcrumbJsonLd([{ name: '홈', path: '/' }, { name: '구제 안내', path: '/service/' }, { name: s.name, path: url }]),
        serviceJsonLd({ name: s.name, type: s.short, description: s.desc, path: url, area: '대한민국' }),
        faqJsonLd(s.qa),
        itemListJsonLd(list.length ? list : others.map((x) => ({ name: SVC[x].name, path: `/service/${encodeURIComponent(x)}/` }))),
      ]} />
      <PhotoTop className="page-hero">
        <nav className="crumbs" aria-label="경로"><Link href="/" prefetch={false}>홈</Link><span>/</span><Link href="/service/" prefetch={false}>구제 안내</Link><span>/</span><span>{s.short}</span></nav>
        <h1 className="page-title">{s.name}</h1>
        <p className="page-lead">{s.one}을 정리했습니다.</p>
        <Actions />
      </PhotoTop>

      <div className="wrap">
        <section className="answer" data-reveal>
          <h2>{s.name} 한눈에</h2>
          <dl>
            <div><dt>다루는 것</dt><dd>{s.one}</dd></div>
            <div><dt>근거 법령</dt><dd>{s.gear}</dd></div>
            <div><dt>상담</dt><dd>{CONTACT.phone} · {CONTACT.hours}</dd></div>
            <div><dt>결과를 가르는 것</dt><dd>{s.cost}</dd></div>
          </dl>
        </section>
      </div>

      <div className="wrap ray">
        <article className="ray-article">
          {s.body.map((x) => <section key={x.h} data-reveal><h2>{x.h}</h2><p>{x.p}</p></section>)}
        </article>

        {shots.length > 0 && <section className="ray-cases" data-reveal>
          <h2>행정심판 결과 문서</h2>
          <div className="cases cases-3">{shots.map((c) => <CaseCard key={c.id} c={c} kw={s.short} />)}</div>
          <CaseNote />
        </section>}

        <section className="ray-faq" id="faq">
          <h2>{s.name} 자주 묻는 질문</h2>
          <div className="faq">{s.qa.map((f) => <details key={f.q} open data-reveal><summary>{f.q}<i /></summary><p>{f.a}</p></details>)}</div>
        </section>

        <section className="ray-rel">
          <h2>{s.short} 관련 페이지</h2>
          <div className="related">
            {top.length > 0 && <div><h3>주제별</h3><ul>{top.map((p) => <li key={p.slug}><Link href={pagePath(p)} prefetch={false}>{p.kw}<IconArrow /></Link></li>)}</ul></div>}
            {local.length > 0 && <div><h3>지역별</h3><ul>{local.map((p) => <li key={p.slug}><Link href={pagePath(p)} prefetch={false}>{p.kw}<IconArrow /></Link></li>)}</ul></div>}
            <div><h3>함께 보기</h3><ul>
              {qnas.map((x) => <li key={x.slug}><Link href={qnaPath(x)} prefetch={false}>{x.q}<IconArrow /></Link></li>)}
              {others.map((x) => <li key={x}><Link href={`/service/${x}/`} prefetch={false}>{SVC[x].name}<IconArrow /></Link></li>)}
              <li><Link href="/area/" prefetch={false}>지역별 페이지 전체<IconArrow /></Link></li>
            </ul></div>
          </div>
          <p className="x-updated">최종 수정 <time dateTime={UPDATED}>{UPDATED}</time></p>
        </section>
      </div>
    </main>
  );
}
