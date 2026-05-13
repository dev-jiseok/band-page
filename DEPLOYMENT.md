# 밴드 페이지 앱 — 배포/운영 전체 정리

## 1. 서버 정보

- **클라우드**: Oracle Cloud (Always Free Tier)
- **인스턴스**: `band-page`
- **Shape**: `VM.Standard.E2.1.Micro` (1 OCPU, 1GB RAM)
- **OS**: Ubuntu 22.04.5 LTS
- **공용 IP**: `168.110.121.73`
- **접속 URL**: `http://168.110.121.73`
- **SSH 키 파일**: `~/Downloads/ssh-key-2026-04-22.key`

### SSH 접속

```bash
ssh -i ~/Downloads/ssh-key-2026-04-22.key ubuntu@168.110.121.73
```

## 2. 서버에 설치된 소프트웨어

| 소프트웨어 | 버전 | 용도 |
|-----------|------|------|
| Node.js | v20.20.2 | Next.js 런타임 |
| npm | 10.8.2 | 패키지 매니저 |
| PM2 | 6.0.14 | 프로세스 매니저 (자동 재시작) |
| Nginx | 1.18.0 | 리버스 프록시 (80 → 3000) |
| SQLite | better-sqlite3 | 데이터베이스 (파일 기반) |

## 3. 프로젝트 기술 스택

- **프레임워크**: Next.js 16.2.4 (App Router) + TypeScript
- **CSS**: Tailwind CSS v4
- **DB**: SQLite (better-sqlite3) — `/home/ubuntu/band-page/data/band.db`
- **세션**: iron-session (쿠키 기반, HttpOnly, 30일 유지, bandId/bandSlug/bandName 포함)
- **비밀번호 해시**: bcryptjs
- **세션 시크릿**: `band-vote-secret-key-change-in-production-32chars!!` (src/lib/session.ts에 하드코딩)
- **멀티 밴드**: 모든 데이터 테이블에 bandId FK, 쿼리마다 bandId 필터

## 4. 서버 디렉토리 구조

```
/home/ubuntu/band-page/
├── src/                    # 소스 코드
│   ├── app/                # Next.js App Router 페이지 + API
│   │   ├── api/auth/       # 로그인/가입/로그아웃/me
│   │   ├── api/songs/      # 곡 CRUD, 투표, 댓글, 라운드 이동, 합주곡 확정
│   │   ├── api/rounds/     # 라운드(합주 연습기간) CRUD
│   │   ├── api/schedule/   # 합주 날짜 투표 (GET/POST/PATCH)
│   │   ├── api/calendar/   # 캘린더 이벤트 (GET/POST)
│   │   ├── api/calendar/[id]/ # 캘린더 이벤트 삭제 (DELETE)
│   │   ├── api/logs/       # 활동 로그 조회 (GET, admin 전용, bandId 필터)
│   │   ├── api/bands/      # 밴드 목록 조회 (공개, 회원가입용)
│   │   ├── api/admin/      # 슈퍼 admin 전용 API
│   │   │   ├── bands/      # 밴드 CRUD
│   │   │   ├── users/      # 유저 관리 (권한, 밴드 이동, 삭제)
│   │   │   └── switch-band/ # 밴드 전환 (세션 변경)
│   │   ├── components/     # 공통 컴포넌트
│   │   ├── admin/          # 슈퍼 admin 대시보드 (밴드 관리, 유저 관리)
│   │   ├── login/          # 로그인 페이지
│   │   ├── signup/         # 회원가입 페이지 (밴드 목록 DB에서 동적 로딩)
│   │   ├── schedule/       # 일정 페이지 (캘린더 + 투표 + 이벤트)
│   │   ├── logs/           # 활동 로그 페이지 (admin 전용)
│   │   ├── songs/[id]/     # 곡 상세 페이지
│   │   └── songs/new/      # 곡 제안 페이지
│   └── lib/                # DB, 세션, 유틸리티, 로그
├── data/
│   └── band.db             # SQLite DB 파일 (핵심 데이터)
├── ecosystem.config.js     # PM2 설정
├── deploy.sh               # 초기 배포 스크립트
├── package.json
└── .next/                  # 빌드 결과물
```

## 5. 오라클 클라우드 설정

### 보안 목록 (수신 규칙)

인스턴스 → 기본 VNIC → 서브넷 → 보안 목록 → 기본 보안 목록에서:

| 소스 CIDR | 프로토콜 | 포트 | 설명 |
|-----------|---------|------|------|
| 0.0.0.0/0 | TCP | 22 | SSH (기본) |
| 0.0.0.0/0 | TCP | 80 | HTTP (직접 추가) |

### 서버 iptables 방화벽

```
1  ACCEPT  all  -- state RELATED,ESTABLISHED
2  ACCEPT  icmp
3  ACCEPT  all  -- (loopback)
4  ACCEPT  tcp  -- dpt:22 (SSH)
5  ACCEPT  tcp  -- dpt:80 (HTTP) ← 수동 추가
6  REJECT  all  -- (나머지 차단)
```

**순서가 중요!** 80 포트 규칙이 REJECT(6번) 위에 있어야 함.

## 6. Nginx 설정

파일: `/etc/nginx/sites-available/band-vote`

```nginx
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
```

심볼릭 링크: `/etc/nginx/sites-enabled/band-vote`
기본 설정(`/etc/nginx/sites-enabled/default`)은 삭제됨.

## 7. PM2 설정

파일: `/home/ubuntu/band-page/ecosystem.config.js`

```js
module.exports = {
  apps: [
    {
      name: "band-vote",
      script: "node_modules/.bin/next",
      args: "start -p 3000",
      cwd: "/home/ubuntu/band-page",
      env: {
        NODE_ENV: "production",
      },
    },
  ],
};
```

- PM2 systemd 서비스 등록됨 → 서버 재부팅 시 자동 시작
- 서비스 파일: `/etc/systemd/system/pm2-ubuntu.service`

## 8. 스왑 메모리

1GB RAM이라 빌드 시 메모리 부족 → 2GB 스왑 설정됨.

```
/swapfile none swap sw 0 0  (in /etc/fstab)
```

## 9. DB 스키마

```sql
CREATE TABLE bands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  createdAt TEXT DEFAULT (datetime('now'))
);

CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  isAdmin INTEGER DEFAULT 0,
  isSuperAdmin INTEGER DEFAULT 0,
  bandId INTEGER REFERENCES bands(id),
  createdAt TEXT DEFAULT (datetime('now'))
);

CREATE TABLE rounds (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  startDate TEXT NOT NULL,
  endDate TEXT NOT NULL,
  bandId INTEGER NOT NULL REFERENCES bands(id),
  createdBy INTEGER NOT NULL REFERENCES users(id),
  createdAt TEXT DEFAULT (datetime('now'))
);

CREATE TABLE songs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  session TEXT NOT NULL,
  difficulty INTEGER NOT NULL CHECK(difficulty BETWEEN 1 AND 5),
  youtubeUrl TEXT,
  memo TEXT,
  authorId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bandId INTEGER NOT NULL REFERENCES bands(id),
  roundId INTEGER REFERENCES rounds(id),
  picked INTEGER DEFAULT 0,
  createdAt TEXT DEFAULT (datetime('now'))
);

CREATE TABLE votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  value TEXT NOT NULL CHECK(value IN ('O', 'X')),
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  songId INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  createdAt TEXT DEFAULT (datetime('now')),
  UNIQUE(userId, songId)
);

CREATE TABLE comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  body TEXT NOT NULL,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  songId INTEGER NOT NULL REFERENCES songs(id) ON DELETE CASCADE,
  createdAt TEXT DEFAULT (datetime('now'))
);

CREATE TABLE schedule_votes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  value TEXT NOT NULL CHECK(value IN ('O', 'X')),
  timeSlot TEXT DEFAULT '',
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bandId INTEGER NOT NULL REFERENCES bands(id),
  createdAt TEXT DEFAULT (datetime('now')),
  UNIQUE(date, userId)
);

CREATE TABLE calendar_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  date TEXT NOT NULL,
  title TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'memo',
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  bandId INTEGER NOT NULL REFERENCES bands(id),
  createdAt TEXT DEFAULT (datetime('now'))
);

CREATE TABLE activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL,
  detail TEXT,
  bandId INTEGER REFERENCES bands(id),
  createdAt TEXT DEFAULT (datetime('now'))
);
```

### 밴드 목록

| ID | slug | name |
|----|------|------|
| 1 | jpop-band | JPOP 밴드 |
| 2 | cupix-band | Cupix 밴드 |

### 활동 로그 action 값

| action | 설명 | detail 예시 |
|--------|------|------------|
| login | 로그인 | — |
| song_create | 곡 제안 | `곡명 - 아티스트` |
| song_delete | 곡 삭제 | `곡명 - 아티스트` |
| song_move | 곡 라운드 이동 | `곡명 → 라운드명` |
| song_pick | 합주곡 확정/해제 | `곡명 - 아티스트 (확정)` |
| vote_create | 곡 투표 | `곡명 (O)` |
| vote_change | 투표 변경 | `곡명 (O→X)` |
| vote_remove | 투표 취소 | `곡명 (X 취소)` |
| comment_create | 댓글 작성 | `곡명: 댓글내용 앞50자` |
| comment_delete | 댓글 삭제 | `댓글내용 앞50자` |
| round_create | 라운드 생성 | `라운드명` |
| round_delete | 라운드 삭제 | `라운드명` |
| schedule_vote_create | 일정 투표 | `2026-05-03 (O)` |
| schedule_vote_change | 일정 투표 변경 | `2026-05-03 (O→X)` |
| schedule_vote_remove | 일정 투표 취소 | `2026-05-03 (X 취소)` |
| calendar_event_create | 캘린더 이벤트 추가 | `2026-05-03 [rehearsal] 합주 14시` |
| calendar_event_delete | 캘린더 이벤트 삭제 | `2026-05-03 [memo] 메모내용` |

## 10. 현재 유저 목록 (jpop-band)

| ID | username | name | isAdmin | isSuperAdmin | bandId |
|----|----------|------|---------|--------------|--------|
| 1 | dasoo426 | 이지석 | 0 | 0 | 1 |
| 2 | admin | admin | 1 | 1 | 1 |
| 3 | dk8660 | 김대한 | 0 | 0 | 1 |
| 4 | aaa111 | 조영훈 | 0 | 0 | 1 |
| 5 | yxnzixn | 한윤진 | 0 | 0 | 1 |
| 6 | Iwanthome._.0744 | 정연지 | 0 | 0 | 1 |
| 8 | Nyanyanya | 우다현 | 0 | 0 | 1 |

- **isAdmin**: 밴드 내 관리자 (로그 조회, 곡 이동/픽, 라운드 관리 등)
- **isSuperAdmin**: 전체 앱 관리자 (밴드 CRUD, 유저 관리, 밴드 전환, 관리 대시보드 접근)
- admin 계정에 isAdmin + isSuperAdmin 모두 자동 부여됨 (DB 마이그레이션)
- cupix-band (bandId=2)에는 아직 유저 없음 — 회원가입 시 밴드 선택 가능
- 권한 변경은 관리자 대시보드(/admin)에서 가능 (DB 직접 조작 불필요)

## 11. 자주 쓰는 운영 명령어

### 코드 업로드 (Mac → 서버)

```bash
rsync -avz -e "ssh -i ~/Downloads/ssh-key-2026-04-22.key" \
  --exclude node_modules --exclude .next --exclude data --exclude .git \
  /Users/ethanlee/Documents/band-page/ ubuntu@168.110.121.73:~/band-page/
```

### 서버에서 빌드 + 재시작

```bash
ssh -i ~/Downloads/ssh-key-2026-04-22.key ubuntu@168.110.121.73
cd ~/band-page
npm run build
pm2 restart band-vote
```

### PM2 관련

```bash
pm2 status                    # 프로세스 상태
pm2 logs band-vote            # 실시간 로그
pm2 logs band-vote --lines 50 # 최근 50줄
pm2 restart band-vote         # 재시작
pm2 stop band-vote            # 중지
pm2 delete band-vote          # 삭제
```

### Nginx 관련

```bash
sudo nginx -t                    # 설정 테스트
sudo systemctl restart nginx     # 재시작
sudo systemctl status nginx      # 상태 확인
```

### DB 조회 (서버에서)

```bash
cd ~/band-page
node -e "const Database = require('better-sqlite3'); const db = new Database('data/band.db'); console.log(db.prepare('SELECT * FROM users').all());"
```

### 특정 유저 admin 권한 부여 (관리 대시보드에서도 가능)

```bash
cd ~/band-page
# 밴드 관리자
node -e "const Database = require('better-sqlite3'); const db = new Database('data/band.db'); db.prepare('UPDATE users SET isAdmin = 1 WHERE username = ?').run('대상username'); console.log('done');"
# 슈퍼 관리자
node -e "const Database = require('better-sqlite3'); const db = new Database('data/band.db'); db.prepare('UPDATE users SET isSuperAdmin = 1, isAdmin = 1 WHERE username = ?').run('대상username'); console.log('done');"
```

### DB 백업

```bash
cp /home/ubuntu/band-page/data/band.db /home/ubuntu/band-db-backup-$(date +%Y%m%d).db
```

### iptables 포트 추가 (예: 443 HTTPS)

```bash
sudo iptables -I INPUT 5 -m state --state NEW -p tcp --dport 443 -j ACCEPT
sudo netfilter-persistent save
```

## 12. 처음부터 새로 배포하는 경우

### 12-1. 오라클 클라우드 인스턴스 생성

1. cloud.oracle.com → 컴퓨트 → 인스턴스 → 인스턴스 생성
2. 이미지: Ubuntu 22.04 / Shape: VM.Standard.E2.1.Micro (Always Free)
3. SSH 키 생성 후 전용 키 다운로드
4. 보안 목록에서 TCP 80 수신 규칙 추가

### 12-2. 스왑 설정

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### 12-3. 코드 업로드

```bash
rsync -avz -e "ssh -i <키파일경로>" \
  --exclude node_modules --exclude .next --exclude data --exclude .git \
  /Users/ethanlee/Documents/band-page/ ubuntu@<서버IP>:~/band-page/
```

### 12-4. 서버에서 deploy.sh 실행

```bash
cd ~/band-page
bash deploy.sh
```

### 12-5. 서버 방화벽 열기

```bash
sudo iptables -I INPUT 5 -m state --state NEW -p tcp --dport 80 -j ACCEPT
sudo netfilter-persistent save
```

### 12-6. 접속 확인

```
http://<서버IP>
```

## 13. 주요 기능 설명

### 13-1. 곡 투표 (메인 페이지)
- **라운드(합주 연습기간) 시스템**: 곡을 라운드별로 그룹화하여 관리
  - admin이 라운드 생성/삭제 가능 (이름, 시작일~종료일)
  - 라운드별 아코디언 펼침/접힘 UI (기본 접힌 상태)
  - 미분류곡은 "미분류 곡" 그룹에 표시
  - admin이 곡을 라운드 간 이동 가능 (드롭다운 셀렉트)
- **합주곡 확정(picked)**: admin이 곡을 합주곡으로 확정 가능
  - 확정된 곡은 앰버(노란) 테두리 + "합주곡 확정" 리본 표시
  - 확정/해제 토글 버튼 (admin 전용)
  - 확정된 곡은 라운드 내에서 최상단 정렬
  - 라운드 접힌 상태에서도 확정곡을 앰버색 작은 태그(♪ 곡명 - 아티스트)로 표시 (클릭 시 곡 상세 이동)
- 곡 제안: 제목, 아티스트, 세션(보컬/기타/베이스/드럼/키보드/기타(Other)), 난이도(1~5), YouTube URL, 메모
- YouTube URL 입력 시 썸네일 자동 표시 (watch, youtu.be, shorts, embed, live 패턴 지원)
- YouTube URL 없는 곡은 음표 아이콘 placeholder 표시 (균일 카드 높이)
- O/X 투표 (토글 방식) + 투표 현황 실시간 반영 (낙관적 업데이트)
- 댓글 기능
- 곡 삭제: 작성자 본인 또는 admin만 가능
- 댓글 삭제: 작성자 본인 또는 admin만 가능

### 13-2. 일정 페이지 (캘린더)
- **합주 날짜 투표**: 캘린더 날짜 클릭 → O(가능)/X(불가능) 투표
  - O 투표 시 가능 시간대 복수 선택 가능 (오전/오후/저녁/밤)
  - 시간대는 쉼표로 구분된 문자열로 DB에 저장 (예: "오전,오후")
  - 같은 값 다시 클릭하면 투표 취소
  - 캘린더 날짜에 투표 인원수(초록 점+숫자 / 빨간 점+숫자)로 현황 표시
- **캘린더 이벤트/메모**: 날짜 선택 후 + 버튼으로 이벤트 추가
  - **합주** 타입: 캘린더에 주황색 배경 + "합주" 뱃지로 강조 표시
  - **메모** 타입: 파란색 점으로 표시
  - 삭제: 작성자 본인 또는 admin만 가능
  - 전체 멤버가 공유해서 볼 수 있음

### 13-3. 활동 로그 (/logs, admin 전용)
- admin 계정 로그인 시 헤더에 "로그" 탭 표시
- 모든 주요 행동 자동 기록 (로그인, 곡 제안/삭제, 투표, 댓글, 일정 투표, 캘린더 이벤트)
- 행동 유형별 필터링, 50개 단위 페이지네이션
- 각 로그에 시간, 유저 이름, 행동 종류(색상 뱃지), 상세 내용 표시
- 로그 헬퍼: `src/lib/log.ts` — `logActivity(userId, action, detail, bandId)`

### 13-4. 멀티 밴드
- 하나의 앱에서 여러 밴드를 완전히 분리하여 운영
- 모든 데이터(곡, 투표, 일정, 이벤트, 로그)가 bandId로 격리
- 세션에 bandId/bandSlug/bandName 저장 → 모든 API에서 자동 필터링
- 기존 세션에 bandId 없으면 getSession()에서 DB 조회 후 자동 보정 (하위 호환)
- 회원가입 시 밴드 선택 드롭다운 (밴드 목록 DB에서 동적 로딩)
- 헤더에 밴드명 동적 표시
- 슈퍼 admin은 헤더에서 밴드 전환 드롭다운으로 다른 밴드 접근 가능

### 13-5. 인증/권한
- 회원가입/로그인 (쿠키 기반 세션, 30일 유지)
- **2단계 권한 체계**:
  - **isAdmin** (밴드 관리자): 자기 밴드 내에서 곡 이동/픽, 라운드 관리, 로그 조회 등
  - **isSuperAdmin** (슈퍼 관리자): 전체 앱 관리 — 밴드 CRUD, 유저 관리, 밴드 전환, 관리 대시보드
- admin 계정에 isAdmin + isSuperAdmin 자동 부여 (DB 마이그레이션)
- 관리자 대시보드(/admin)에서 권한 관리 가능 (DB 직접 조작 불필요)

### 13-6. 관리자 대시보드 (/admin, 슈퍼 admin 전용)
- **밴드 관리 탭**:
  - 밴드 목록 (멤버수, 곡수 표시)
  - 밴드 추가 (이름 + 슬러그)
  - 밴드 수정 (이름, 슬러그 변경)
  - 밴드 삭제 (멤버가 있으면 삭제 불가 — 먼저 이동 필요)
  - "들어가기" 버튼: 해당 밴드로 세션 전환 후 메인 페이지 이동
- **유저 관리 탭**:
  - 전체/밴드별 유저 목록 필터링
  - 밴드 이동 (드롭다운으로 즉시 변경)
  - 관리자(isAdmin) 토글
  - 슈퍼 관리자(isSuperAdmin) 토글 (자기 자신은 해제 불가)
  - 유저 삭제 (자기 자신은 삭제 불가)
- **헤더 밴드 전환**: 슈퍼 admin은 헤더의 밴드명 클릭 → 드롭다운으로 밴드 전환

## 14. API 엔드포인트 정리

| 메서드 | 경로 | 설명 |
|--------|------|------|
| POST | /api/auth/login | 로그인 (bandId 세션 저장) |
| POST | /api/auth/signup | 회원가입 (bandSlug 파라미터로 밴드 선택) |
| POST | /api/auth/logout | 로그아웃 |
| GET | /api/auth/me | 현재 로그인 유저 정보 (bandId/bandSlug/bandName 포함) |
| GET | /api/songs | 곡 목록 (bandId 필터) |
| POST | /api/songs | 곡 제안 (bandId 자동 포함) |
| GET | /api/songs/[id] | 곡 상세 |
| DELETE | /api/songs/[id] | 곡 삭제 (작성자/admin) |
| PATCH | /api/songs/[id] | 곡 라운드 이동 (roundId) / 합주곡 확정 (picked) — admin 전용 |
| POST | /api/songs/[id]/votes | O/X 투표 토글 |
| POST | /api/songs/[id]/comments | 댓글 작성 |
| DELETE | /api/songs/[id]/comments/[commentId] | 댓글 삭제 (작성자/admin) |
| GET | /api/rounds | 라운드 목록 (bandId 필터) |
| POST | /api/rounds | 라운드 생성 (admin 전용, bandId 자동 포함) |
| DELETE | /api/rounds/[id] | 라운드 삭제 (admin 전용) |
| GET | /api/schedule?year=&month= | 월별 일정 투표 목록 (bandId 필터) |
| POST | /api/schedule | 일정 O/X 투표 (토글, bandId 자동 포함) |
| PATCH | /api/schedule | 시간대 업데이트 |
| GET | /api/calendar?year=&month= | 월별 캘린더 이벤트 목록 (bandId 필터) |
| POST | /api/calendar | 캘린더 이벤트 추가 (bandId 자동 포함) |
| DELETE | /api/calendar/[id] | 캘린더 이벤트 삭제 (작성자/admin) |
| GET | /api/logs?page=&action=&userId= | 활동 로그 조회 (admin 전용, bandId 필터, 50개/페이지) |
| GET | /api/bands | 밴드 목록 (공개, 회원가입 드롭다운용) |
| GET | /api/admin/bands | 밴드 목록 + 통계 (슈퍼 admin 전용) |
| POST | /api/admin/bands | 밴드 생성 (슈퍼 admin 전용) |
| PATCH | /api/admin/bands/[id] | 밴드 수정 (슈퍼 admin 전용) |
| DELETE | /api/admin/bands/[id] | 밴드 삭제 (슈퍼 admin 전용, 멤버 0명일 때만) |
| GET | /api/admin/users?bandId= | 유저 목록 (슈퍼 admin 전용, 밴드 필터 가능) |
| PATCH | /api/admin/users/[id] | 유저 수정 — bandId/isAdmin/isSuperAdmin (슈퍼 admin 전용) |
| DELETE | /api/admin/users/[id] | 유저 삭제 (슈퍼 admin 전용, 자기 자신 불가) |
| POST | /api/admin/switch-band | 밴드 전환 — 세션 bandId 변경 (슈퍼 admin 전용) |

## 15. 주요 컴포넌트

| 컴포넌트 | 파일 | 설명 |
|----------|------|------|
| Header | src/app/components/Header.tsx | 상단 고정 헤더, 밴드명 표시(슈퍼 admin은 밴드 전환 드롭다운), 네비게이션 탭 |
| RoundList | src/app/components/RoundList.tsx | 라운드별 아코디언 곡 목록, 라운드 생성/삭제 (admin) |
| SongCard | src/app/components/SongCard.tsx | 곡 카드 (썸네일/placeholder, 투표, 세션 뱃지, 라운드 이동, 합주곡 확정) |
| MoveSongSelect | src/app/components/MoveSongSelect.tsx | 곡 라운드 이동 드롭다운 (admin 전용) |
| PickSongButton | src/app/components/PickSongButton.tsx | 합주곡 확정/해제 토글 (admin 전용) |
| VoteButtons | src/app/components/VoteButtons.tsx | O/X 투표 버튼 (곡 목록용, 낙관적 업데이트) |
| VoteSection | src/app/components/VoteSection.tsx | 투표 버튼 + 투표 현황 (곡 상세 페이지용) |
| CommentSection | src/app/components/CommentSection.tsx | 댓글 목록 + 작성 |
| YoutubePlayer | src/app/components/YoutubePlayer.tsx | 썸네일 → 임베드 → YouTube 링크 폴백 |
| ScheduleCalendar | src/app/components/ScheduleCalendar.tsx | 캘린더 (투표 + 시간대 + 이벤트/메모) |
| LogViewer | src/app/logs/LogViewer.tsx | 활동 로그 뷰어 (필터, 페이지네이션) |
| AdminDashboard | src/app/admin/AdminDashboard.tsx | 관리자 대시보드 (밴드 관리/유저 관리 탭) |
| BandManager | src/app/admin/BandManager.tsx | 밴드 CRUD + "들어가기" 버튼 |
| UserManager | src/app/admin/UserManager.tsx | 유저 관리 (밴드 이동, 권한 토글, 삭제) |

## 16. 알려진 이슈 / 주의사항

- **HTTP only**: 현재 HTTPS 미적용. 세션 쿠키 `secure: false`로 설정됨.
- **DB 파일 기반**: `data/band.db` 파일이 유일한 데이터 저장소. 서버 삭제 시 데이터 소실. 정기 백업 권장.
- **메모리**: 1GB RAM + 2GB 스왑. npm run build가 느림 (1~2분). 서버에서 빌드 중 다른 작업 자제.
- **YouTube 임베드**: 업로더가 외부 임베드를 차단한 영상은 임베드 불가. 썸네일 + YouTube 링크로 대체됨.
- **YouTube /live/ URL**: `/live/` 패턴 지원 추가됨. watch, youtu.be, shorts, embed, live 모두 지원.
- **캘린더 이벤트 타입**: "rehearsal"(합주)과 "memo" 두 가지만 지원. 타입 추가 시 ScheduleCalendar.tsx와 POST API 수정 필요.
- **밴드 추가**: 관리자 대시보드(/admin)에서 추가 가능. 회원가입 드롭다운은 DB에서 자동 로딩.
- **권한 체계**: isAdmin(밴드 내 관리자)과 isSuperAdmin(전체 관리자) 2단계. 슈퍼 admin은 모든 밴드에 접근 가능.
- **밴드 전환**: 슈퍼 admin이 밴드를 전환하면 세션의 bandId가 바뀜. 전환 후에는 해당 밴드의 곡/일정/로그가 보임.
- **세션 마이그레이션**: 기존 세션에 bandId 없으면 getSession()에서 DB 조회 후 자동 보정. 기존 유저는 재로그인 없이 사용 가능. (단, Server Component에서는 쿠키 저장 불가하므로 메모리상으로만 보정)
- **슈퍼 admin 자기보호**: 자기 자신의 슈퍼 관리자 권한 해제 및 계정 삭제 불가.
