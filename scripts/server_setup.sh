#!/usr/bin/env bash
# 172.237.20.244 에서 한 번 실행 — 슬기(seulg-i24.co.kr) 정적 사이트 + 상담 신청 받기. 여러 번 돌려도 된다.
#   curl -fsSL https://raw.githubusercontent.com/Jeongdonghwan/haengjung_prj/main/scripts/server_setup.sh | bash
# 1) deploy 브랜치 받기 + 매시 갱신 cron  2) 상담 신청 서버(server/inquiry.py, 127.0.0.1:8321, 저장만·문자 없음)
# 3) nginx(www → 주소 하나로, /api/inquiry 넘김)  4) DNS 가 이 서버를 가리키면 HTTPS(certbot), 아니면 건너뛰고 안내
set -euo pipefail
D=seulg-i24.co.kr; DIR=/var/www/seulgi; REPO=https://github.com/Jeongdonghwan/haengjung_prj.git; PORT=8321
IP=172.237.20.244

# 1. 사이트 파일
if [ -d "$DIR/.git" ]; then cd "$DIR" && git fetch -q origin deploy && git reset -q --hard origin/deploy
else git clone -q -b deploy --single-branch "$REPO" "$DIR"; fi
echo "사이트: $(ls "$DIR" | wc -l)개 항목, 키워드 쪽 $(find "$DIR" -maxdepth 2 -name index.html | wc -l)"
( crontab -l 2>/dev/null | grep -v "$DIR" ; echo "7 * * * * cd $DIR && git fetch -q origin deploy && git reset -q --hard origin/deploy" ) | crontab -

# 2. 상담 신청 서버
ss -tlnp | grep -q ":$PORT " && ! systemctl is-active -q seulgi-inquiry && { echo "!! 포트 $PORT 를 다른 프로그램이 씀 — 중단"; exit 1; }
mkdir -p /opt/seulgi-inquiry /var/lib/seulgi-inquiry
curl -fsSL https://raw.githubusercontent.com/Jeongdonghwan/haengjung_prj/main/server/inquiry.py -o /opt/seulgi-inquiry/inquiry.py
python3 /opt/seulgi-inquiry/inquiry.py --test
if [ ! -f /etc/seulgi-inquiry.env ]; then
  PW=$(openssl rand -hex 8)
  printf 'ADMIN_PW=%s\nPORT=%s\nDATA=/var/lib/seulgi-inquiry/inquiries.jsonl\n' "$PW" "$PORT" > /etc/seulgi-inquiry.env
  chmod 600 /etc/seulgi-inquiry.env
  echo "어드민 비밀번호(아이디 admin): $PW  — 한 번만 보여 줍니다. 다시 보려면: cat /etc/seulgi-inquiry.env"
fi
cat > /etc/systemd/system/seulgi-inquiry.service <<EOF
[Unit]
Description=seulgi inquiry (127.0.0.1:$PORT)
After=network.target
[Service]
EnvironmentFile=/etc/seulgi-inquiry.env
ExecStart=/usr/bin/python3 /opt/seulgi-inquiry/inquiry.py
Restart=always
RestartSec=3
[Install]
WantedBy=multi-user.target
EOF
systemctl daemon-reload && systemctl enable -q --now seulgi-inquiry && systemctl restart seulgi-inquiry

# 3. nginx — certbot 이 이미 고친 설정은 덮어쓰지 않는다
CONF=/etc/nginx/sites-available/seulgi
if ! grep -q "managed by Certbot" "$CONF" 2>/dev/null; then
cat > "$CONF" <<EOF
server {
    listen 80;
    server_name $D www.$D;
    root $DIR;
    if (\$host = www.$D) { return 301 http://$D\$request_uri; }
    location ^~ /api/inquiry {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        client_max_body_size 64k;
    }
    location ~ /\.git { deny all; }
    location / { try_files \$uri \$uri/ \$uri.html =404; }
    error_page 404 /404.html;
}
EOF
fi
ln -sf "$CONF" /etc/nginx/sites-enabled/seulgi
nginx -t && systemctl reload nginx

# 4. HTTPS — DNS 가 이 서버를 가리킬 때만
if [ "$(dig +short $D | tail -1)" = "$IP" ] && [ "$(dig +short www.$D | tail -1)" = "$IP" ]; then
  certbot --nginx -d "$D" -d "www.$D" --redirect -n --agree-tos --register-unsafely-without-email || echo "!! certbot 실패 — 위 메시지 확인"
  sed -i "s#return 301 http://$D#return 301 https://$D#" "$CONF"; nginx -t && systemctl reload nginx
else
  echo "DNS 가 아직 $IP 를 가리키지 않음 ($D → $(dig +short $D | tail -1), www → $(dig +short www.$D | tail -1)). A 레코드를 넣은 뒤 이 명령을 다시 실행하면 HTTPS 까지 붙습니다."
fi

# 확인
curl -s -o /dev/null -w "메인(로컬) %{http_code}\n" -H "Host: $D" http://127.0.0.1/
curl -s -X POST -H "Host: $D" -H 'Content-Type: application/json' -d '{"message":"test","phone":"123"}' http://127.0.0.1/api/inquiry; echo
