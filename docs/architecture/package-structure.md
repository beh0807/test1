# 패키지 구조

## 개요
Monorepo with pnpm workspace. 3개 패키지로 책임 분리.

## 패키지

### @pubg-search/shared
- **역할**: API contract 타입 정의
- **내용**: Item, SearchParams, SearchResponse, Facet, FacetValue
- **특징**: 빌드 없이 소스 직접 참조 (Vite/tsx가 각자 트랜스파일)

### backend
- **역할**: Express 서버 + 분석 스크립트
- **주요 모듈**:
  - `routes/api.ts` - REST API 엔드포인트
  - `services/search-engine.ts` - 검색, 필터링, Faceting
  - `services/item-store.ts` - 아이템 데이터 로딩
  - `scripts/` - Gemini 이미지 분석

### frontend
- **역할**: React SPA
- **주요 모듈**:
  - `services/SearchClient.ts` - 검색 인터페이스
  - `services/ApiSearchClient.ts` - HTTP 구현
  - `config/uiConfig.ts` - UI 설정

## 의존성 방향
```
shared ← backend
shared ← frontend
(단방향, shared는 외부 의존 없음)
```

## 폴더 구조
```
packages/
├── shared/
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       └── index.ts       # API contract 타입
├── backend/
│   ├── package.json
│   └── src/
│       ├── types/index.ts # shared re-export + backend 전용
│       ├── routes/
│       ├── services/
│       └── scripts/
└── frontend/
    ├── package.json
    └── src/
        ├── contracts/types.ts  # shared re-export
        ├── services/
        └── config/
```

## 타입 공유 방식
- shared 패키지에서 인터페이스 정의
- backend/frontend에서 `export type { ... } from '@pubg-search/shared'`로 re-export
- backend 전용 타입(FilterField, TranslatedQuery)은 backend에서만 정의
