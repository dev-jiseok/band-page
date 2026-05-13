#!/bin/bash
# 서버에서 실행하는 초기 세팅 + 배포 스크립트

set -e

echo "=== 1. 시스템 업데이트 ==="
sudo apt update && sudo apt upgrade -y

echo "=== 2. Node.js 20 설치 ==="
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

echo "=== 3. PM2 설치 ==="
sudo npm install -g pm2

echo "=== 4. Nginx 설치 ==="
sudo apt install -y nginx

echo "=== 5. 프로젝트 빌드 ==="
cd ~/band-page
npm install
npm run build

echo "=== 6. PM2로 실행 ==="
pm2 delete band-vote 2>/dev/null || true
pm2 start ecosystem.config.js
pm2 save
pm2 startup systemd -u ubuntu --hp /home/ubuntu | tail -1 | bash

echo "=== 7. Nginx 설정 ==="
sudo tee /etc/nginx/sites-available/band-vote > /dev/null <<'NGINX'
server {
    listen 80;
    server_name _;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
NGINX

sudo ln -sf /etc/nginx/sites-available/band-vote /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t && sudo systemctl restart nginx

echo ""
echo "=== 배포 완료! ==="
echo "http://<서버IP> 로 접속하세요"
