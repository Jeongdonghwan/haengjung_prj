// 사진 — 원 사이트 seulgi24.co.kr 의 구제 결과 문서(개인정보 흐림 처리)와 카카오톡 후기 캡처. 업체 허락(PLAN.md). 문구도 원 사이트 값 그대로.
// 행정사가 맡는 것은 면허 처분(행정심판)이라, 키워드 페이지에는 행정심판 결과 문서(c14~c21)만 싣는다. 형사 결과 문서는 원 사이트와 같이 메인 '구제 사례'에만 둔다.
export interface Case { id: string; file: string; w: number; h: number; category: string; stamp: string; situation: string; strategy: string; outcome: string; admin: boolean }
const C = (n: number, w: number, h: number, category: string, stamp: string, situation: string, strategy: string, outcome: string): Case =>
  ({ id: `c${String(n).padStart(2, '0')}`, file: `case/case-${String(n).padStart(2, '0')}.webp`, w, h, category, stamp, situation, strategy, outcome, admin: n >= 14 });
export const CASES: Case[] = [
  C(14, 901, 1125, '면허취소', '정지 110일', '음주운전 면허취소 처분', '생계 필요성·정상 참작 행정심판', '면허취소 → 정지 110일'),
  C(15, 883, 1125, '행정심판', '정지 110일', '음주운전 면허취소 처분', '생계·정상참작 사유 구조화', '면허취소 → 정지 110일'),
  C(16, 817, 1125, '행정심판', '정지 110일', '음주운전 면허취소', '운전 필요성·재발방지 소명', '면허취소 → 정지 110일'),
  C(17, 797, 1125, '행정심판', '정지 110일', '음주운전 면허취소 처분', '생활 사정 종합 소명', '면허취소 → 정지 110일'),
  C(18, 817, 1125, '행정심판', '정지 110일', '음주운전 면허취소', '정상참작 사유 구조화 청구', '면허취소 → 정지 110일'),
  C(19, 898, 1125, '행정심판', '정지 110일', '음주운전 면허취소 처분', '생계형 운전 필요성 입증', '면허취소 → 정지 110일'),
  C(20, 879, 1125, '직업운전자', '정지 110일', '대형·구난차 면허 취소 처분', '직업상 운전 필수성 입증', '면허취소 → 정지 110일'),
  C(21, 882, 1125, '행정심판', '정지 110일', '음주운전 면허취소', '재발방지·생활 사정 소명', '면허취소 → 정지 110일'),
  C(0, 769, 1080, '고농도 음주', '기소유예', '혈중알코올농도 0.134% 측정', '단속 경위·생활 사정 적극 소명', '불기소 — 기소유예'),
  C(2, 767, 1125, '초범 음주', '기소유예', '초범 음주운전 적발', '반성·재발방지 계획 소명', '불기소 — 기소유예'),
  C(4, 864, 1398, '낮은 수치', '무혐의', '혈중알코올농도 0.045% 측정', '측정 신빙성·증거 다툼', '혐의없음 (증거불충분)'),
  C(8, 948, 1127, '정상 참작', '벌금형', '음주운전 사건', '양형 자료·정상 참작 소명', '벌금 500만원 (약식)'),
  C(10, 781, 1126, '재범 위험', '선고유예', '음주 전력 있는 재범 우려', '생활·양형 자료 체계화', '선고유예'),
  C(11, 818, 1125, '주차 이동', '선고유예', '노상 주차 목적 단거리 운전', '경위·정상 참작 소명', '선고유예'),
];
export const ADMIN_CASES = CASES.filter((c) => c.admin);
export const CASE_NOTE = '실제 사례 기반이며, 개인정보 보호를 위해 문서는 흐림 처리했습니다. 결과는 사건별로 다르고 보장하지 않습니다.';

export const REVIEWS = [
  { file: 'review/review-00.webp', w: 540, h: 1320, author: '면허 구제 · 일부인용', tag: '행정심판' },
  { file: 'review/review-03.webp', w: 560, h: 922, author: '일부인용', tag: '행정심판' },
  { file: 'review/review-04.webp', w: 560, h: 916, author: '행정심판 진행', tag: '재범 사건' },
  { file: 'review/review-02.webp', w: 374, h: 477, author: '면허 구제', tag: '재범 0.233' },
  { file: 'review/review-01.webp', w: 560, h: 803, author: '벌금 800만원', tag: '재범 · 대물 0.057' },
  { file: 'review/review-05.webp', w: 506, h: 1125, author: '기소유예', tag: '음주운전' },
  { file: 'review/review-06.webp', w: 560, h: 1244, author: '기소유예', tag: '음주운전' },
];

// 키워드 페이지에 싣는 결과 문서 2장 — 슬러그 해시로 고른다
export const pickCases = (seed: string, n = 2) => {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  return Array.from({ length: n }, (_, i) => ADMIN_CASES[(h + i) % ADMIN_CASES.length]);
};
