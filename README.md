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
4. `npm run auth`를 실행해서 브라우저 승인 후 `refresh token`을 발급받습니다.
5. 출력된 값을 `.env`의 `GOOGLE_REFRESH_TOKEN`에 넣습니다.

## 실행

```bash
npm install
npm run auth
npm run dev
```

배포용 빌드:

```bash
npm run build
npm start
```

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
