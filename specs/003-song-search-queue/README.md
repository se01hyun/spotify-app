# Feature 003: Song Search & Queue Management

**Status**: ✅ Specification Complete  
**Phase**: Ready for `/speckit.plan`  
**Created**: 2026-01-14  
**Priority**: P1 (Core MVP)

---

## 📋 Overview

이 기능은 게스트가 Spotify 카탈로그에서 곡을 검색하고 호스트의 재생 대기열(Queue)에 추가하는 **소셜 주크박스의 핵심 기능**입니다.

### Core Value Proposition
> "모든 참여자가 DJ가 되어 음악을 선곡하는 인터랙티브 파티 경험"

---

## 🎯 Key Features

### 1️⃣ **곡 검색**
- Spotify 전체 카탈로그 검색
- 1초 이내 결과 표시
- 20개 + 무한 스크롤
- Explicit 필터링 (선택 사항)

### 2️⃣ **큐 추가**
- Spotify Queue에 직접 추가 (승인 불필요)
- 2초 이내 호스트 앱 반영
- 게스트당 3곡 슬롯 제한
- 10분 이상 곡 자동 차단

### 3️⃣ **중복 관리**
- Track URI 기준 중복 검사
- "이미 추가됨" + 신청자 목록 표시
- 재생 완료 후 즉시 재추가 가능

### 4️⃣ **큐 관리**
- 모든 게스트가 전체 Queue 조회
- 호스트: 순서 변경, 모든 곡 삭제
- 게스트: 본인 곡만 삭제

---

## 📂 Directory Structure

```
specs/003-song-search-queue/
├── README.md                    # 이 파일
├── spec.md                      # ✅ Feature Specification (기술 중립적)
├── plan.md                      # ✅ Implementation Plan (6 Phases)
├── tasks.md                     # ✅ Task Breakdown (88 tasks)
├── clarifications.md            # ✅ 15개 질문 결정사항 문서
├── checklists/
│   └── requirements.md          # ✅ 스펙 품질 체크리스트
└── contracts/
    └── README.md                # ✅ API 계약 준비 문서
```

---

## ✅ Completed Phases

### Phase 1: Clarification ✅ (2026-01-14)
- **15개 핵심 질문** 모두 해결
- **3단계 우선순위** 결정 완료 (P0/P1/P2)
- **결정 근거** 모두 문서화
- **일관성 검증** 완료

### Phase 2: Specification ✅ (2026-01-14)
- **8개 User Story** 작성 (P1-P3 우선순위별)
- **30개 Functional Requirements** 정의
- **10개 Success Criteria** 설정
- **15+ Edge Cases** 식별

### Phase 3: Planning ✅ (2026-01-14)
- **6 Phase 구현 로드맵** 수립
- **Architecture 결정**: React Query + Supabase + Spotify API
- **위험 평가**: 9개 위험 요소 + 완화 전략
- **성공 기준 검증 방법** 정의
- **DB 스키마 설계**: song_requests, duplicate_requests, session_settings

### Phase 4: Task Breakdown ✅ (2026-01-14)
- **88개 구체적 작업** 정의
- **예상 시간**: 88-128시간 (2-3주)
- **Phase별 작업 분배**: P0~P6
- **파일 경로 및 구조** 명시
- **테스트 전략**: Unit/Integration/E2E

---

## 🔴 Key Decisions Summary

| 결정 항목 | 선택 | 핵심 근거 |
|----------|------|-----------|
| Queue 동기화 | Spotify API 직접 추가 | 즉시성, 파티 흐름 유지 |
| 중복 처리 | 신청자 목록 표시 | 소셜 경험 강화 |
| Rate Limiting | 3곡 슬롯 방식 | 직관적 제약 |
| Queue 최대 길이 | 50곡 | 3시간 분량, 실용적 |
| 순서 변경 권한 | 호스트만 | 큐레이션 권한 보장 |
| 삭제 권한 | 호스트 + 본인 | 유연성 + 제어권 균형 |
| Explicit 필터 | 호스트 선택 (기본: OFF) | 상황별 대응 |
| Queue 가시성 | 전체 공개 | 투명성, 중복 방지 |

자세한 내용은 [clarifications.md](./clarifications.md) 참조

---

## 📊 Success Metrics

| Metric | Target | Rationale |
|--------|--------|-----------|
| 검색 속도 | <1초 | 빠른 결과 제공 |
| 곡 추가 속도 | <2초 | 즉시 피드백 |
| Queue 업데이트 | <3초 | 실시간 동기화 |
| Toast 알림 | 100% | 확실한 피드백 |
| 중복 차단 | 100% | 정확한 검증 |
| Rate Limiting | 100% | 공정한 제약 |
| 10분 차단 | 100% | 안전장치 |

---

## 🔗 Dependencies

### Upstream (구현 전 필요)
- ✅ **001-host-auth-spotify**: Spotify API 접근, Token 관리
- ✅ **002-session-guest**: 세션 관리, 게스트 식별

### Downstream (이후 활용)
- ⬜ **004-realtime-notifications**: 실시간 Queue 업데이트 (<2s)
- ⬜ **005-session-analytics**: 곡 신청 히스토리 분석

---

## 🚀 Next Steps

### Immediate
1. **Run `/speckit.plan`** → 구현 계획 수립
2. **API 계약 작성** → OpenAPI 3.0 스펙
3. **DB 스키마 설계** → song_requests, duplicate_requests 테이블

### Short Term
4. **Phase 1 구현**: 검색 + 곡 추가 (핵심 기능)
5. **Phase 2 구현**: 중복 관리 + Rate Limiting
6. **Phase 3 구현**: Queue 관리 (순서 변경, 삭제)

### Testing
7. **Integration Tests**: Spotify API 모킹
8. **E2E Tests**: 게스트 → 곡 추가 → 호스트 Queue 반영
9. **Performance Tests**: 20명 동시 접속, API Rate Limit 테스트

---

## 📚 Key Documents

| Document | Purpose | Status |
|----------|---------|--------|
| [spec.md](./spec.md) | Feature Specification | ✅ Complete |
| [plan.md](./plan.md) | Implementation Plan (6 Phases) | ✅ Complete |
| [tasks.md](./tasks.md) | Task Breakdown (88 tasks) | ✅ Complete |
| [clarifications.md](./clarifications.md) | 질문 & 결정사항 | ✅ Complete |
| [checklists/requirements.md](./checklists/requirements.md) | 품질 검증 | ✅ Complete |
| [contracts/README.md](./contracts/README.md) | API 계약 준비 | ✅ Complete |

---

## 🎨 User Experience Highlights

### 게스트 관점
1. 검색창에 "dynamite" 입력 → 1초 내 결과
2. BTS - Dynamite 선택 → "추가" 버튼 클릭
3. "곡이 추가되었습니다!" Toast 알림
4. Queue 화면에서 "약 12분 후 재생 예정" 확인
5. 호스트 스피커에서 12분 후 곡 재생 시작

### 호스트 관점
1. Queue 화면에서 "신청: 철수" 태그 확인
2. 순서 변경 필요 시 드래그 앤 드롭
3. 부적절한 곡 발견 시 "삭제" 버튼
4. 모든 게스트의 음악 취향 실시간 파악

---

## ⚠️ Known Limitations

1. **Spotify Queue API**: 읽기 전용 제약으로 완벽한 동기화 어려움
   - **Mitigation**: 앱 내 Queue 상태를 단일 진실 공급원(Single Source of Truth)로 관리

2. **Rate Limit**: Spotify API 180 req/min
   - **Mitigation**: 요청 대기열 + 클라이언트 캐싱

---

## 💡 Future Enhancements (Out of Scope)

- **Upvote System**: 중복 신청 시 우선순위 자동 조정
- **Guest Voting**: 게스트 투표로 다음 곡 결정
- **AI Recommendations**: 세션 분위기 기반 자동 추천
- **Playlist Themes**: "90s Hip-Hop Only" 등 테마 제약

---

## 🤝 Contribution Guidelines

스펙 수정이 필요한 경우:

1. **Clarification 필요**: `/speckit.clarify` 재실행
2. **User Story 추가**: spec.md에 새 시나리오 추가
3. **API 변경**: contracts/ 디렉토리에 변경 계약서 작성
4. **Edge Case 발견**: spec.md Edge Cases 섹션에 추가

---

**Last Updated**: 2026-01-14  
**Version**: 1.0.0  
**Status**: ✅ Ready for Implementation  
**Next Command**: `/speckit.implement` (Phase 0 부터 시작)

---

## 📞 Questions?

- Constitution 원칙 확인: `.specify/memory/constitution.md`
- Feature 우선순위: [docs/recommendation.md](../../docs/recommendation.md)
- PRD 참조: [docs/PRD-ko.md](../../docs/PRD-ko.md)
