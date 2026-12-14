"""행정사사무소 슬기 상담 신청 받기 + 어드민 목록 (표준 라이브러리만, 문자 알림 없음).

사이트(정적 파일)와 같은 서버에서 돈다. nginx 가 /api/inquiry 로 시작하는 주소를 127.0.0.1:PORT 로 넘긴다(X-Real-IP 붙여서).
  POST /api/inquiry        {message, phone, website(허니팟)} → DATA 파일에 한 줄(JSON)로 쌓는다
  GET  /api/inquiry/admin  어드민 목록 (Basic 인증: 아이디 admin, 비밀번호 = ADMIN_PW)
설정은 /etc/seulgi-inquiry.env (systemd EnvironmentFile):
  ADMIN_PW=<비밀번호 — 없으면 어드민이 열리지 않는다>   PORT=8321   DATA=/var/lib/seulgi-inquiry/inquiries.jsonl
자체 점검: python3 inquiry.py --test
"""
import base64, hmac, html, json, os, re, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MAX_BYTES = 600
PER_IP, WINDOW = 3, 600   # IP 하나당 10분에 3건
_hits = {}                # ponytail: 메모리 카운터 — 재시작하면 초기화, 스팸이 심해지면 nginx limit_req 로
DATA = lambda: os.environ.get('DATA', '/var/lib/seulgi-inquiry/inquiries.jsonl')
KEEP_DAYS = 365           # 개인정보 안내: 상담 완료 후 1년 보관 → 목록을 볼 때 1년 지난 줄은 지운다


def check(body):
    """입력 검사. 문제 있으면 오류 문구, 없으면 None."""
    msg = str(body.get('message', '')).strip()
    phone = re.sub(r'\D', '', str(body.get('phone', '')))
    if not msg: return '문의 내용 없음'
    if len(msg.encode('utf-8')) > MAX_BYTES: return '문의 내용이 너무 김'
    if not re.fullmatch(r'01[016789]\d{7,8}', phone): return '휴대폰 번호 형식'
    return None


def limited(ip, now=None):
    now = now or time.time()
    recent = [t for t in _hits.get(ip, []) if now - t < WINDOW]
    _hits[ip] = recent if len(recent) >= PER_IP else recent + [now]
    return len(recent) >= PER_IP


def save(body, ip, now=None):
    p = re.sub(r'\D', '', str(body['phone']))
    row = {'t': time.strftime('%Y-%m-%d %H:%M', time.localtime(now)), 'phone': f'{p[:3]}-{p[3:-4]}-{p[-4:]}', 'message': str(body['message']).strip(), 'ip': ip}
    os.makedirs(os.path.dirname(DATA()) or '.', exist_ok=True)
    with open(DATA(), 'a', encoding='utf-8') as f:
        f.write(json.dumps(row, ensure_ascii=False) + '\n')


def rows(today=None):
    """저장된 문의(최신 먼저). 보관 기간이 지난 줄은 파일에서도 지운다."""
    try: lines = [json.loads(x) for x in open(DATA(), encoding='utf-8') if x.strip()]
    except FileNotFoundError: return []
    cut = time.strftime('%Y-%m-%d', time.localtime((today or time.time()) - KEEP_DAYS * 86400))
    keep = [r for r in lines if r['t'][:10] >= cut]
    if len(keep) != len(lines):
        with open(DATA(), 'w', encoding='utf-8') as f:
            f.writelines(json.dumps(r, ensure_ascii=False) + '\n' for r in keep)
    return keep[::-1]


def authed(header):
    pw = os.environ.get('ADMIN_PW', '')
    try: user, _, got = base64.b64decode((header or '').split(' ', 1)[1]).decode().partition(':')
    except Exception: return False
    return bool(pw) and user == 'admin' and hmac.compare_digest(got, pw)


def page(rs):
    e = html.escape
    body = ''.join(f"<tr><td>{e(r['t'])}</td><td><a href='tel:{e(r['phone'])}'>{e(r['phone'])}</a></td><td>{e(r['message'])}</td></tr>" for r in rs)
    return ("<!doctype html><html lang=ko><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><meta name=robots content=noindex><title>상담 신청 목록</title>"
            "<style>body{font:15px/1.6 system-ui,sans-serif;margin:24px;color:#0d1b36}table{border-collapse:collapse;width:100%}td,th{border-bottom:1px solid #e5e9f0;padding:10px;text-align:left;vertical-align:top}th{background:#0d1b36;color:#fff}td:first-child,td:nth-child(2){white-space:nowrap}</style>"
            f"<h1>상담 신청 {len(rs)}건</h1><table><tr><th>접수</th><th>연락처</th><th>내용</th></tr>{body}</table>")


class H(BaseHTTPRequestHandler):
    def _out(self, code, data, ctype='application/json; charset=utf-8', extra=()):
        data = data if isinstance(data, bytes) else json.dumps(data, ensure_ascii=False).encode()
        self.send_response(code)
        for k, v in (('Content-Type', ctype), ('Content-Length', str(len(data))), ('Cache-Control', 'no-store'), *extra): self.send_header(k, v)
        self.end_headers(); self.wfile.write(data)

    def do_GET(self):
        if self.path.split('?')[0].rstrip('/') != '/api/inquiry/admin': return self._out(404, {'ok': False})
        if not authed(self.headers.get('Authorization')):
            return self._out(401, {'ok': False}, extra=(('WWW-Authenticate', 'Basic realm="admin"'),))
        self._out(200, page(rows()).encode(), 'text/html; charset=utf-8')

    def do_POST(self):
        if self.path.split('?')[0] != '/api/inquiry': return self._out(404, {'ok': False})
        try:
            n = int(self.headers.get('Content-Length') or 0)
            body = json.loads(self.rfile.read(n).decode('utf-8')) if 0 < n <= 4000 else None
        except Exception: body = None
        if not isinstance(body, dict): return self._out(400, {'ok': False})
        if body.get('website'): return self._out(200, {'ok': True})   # 허니팟: 받은 척만
        if check(body): return self._out(400, {'ok': False, 'error': check(body)})
        ip = self.headers.get('X-Real-IP') or self.client_address[0]
        if limited(ip): return self._out(429, {'ok': False})
        save(body, ip)
        self._out(200, {'ok': True})

    def log_message(self, *a): pass


def test():
    import tempfile
    os.environ['DATA'] = os.path.join(tempfile.mkdtemp(), 'q.jsonl'); os.environ['ADMIN_PW'] = 'pw'
    assert check({'message': '', 'phone': '01012345678'}) and check({'message': 'a', 'phone': '0212345678'}) and check({'message': '가' * 300, 'phone': '01012345678'})
    assert check({'message': '면허취소', 'phone': '010-1234-5678'}) is None
    save({'message': '옛 문의', 'phone': '01011112222'}, '1.1.1.1', now=time.time() - 400 * 86400)
    save({'message': '<b>면허취소</b>', 'phone': '010-1234-5678'}, '1.1.1.1')
    rs = rows(); assert len(rs) == 1 and rs[0]['phone'] == '010-1234-5678', rs          # 1년 지난 줄은 지워진다
    assert '&lt;b&gt;' in page(rs) and '<b>면' not in page(rs)
    ok = 'Basic ' + base64.b64encode(b'admin:pw').decode()
    assert authed(ok) and not authed('Basic ' + base64.b64encode(b'admin:x').decode()) and not authed(None)
    os.environ['ADMIN_PW'] = ''; assert not authed('Basic ' + base64.b64encode(b'admin:').decode())   # 비밀번호 미설정이면 닫힘
    assert [limited('9.9.9.9', 100.0) for _ in range(4)] == [False, False, False, True]
    print('ok')


if __name__ == '__main__':
    if '--test' in sys.argv: test(); sys.exit()
    ThreadingHTTPServer((os.environ.get('HOST', '127.0.0.1'), int(os.environ.get('PORT', 8321))), H).serve_forever()
