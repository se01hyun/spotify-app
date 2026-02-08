# Feature Specification: Host Authentication & Spotify Integration

## Summary in Korean (한국어 요약)

이 기능은 SpotifySync의 가장 기본적인 기반 기능으로, 호스트가 Spotify Premium 계정으로 로그인하고 앱이 Spotify API에 접근할 수 있도록 합니다.

- **OAuth 인증**: 호스트가 Spotify 계정으로 안전하게 로그인
- **Premium 확인**: Spotify Premium 구독 상태 자동 검증
- **토큰 관리**: 액세스 토큰 자동 갱신으로 중단 없는 사용
- **디바이스 감지**: 활성 Spotify 디바이스 확인 및 오류 안내
- **프로필 표시**: 호스트 이름과 프로필 사진 표시

---

**Feature Branch**: `001-host-auth-spotify`
**Created**: 2026-01-13
**Status**: Draft

## Clarifications

### Session 2026-01-13

- Q: When a user's Spotify Premium subscription expires or is downgraded after initial authentication, how should the application respond? → A: Block playback control features but preserve session with upgrade prompt
- Q: When no active Spotify playback devices are detected for the authenticated host, what should happen? → A: Display list of available devices with connection instructions
- Q: What Spotify API scopes should be requested during OAuth authentication? → A: user-read-private, user-read-email, user-read-playback-state, user-modify-playback-state, user-read-currently-playing, playlist-modify-public, playlist-modify-private (for session playlists)
- Q: How frequently should the application verify Premium subscription status during an active session? → A: Before each playback control action (play/pause/skip)
- Q: What user data from Spotify should be persisted in the application database versus retrieved on-demand from the Spotify API? → A: Store only authentication tokens and user ID; fetch profile on-demand

## Requirements

- **FR-001**: Spotify OAuth 2.0 인증 구현 (Scopes: `user-read-private`, `user-read-email`, `user-read-playback-state`, `user-modify-playback-state`, `user-read-currently-playing`, `playlist-modify-public`, `playlist-modify-private`)
- **FR-002**: Spotify Premium 구독 여부 확인 (초기 로그인 및 각 재생 제어 액션 전 검증)
- **FR-003**: Access Token 자동 갱신 로직 (NextAuth.js 사용)
- **FR-004**: 활성 재생 디바이스 감지 및 리스트업 (디바이스 없을 시 사용 가능한 디바이스 목록 및 연결 안내 표시)
- **FR-005**: Premium 구독 만료 시 재생 제어 차단 및 업그레이드 안내 UI
- **FR-006**: 사용자 데이터 저장 전략: DB에 access token, refresh token, Spotify user ID만 저장; 프로필 정보(이름, 이메일, 사진, Premium 상태)는 세션 시작 시 Spotify API에서 실시간 조회
- **FR-006** : Data Storage Strategy
- Store only `access_token`, `refresh_token`, and `providerAccountId`.
- Auth Scopes: Defined in FR-001 (7 scopes).
- Fetch user profile on-demand; do not persist profile data (images, display name) in the database.

## Data Model

### Persisted Data (Database)
- **User ID**: Spotify user ID (고유 식별자)
- **Access Token**: OAuth access token (암호화 저장)
- **Refresh Token**: OAuth refresh token (암호화 저장)
- **Token Expiry**: Access token 만료 시각

### Retrieved On-Demand (Spotify API)
- **Display Name**: 사용자 표시 이름
- **Email**: 사용자 이메일 주소
- **Profile Image**: 프로필 사진 URL
- **Premium Status**: 현재 구독 상태 (premium/free)
- **Country**: 사용자 국가 코드

## Edge Cases & Error Handling

- **Premium Downgrade**: 사용자가 인증 후 Premium 구독을 취소하거나 다운그레이드한 경우, 세션은 유지하되 재생 제어 기능(play, pause, skip 등)은 차단하고 Premium 업그레이드 안내 메시지를 표시
- **Session Preservation**: 구독 상태와 무관하게 인증 세션은 유지하여 재구독 시 즉시 기능 복원
- **No Active Devices**: 활성 재생 디바이스가 없을 경우, 사용 가능한 모든 디바이스 목록을 표시하고 디바이스 연결 방법을 안내 (예: "Spotify 앱을 열어 음악을 재생하세요")
- **Premium Verification Timing**: Play, pause, skip 등 재생 제어 액션 실행 전 Premium 상태를 검증하여 실시간 구독 변경 감지
- **Stale Profile Data**: 프로필 정보는 매 세션 시작 시 Spotify API에서 최신 데이터를 조회하여 데이터 정확성 보장
