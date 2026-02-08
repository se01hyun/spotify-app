# 🔧 Turbopack 환경 변수 버그 해결

## 🐛 문제 상황

- `.env.local` 파일은 올바르게 설정되어 있음
- 하지만 여전히 "Missing required environment variables" 에러 발생
- 원인: **Next.js 16.1.1 + Turbopack의 환경 변수 로딩 버그**

## ✅ 해결 방법

### 방법 1: 캐시 삭제 후 재시작 (가장 간단)

```bash
# 1. 개발 서버 중단 (Ctrl+C)

# 2. 캐시 삭제
cd E:\Development\Spotify\my-app
rm -rf .next

# 3. 개발 서버 재시작
pnpm run dev
```

**이미 .next 폴더를 삭제했으므로, 이제 서버만 재시작하면 됩니다!**

```bash
# 터미널에서 Ctrl+C로 중단 후
pnpm run dev
```

### 방법 2: Turbopack 없이 실행

`package.json` 수정:

```json
{
  "scripts": {
    "dev": "next dev -p 3001 --no-turbo",
    // 기존: "dev": "next dev -p 3001"
  }
}
```

그 후:
```bash
pnpm run dev
```

### 방법 3: 강제 환경 변수 로드

**임시 해결책 - dev 스크립트에 직접 환경 변수 포함:**

`package.json`:
```json
{
  "scripts": {
    "dev": "dotenv -e .env.local -- next dev -p 3001"
  }
}
```

먼저 dotenv-cli 설치:
```bash
pnpm add -D dotenv-cli
pnpm run dev
```

## 🎯 권장 순서

1. **캐시 삭제 후 재시작** (방법 1) ⬅️ 가장 간단
2. 안 되면 → **Turbopack 비활성화** (방법 2)
3. 그래도 안 되면 → **dotenv-cli 사용** (방법 3)

## 🔍 확인 방법

서버가 정상적으로 시작되면 다음 로그가 표시됩니다:

```
[NextAuth] Environment Configuration:
  NEXTAUTH_URL: http://127.0.0.1:3001
  NEXTAUTH_SECRET: ✓ Set
  SPOTIFY_CLIENT_ID: ✓ Set
  SPOTIFY_CLIENT_SECRET: ✓ Set
```

## 💡 추가 팁

### VSCode/Cursor에서 터미널이 여러 개인 경우

**모든 터미널에서 개발 서버를 중단하세요:**

1. 각 터미널 탭을 확인
2. `Ctrl+C`로 모든 Node 프로세스 중단
3. 하나의 터미널에서만 `pnpm run dev` 실행

### 포트가 이미 사용 중인 경우

```bash
# Windows에서 3001 포트 사용 중인 프로세스 종료
netstat -ano | findstr :3001
taskkill /PID [PID번호] /F

# 그 후 개발 서버 재시작
pnpm run dev
```

## 📋 체크리스트

- [ ] 터미널에서 `Ctrl+C`로 개발 서버 완전히 중단
- [ ] `.next` 폴더 삭제 완료 (이미 완료됨!)
- [ ] `pnpm run dev` 실행
- [ ] 로그에 "✓ Set" 표시 확인
- [ ] 브라우저에서 http://localhost:3001 접속 가능

---

**캐시를 삭제했으니, 이제 서버만 재시작하면 됩니다!**

```bash
pnpm run dev
```
