// 지역별 관할 기관 — data/regions.json(공식 자료 확인본: 시·도경찰청·경찰서·운전면허시험장·법원·검찰청). 파일이나 칸이 없으면 그 문장은 쓰지 않는다.
import fs from 'fs';
import path from 'path';

export interface Region { name: string; full: string; kind: string; sido: string; agency: string; agency_full?: string; stations: string[]; license: string[]; court: string; prosecutor: string }
let map: Map<string, Region> | null = null;
export function regionOf(name: string): Region | undefined {
  if (!map) {
    map = new Map();
    const f = path.join(process.cwd(), 'data', 'regions.json');
    if (fs.existsSync(f)) for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).regions as Region[]) map.set(r.name, r);
  }
  return map.get(name);
}
