# 분업 경계

## 담당 분배

| 담당 | 범위 | 주요 산출물 |
|------|------|-------------|
| A: 분석 | 이미지 분석 파이프라인 | data/analysis/items/*.json |
| B: API | Express 서버, 검색/통계 엔드포인트 | /api/* 라우트 |
| C: 프론트 | 검색 UI, 필터, 결과 그리드 | React 컴포넌트 |

## 패키지별 책임

| 패키지 | 책임 | 소유자 |
|--------|------|--------|
| **shared** | API contract 타입만 | 전원 (PR 필수) |
| **backend/src/scripts** | 분석 스크립트 | A |
| **backend/src/routes, services** | API 서버 | B |
| **frontend** | React SPA | C |

## 의존 관계

```
shared (타입/스키마)
    ↑
    ├── backend (A+B 사용)
    └── frontend (C 사용)

A(분석) → 데이터 생성 → B(API) → C(UI 연동)
                          ↑
                C는 Mock으로 선행 작업 가능
```

## 공유 자원 변경 규칙

| 파일/폴더 | 변경 권한 | 절차 |
|-----------|----------|------|
| packages/shared/* | 전원 | PR 필수, 1인 이상 확인 |
| tag-dictionary.json | 합의 후 | 공유 → 확인 → 커밋 |
| API 엔드포인트 | B 담당 | 스펙 변경 시 공지 |
| DB 스키마 | B 담당 | 마이그레이션 파일로 관리 |

## 인터페이스 계약

API 스펙은 `docs/decisions/api-design.md` 참조.
타입 정의는 `packages/shared/src/index.ts` 참조.

## Mock 전략 (C 담당)

프론트엔드는 API 완성 전 Mock으로 선행 개발 가능:
1. **0건**: 빈 상태 UI 테스트
2. **다건**: 그리드 레이아웃 확인
3. **에러**: 에러 바운더리 테스트
4. **지연**: 로딩 스피너 확인

`SearchClient` 인터페이스를 통해 Mock/API 전환.
