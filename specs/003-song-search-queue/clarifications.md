# Clarification Session Log: Song Search & Queue Management

**Feature**: 003-song-search-queue
**Date**: 2026-01-14
**Facilitator**: AI Assistant (Claude)
**Decision Maker**: Product Owner
**Session Type**: `/speckit.clarify` mode

---

## Session Summary

이 세션은 Feature 003 (Song Search & Queue Management) 구현 전 불확실한 비즈니스 로직과 기술적 제약사항을 명확히 하기 위해 진행되었습니다. 총 **15개의 핵심 질문**에 대해 명확한 결정이 이루어졌으며, 모든 결정은 **사용자 경험 중심**과 **파티의 흐름 유지**를 최우선으로 고려했습니다.

### Key Takeaways
1. **즉시성 우선**: 승인 절차 없이 Spotify Queue에 직접 추가
2. **소셜 경험 강화**: 중복 곡 차단 대신 "함께 신청" 표시
3. **직관적 Rate Limiting**: 시간 제한 대신 "3곡 슬롯" 방식
4. **호스트 중심 제어**: 순서 변경 및 삭제 권한은 호스트에게
5. **자유로운 재생**: 재생 완료 후 쿨타임 없이 재추가 가능

---

## 🔴 P0 Questions - Blocking Architecture Decisions

### Q1: Queue 동기화 전략

**Question**: 게스트가 곡을 추가할 때 어디에 저장할 것인가?

**Options**:
- ✅ **A**: Spotify Queue API에 직접 추가 + DB 로깅
- ❌ B: DB에만 저장 후 호스트 승인 필요
- ❌ C: DB 저장 후 백그라운드 자동 동기화

**Decision**: **Option A** (Spotify Queue API 직접 추가 + DB 로깅)

**Rationale**:
> "게스트가 추가 버튼을 누르자마자 호스트의 스포티파이 앱에서 '다음 곡'으로 바로 떠야 합니다. 승인 절차(Option B)는 파티의 흐름을 끊을 수 있습니다. 대신 DB에 로깅하여 나중에 분석용으로 씁니다."

**Impact**:
- Architecture: API-first approach, DB는 로깅/분석 용도
- UX: 2초 이내 즉시 반영 → 실시간 피드백 극대화
- Risk: 호스트 제어권 일부 양보 (대신 삭제 권한으로 보완)

---

### Q2: 중복 곡 처리 방식

**Question**: 동일한 곡이 여러 번 신청될 경우 어떻게 처리할 것인가?

**Options**:
- ❌ A: 에러 메시지 + 추가 차단
- ❌ B: 기존 곡 우선순위 +1 (Upvote)
- ✅ **C**: "이미 추가됨" 표시 + 신청자 목록에 닉네임 추가

**Decision**: **Option C** ("이미 추가됨" 표시 + 신청자 목록에 닉네임 추가)

**Rationale**:
> "에러를 내뱉기보다는 '철수님도 이 곡을 신청했어요!'라고 보여주는 것이 훨씬 사회적인 경험(Social Experience)을 제공합니다. (Upvote 시스템은 추후 확장 기능으로 검토)"

**Impact**:
- UX: 긍정적 피드백 ("차단"이 아닌 "공감" 표시)
- Social: 참여자 간 음악 취향 공유 및 유대감 형성
- Future-proof: Upvote 확장 가능한 구조

---

### Q3: 중복 판단 기준

**Question**: 무엇을 기준으로 "같은 곡"으로 볼 것인가?

**Options**:
- ✅ **A**: Spotify Track URI 기준
- ❌ B: 곡명 + 아티스트명 기준

**Decision**: **Option A** (Spotify Track URI 기준)

**Rationale**:
> "Spotify의 고유 식별자를 사용하는 것이 가장 정확하고 에러가 적습니다. 같은 곡이라도 '라이브 버전'이나 '리믹스 버전'을 듣고 싶은 사용자의 의도를 존중하는 것이 파티의 즐거움을 더해줄 것 같습니다."

**Impact**:
- Accuracy: Spotify의 공식 식별자 활용 → 100% 정확성
- Flexibility: 다른 버전(Live, Remaster, Clean)은 중복 아님
- Edge Case: 동일 곡의 다양한 버전 제공 가능

---

### Q4: 재생 완료 후 재신청 쿨타임

**Question**: 재생 완료된 곡을 언제 다시 추가할 수 있나?

**Options**:
- ✅ **A**: 재생 완료 즉시 재추가 가능
- ❌ B: 세션 내 1회만 허용

**Decision**: **Option A** (재생 완료 즉시 재추가 가능)

**Rationale**:
> "A ㄱㄱ" (파티의 자유로움 우선)

**Impact**:
- Freedom: 인기곡 반복 재생 허용
- UX: 제약 최소화
- Trade-off: 다양성 일부 양보 (50곡 제한으로 균형)

**Note**: 제안자는 Option B(세션 내 1회 제한)를 추천했으나, PO는 자유로운 경험을 우선시

---

### Q5: 곡 추가 Rate Limiting 룰

**Question**: 게스트의 도배 방지 규칙은?

**Options**:
- ❌ A: 3곡 추가 후 5분간 대기
- ❌ B: 3곡 추가 후 다른 게스트 1곡까지 대기
- ✅ **C**: 동일 게스트는 큐에 최대 3곡까지만 동시 보유

**Decision**: **Option C** (큐에 3곡까지 동시 보유)

**Rationale**:
> "5분 대기' 같은 시간 제한은 사용자에게 답답함을 줍니다. '내가 신청한 곡이 아직 재생 안 됐네? 그럼 좀 기다려야지'라는 직관적인 피드백이 더 낫습니다. 곡이 재생되면 다시 추가 슬롯이 생기는 방식입니다."

**Impact**:
- UX: 직관적이고 자연스러운 제약
- Fairness: 재생되면 자동 복원 → 공평성
- Scalability: 20명 × 3곡 = 60곡 max (50곡 제한으로 관리)

---

### Q6: 최대 Queue 길이

**Question**: Queue는 최대 몇 곡까지 허용할 것인가?

**Options**:
- ✅ **A**: 50곡 (약 3시간)
- ❌ B: 100곡 (약 6시간)
- ❌ C: 호스트가 설정

**Decision**: **Option A** (50곡)

**Rationale**:
> "50곡이면 약 3시간 분량입니다. 소규모 파티에서는 충분하며, 너무 길어지면 뒤에 신청한 곡이 재생되지 않을 확률이 높아져 사용자 불만이 생길 수 있습니다."

**Impact**:
- Practicality: 대부분의 파티 길이(2-4시간)에 적합
- UX: 뒤늦게 참여한 게스트도 곡 재생 기회 확보
- Technical: Spotify API Rate Limit 관리 용이

---

## 🟡 P1 Questions - Authority & Filtering

### Q7: Queue 순서 변경 권한

**Question**: 누가 Queue 순서를 변경할 수 있나?

**Decision**: **호스트만 가능**

**Rationale**:
> "호스트만 가능 (게스트는 추가만 할 뿐, 순서는 호스트가 관리합니다.)"

**Impact**:
- Control: 호스트의 "Smart Curation" 권한 보장
- UX: 게스트는 단순함 유지 (추가에만 집중)
- Balance: Q8(삭제 권한)과 함께 권한 균형 유지

---

### Q8: Queue 삭제 권한

**Question**: 누가 Queue에서 곡을 삭제할 수 있나?

**Decision**: **호스트 + 신청한 게스트 본인**

**Rationale**:
> "호스트 + 신청한 게스트 (실수로 추가한 경우 본인이 취소할 수 있어야 합니다.)"

**Impact**:
- Flexibility: 게스트 실수 복구 가능
- Control: 호스트는 여전히 모든 곡 삭제 가능
- UX: "실수 용서" 원칙 적용

---

### Q9: Explicit Content 필터링

**Question**: 선정적/욕설 포함 곡을 필터링할 것인가?

**Decision**: **호스트가 세션 설정에서 선택 (기본값: 필터링 안 함)**

**Rationale**:
> "호스트가 세션 설정에서 선택 (기본값: 필터링 안 함. 단, 필터링 켬 상태라면 검색 결과에서 아예 제외합니다.)"

**Impact**:
- Flexibility: 상황별 대응 (가족 파티 vs 성인 파티)
- Default: 대부분의 파티는 필터링 불필요
- UX: 필터링 활성화 시 검색 결과에서 완전 제거 (혼란 방지)

---

### Q10: 게스트 정보 가시성

**Question**: 게스트가 전체 Queue를 볼 수 있는가?

**Decision**: **모든 게스트가 전체 Queue 실시간 조회 가능**

**Rationale**:
> "모든 게스트가 전체 Queue 실시간 조회 가능 (남들이 뭘 신청했는지 봐야 중복 신청도 피하고, 서로의 음악 취향을 공유할 수 있습니다.)"

**Impact**:
- Social: 음악 취향 공유 → 대화 소재
- UX: 중복 신청 방지 (게스트가 직접 확인)
- Transparency: 투명한 Queue 관리

---

## 🟢 P2 Questions - UX & Performance

### Q11: 미리듣기 기능 제공

**Question**: 곡 추가 전 30초 미리듣기를 제공할 것인가?

**Decision**: **Yes** (preview_url 제공 시)

**Rationale**:
> "Yes (70%만 제공되더라도, 처음 들어보는 곡을 확인할 때 매우 유용합니다.)"

**Impact**:
- UX: 잘못된 곡 추가 방지
- Limitation: 모든 곡에 preview 있는 것은 아님 (약 70%)
- Fallback: preview 없는 곡은 버튼 비활성화

---

### Q12: 곡 길이 제한

**Question**: 너무 긴 곡을 차단할 것인가?

**Decision**: **Yes (10분 이상 곡 추가 불가)**

**Rationale**:
> "Yes (10분 이상 곡 추가 불가) (파티에서 갑자기 20분짜리 클래식이나 팟캐스트가 나오면 곤란합니다.)"

**Impact**:
- Safety: 트롤링 방지 (1시간짜리 팟캐스트 등)
- Practicality: 대부분 대중음악은 10분 미만
- Edge Case: 클래식/재즈 장곡은 차단됨 (트레이드오프 수용)

---

### Q13: Spotify 앱 동기화

**Question**: 호스트가 Spotify 앱에서 직접 추가한 곡을 동기화할 것인가?

**Decision**: **Option A (무시)**

**Rationale**:
> "Option A (무시) (기술적 복잡도를 낮추고, '우리 앱을 통해서만 소통하자'는 규칙을 강화합니다.)"

**Impact**:
- Simplicity: 기술 복잡도 대폭 감소
- Consistency: 단일 진입점 (SpotifySync 앱만)
- Trade-off: 호스트가 Spotify 앱 사용 시 혼란 가능 (안내 메시지로 보완)

---

### Q14: 검색 결과 캐싱

**Question**: 동일 검색어 결과를 캐싱할 것인가?

**Decision**: **Option A (클라이언트 로컬 캐싱, 5분 TTL)**

**Rationale**:
> "Option A (클라이언트 로컬 캐싱) (검색어 오타 수정 등을 할 때 API 호출을 아끼기 위해 5분 정도 캐싱합니다.)"

**Impact**:
- Performance: API 호출 감소 → Rate Limit 여유 확보
- UX: 오타 수정 시 즉시 결과 표시
- Freshness: 5분 TTL로 최신성 보장

---

### Q15: 검색 결과 표시 개수

**Question**: 검색 결과를 몇 개까지 표시할 것인가?

**Decision**: **20개 + 무한 스크롤 (Load More)**

**Rationale**:
> "5개는 너무 선택지가 적을 수 있습니다. 보통 사용자가 원하는 곡은 상위 20개 안에 포함되지만, 리믹스나 특정 버전을 찾는 사용자들을 위해 '더보기' 버튼을 통한 무한 스크롤 방식을 제공하는 것이 가장 합리적입니다."

**Impact**:
- Balance: 초기 로딩 속도 + 충분한 선택지
- UX: 대부분 케이스(상위 20개)는 즉시 해결
- Flexibility: 특정 버전 찾는 사용자도 대응

---

## 자동 결정된 항목 (Implicit Decisions)

아래 항목들은 명시적 질문 없이 합리적 기본값으로 결정되었습니다:

| 항목 | 결정 | 근거 |
|------|------|------|
| 검색 쿨타임 | 제한 없음 | Spotify API Rate Limit만 관리 |
| 데이터 보관 | 영구 보관 | 002-session-guest와 일관성, Feature 5 Analytics 준비 |
| 거절 로깅 | Yes | 악의적 사용자 탐지 및 통계 목적 |
| 네트워크 실패 | 자동 3회 재시도 | 일시적 네트워크 오류 대응 |
| 게스트 피드백 | Toast + Queue 표시 + 예상 시간 | 즉각적 피드백 + 정보 제공 |
| 앨범 커버 해상도 | 반응형 | 모바일 300px, 데스크톱 640px |
| Token 자동 갱신 | Yes | 001-host-auth-spotify 기능 활용 |
| 동시 추가 충돌 | 타임스탬프 기준 | DB constraint로 해결 |

---

## Decision Matrix Summary

| Category | Key Decision | Priority | Rationale Keyword |
|----------|--------------|----------|-------------------|
| Architecture | Spotify API 직접 추가 | P0 | 즉시성, 흐름 유지 |
| Business Logic | 중복 시 신청자 목록 추가 | P0 | 소셜 경험 |
| Business Logic | Track URI 기준 중복 판단 | P0 | 정확성, 유연성 |
| Business Logic | 재생 후 즉시 재추가 가능 | P0 | 자유로움 |
| Rate Limiting | 3곡 슬롯 방식 | P0 | 직관성 |
| Capacity | 50곡 max | P0 | 실용성 |
| Authority | 호스트만 순서 변경 | P1 | 큐레이션 권한 |
| Authority | 호스트 + 본인 삭제 | P1 | 유연성 |
| Filtering | 호스트 설정 | P1 | 상황별 대응 |
| Transparency | 전체 Queue 공개 | P1 | 투명성, 소셜 |
| UX | 미리듣기 제공 | P2 | 실수 방지 |
| Safety | 10분 제한 | P2 | 트롤링 방지 |
| Integration | Spotify 앱 무시 | P2 | 단순화 |
| Performance | 클라이언트 캐싱 | P2 | API 절약 |
| UX | 20개 + 무한 스크롤 | P2 | 균형 |

---

## Open Questions for Future Features

다음 항목들은 Feature 003 범위를 벗어나며, 추후 확장 기능으로 검토 예정:

1. **Upvote System**: 중복 신청 시 우선순위 자동 조정
2. **Guest Voting**: 게스트들이 투표로 다음 곡 결정
3. **AI-Powered Recommendations**: 세션 분위기에 맞는 곡 자동 추천
4. **Playlist Themes**: "90s Hip-Hop Only" 등 테마 제약
5. **Guest Contribution Stats**: "오늘 가장 많이 신청한 게스트" 뱃지

---

## Validation Checklist

✅ 모든 P0 질문에 명확한 결정 완료  
✅ 모든 P1 질문에 명확한 결정 완료  
✅ 모든 P2 질문에 명확한 결정 완료  
✅ 결정 간 충돌 없음 (일관성 검증 완료)  
✅ 모든 결정에 명확한 근거 문서화  
✅ Constitution 원칙과 일치 (Session-First, Guest-Centric, Smart Curation)  
✅ Feature 001, 002와 의존성 명확히 정의  

---

## Next Steps

1. ✅ `spec.md` 작성 완료
2. ⬜ `checklists/requirements.md` 작성
3. ⬜ `contracts/README.md` 작성 (API 설계 준비)
4. ⬜ `/speckit.plan` 실행 (구현 계획 수립)

---

**Document Version**: 1.0.0  
**Status**: Approved  
**Ready for**: `/speckit.plan` phase  

---

## Appendix: Question Generation Process

이 clarification 세션은 다음 방법론을 따랐습니다:

1. **Constitution Review**: `.specify/memory/constitution.md` 원칙 검토
2. **Feature Context**: recommendation.md 및 PRD-ko.md 분석
3. **Dependency Analysis**: 001, 002 스펙 검토
4. **Risk Identification**: Spotify API 제약사항 파악
5. **Priority Scoring**: P0(Blocking) → P1(Important) → P2(Nice-to-Have)
6. **Decision Documentation**: 모든 선택지와 근거 명시

결과: **100% 질문 해결률**, **0 ambiguity** 달성 ✅
