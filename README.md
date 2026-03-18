# Gmail to Calendar

`.env`에 Google OAuth 정보를 넣으면 Gmail에서 메일을 읽고, 본문에서 날짜/시간을 찾아 Google Calendar 일정으로 자동 등록합니다.

## 기능

- Gmail API로 메일 조회
- 한국어/영어 날짜 표현을 파싱
- Google Calendar API로 일정 생성
- 처리한 메일 ID를 로컬에 저장해서 중복 등록 방지
- 기본 12시간마다 자동 실행

## 준비

1. Google Cloud에서 Gmail API와 Google Calendar API를 활성화합니다.
2. OAuth 클라이언트를 만든 뒤 `client id`, `client secret`, redirect URI를 준비합니다.
3. `.env.example`을 복사해 `.env`를 만든 뒤 값을 채웁니다.
4. 자동 실행 설정을 바꾸고 싶으면 `deploy.env.example`을 복사해 `deploy.env`를 만듭니다.
5. `npm run auth`를 실행해서 브라우저 승인 후 `refresh token`을 발급받습니다.
6. 출력된 값을 `.env`의 `GOOGLE_REFRESH_TOKEN`에 넣습니다.

## 처음 clone 후 설정

처음 프로젝트를 받은 뒤에는 아래 순서로 진행하면 됩니다.

#### 1. 프로젝트 이동 및 패키지 설치

```bash
cd /path/to/gmail-to-calendar
npm install
```

#### 2. 환경변수 파일 생성

```bash
cp .env.example .env
cp deploy.env.example deploy.env
```

#### 3. `.env`에 아래 값을 채웁니다.

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI`
- `GMAIL_USER`
- 필요하면 `GOOGLE_CALENDAR_ID`, `MAIL_QUERY`, `TIMEZONE`

`deploy.env`는 Mac 자동 실행 설치용 설정 파일입니다. 사용자명이나 절대 경로를 저장소에 남기고 싶지 않을 때 여기서 관리하면 됩니다.

- `LAUNCH_AGENT_LABEL`
- `LAUNCH_AGENT_PLIST_TEMPLATE`
- `LAUNCH_AGENT_PLIST_TARGET`

#### 4. Google Cloud Console에서 OAuth redirect URI를 아래 값으로 등록합니다.

```text
http://127.0.0.1:3000/oauth2callback
```

#### 5. refresh token 발급

```bash
npm run auth
```

#### 6. 터미널에 나온 `GOOGLE_REFRESH_TOKEN`을 `.env`에 저장

#### 7. 빌드

```bash
npm run build
```

#### 8. 수동 실행 확인

```bash
node dist/index.js
```

#### 9. Mac 로그인 시 자동 실행 등록 (optional)

```bash
./scripts/install-launch-agent.sh
```

#### 10. 기타
- 코드 수정 후 재반영이 필요할 떄

```bash
npm run build
./scripts/restart-launch-agent.sh
```

- 더 이상 자동 실행을 하고 싶지 않을 때

```bash
./scripts/uninstall-launch-agent.sh
```

## 실행

```bash
npm install
npm run auth
npm run build
npm run dev
```

배포용 빌드:

```bash
npm run build
npm start
```

## Mac 자동 실행

컴퓨터가 켜지고 로그인되면 자동으로 실행하려면 `launchd`를 사용하면 됩니다.

1. 빌드합니다.

```bash
npm run build
```

2. 설치 스크립트를 실행합니다.

```bash
./scripts/install-launch-agent.sh
```

설치 스크립트는 프로젝트 루트의 `deploy.env`를 먼저 읽고, 값이 없으면 기본 템플릿과 기본 경로를 사용합니다.

직접 `plist`를 만들어서 등록하고 싶으면 아래처럼 생성할 수 있습니다.

```bash
source ./deploy.env
NODE_PATH="$(which node)"
mkdir -p "$(dirname "$LAUNCH_AGENT_PLIST_TARGET")"
sed \
  -e "s|__LAUNCH_AGENT_LABEL__|$LAUNCH_AGENT_LABEL|g" \
  -e "s|__PROJECT_DIR__|$PWD|g" \
  -e "s|__NODE_PATH__|$NODE_PATH|g" \
  "$LAUNCH_AGENT_PLIST_TEMPLATE" > "$LAUNCH_AGENT_PLIST_TARGET"
launchctl load "$LAUNCH_AGENT_PLIST_TARGET"
```

이미 등록된 항목을 다시 반영할 때는 먼저 unload 후 다시 load 하면 됩니다.

```bash
source ./deploy.env
launchctl unload "$LAUNCH_AGENT_PLIST_TARGET" || true
launchctl load "$LAUNCH_AGENT_PLIST_TARGET"
```

재시작:

```bash
./scripts/restart-launch-agent.sh
```

제거:

```bash
./scripts/uninstall-launch-agent.sh
```

3. 로그로 실행 상태를 확인합니다.

```bash
tail -f ./logs/stdout.log
tail -f ./logs/stderr.log
```

설정 원본 파일 기본값은 `deploy/launch-agent.plist.template` 입니다.
설치 스크립트와 위 수동 생성 예시는 현재 터미널의 `which node` 경로와 현재 프로젝트 경로를 LaunchAgent에 반영합니다.

## 환경변수

- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_REDIRECT_URI`
- `GMAIL_USER`
- `GOOGLE_CALENDAR_ID`
- `MAIL_QUERY`: 기본값 `newer_than:1d`
- `POLL_INTERVAL_HOURS`: 기본값 `12`
- `TIMEZONE`: 기본값 `Asia/Seoul`

## refresh token 발급

Google은 일반 계정 비밀번호만으로 Gmail/Calendar API용 `refresh token`을 발급해 주지 않습니다. 대신 이 프로젝트는 1회 OAuth 승인으로 토큰을 받을 수 있게 구성되어 있습니다.

1. Google Cloud OAuth 클라이언트의 redirect URI에 `http://127.0.0.1:3000/oauth2callback`을 추가합니다.
2. `.env`에 `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`를 넣습니다.
3. `npm run auth`를 실행합니다.
4. 출력된 URL을 열고 Google 로그인을 승인합니다.
5. 터미널에 출력된 `GOOGLE_REFRESH_TOKEN` 값을 `.env`에 저장합니다.

## 메일 처리 방식

- Gmail 검색 조건으로 메일 목록을 가져옵니다.
- 제목, 발신자, 본문에서 날짜/시간을 추출합니다.
- 날짜는 있으나 시간이 없으면 오전 9시 기본값을 사용합니다.
- 메일 1건당 첫 번째로 해석 가능한 일정 1개를 등록합니다.
- 등록 성공 시 메일 ID를 `data/processed-messages.json`에 저장합니다.

## 추천 Gmail 검색 예시

- `newer_than:1d`
- `label:inbox newer_than:1d`
- `from:noreply@example.com newer_than:2d`
