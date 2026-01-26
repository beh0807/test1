# CLAUDE.md

## 규칙
- TypeScript strict, ESM (import.meta.url 사용)
- pnpm workspaces
- 한국어 주석/커밋
- 상세 작업 규칙: .claude/rules/00-working-agreement.md

## 외부 데이터 (읽기 전용)
```
C:\Users\e.baek\2026-AI-HKT\
├── raw\item_images\           # PNG 이미지
├── raw\item-character.csv     # 메타데이터
└── vocabulary\tag-dictionary.json  # 태그 사전
```

## 태그 사전 규칙
- **strict**: color, palette, style 등 → 사전 값만 사용
- **flexible**: mood, feature 등 → 새 값 허용, new-values-log에 기록
- item_type: 슬롯별 허용 값 상이

## 환경 변수
```
GCP_PROJECT_ID=gcp-kdc-hackathon-project
GCP_LOCATION=us-central1
```

## 패키지 구조
```
packages/
├── shared/    # API contract 타입 (@pubg-search/shared)
├── backend/   # Express 서버 + 분석 스크립트
└── frontend/  # React SPA
```
의존성: shared ← backend, frontend (단방향)

## 분업 경계
| 담당 | 폴더 | 책임 |
|------|------|------|
| A | backend/src/scripts | 분석 파이프라인 |
| B | backend/src/routes, shared | API 서버 |
| C | frontend | UI |

## 참조 문서
| 문서 | 내용 |
|------|------|
| PROJECT.md | 목표, 기능, 스택 |
| docs/architecture/package-structure.md | 패키지 구조 |
| docs/decisions/api-design.md | API 설계 결정 |
| docs/decisions/division-of-labor.md | 분업 경계 |
| docs/prompts/image-analysis-prompt.md | Gemini 프롬프트 |
| docs/reference/analysis-result-schema.md | 분석 결과 스키마 |
| docs/architecture/frontend.md | 프론트 아키텍처 |
| docs/architecture/search-engine.md | 검색 엔진 |