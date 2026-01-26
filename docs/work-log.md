# 작업 로그

## 2026-01-26

### [프로젝트] 패키지 구조 재편 + 분업 경계 문서화
- `packages/shared/` 생성: API contract 타입 (Item, SearchParams, SearchResponse)
- backend/frontend 타입 중복 제거 → shared에서 re-export
- 문서 추가:
  - `docs/architecture/package-structure.md` - 3패키지 구조
  - `docs/decisions/api-design.md` - API 설계 결정 (GET 유지, filter 로직)
  - `docs/decisions/division-of-labor.md` - 분업 경계, 변경 권한
- CLAUDE.md, PROJECT.md 업데이트

### [API] 자연어 검색 (LLM 쿼리 변환) 구현
- QueryTranslator 서비스 추가 (`services/query-translator.ts`)
- Gemini 2.0 Flash로 자연어 → 태그 필터 변환
- `/api/search?mode=natural` 옵션 추가
- 변환 결과 응답에 `translation` 필드 포함 (투명성)
- 캐싱: 동일 쿼리 100개까지 메모리 캐시
- Fallback: Gemini 실패 시 기존 텍스트 검색
- `docs/prompts/query-translation-prompt.md` 프롬프트 문서화

## 2026-01-25

### [분석 스크립트] 메타데이터 확장 및 파일명 변경
- ItemMetadata에 CSV 전체 필드 추가 (release_date, event_name, collection_name, comment1, game_item_id, constraint_slotnames_block, constraint_slotnames_hide, analytic_category, item_type)
- 저장 파일명 변경: `{item_id}.json` → `{base_name}.json`
- base_name 중복 시 첫 번째 아이템만 분석 (동일 이미지 컬러 변형 스킵)
- `getAnalyzedItemIds()` → `getAnalyzedBaseNames()` 함수 변경

### [API] 검색 기능 구현
- 텍스트 검색: name, description, description_ko, 태그 필드
- 쿼리 정규화: 동의어 확장 (자켓↔재킷 등)
- `docs/architecture/search-engine.md` 아키텍처 문서 추가

### [프로젝트] UI 문서 분리
- `docs/architecture/frontend-ui.md`: 설계 원칙, 컴포넌트 구조, 데이터 흐름
- `docs/prompts/frontend-ui-prompt.md`: 구현 스펙 (스타일 값, CSS 변수, 레이아웃)

### [태그 사전] patch 속성 이동
- accessory → feature로 이동 (디테일/특징에 더 적합)

### [프로젝트] 분석 스크립트 재현용 문서 추가
- `docs/prompts/image-analysis-prompt.md`: Gemini 프롬프트 템플릿
- `docs/reference/analysis-result-schema.md`: 분석 결과 타입/저장 형식
- CLAUDE.md에 상세 스펙 문서 참조 추가

### [분석 스크립트] new-values-log timestamp를 KST로 변경
- 모든 분석 스크립트에 `getKSTTimestamp()` 함수 추가
- UTC → KST (+09:00) 포맷으로 기록

### [분석 스크립트] analyze:base 개별 파일 저장 방식 변경
- base-results.json 단일 파일 → items/{id}.json 개별 파일
- 증분 분석 지원 (이미 분석된 아이템 스킵)
- analyze:all과 동일한 저장 패턴

### [프로젝트] 프론트엔드 아키텍처 문서 통합
- `docs/architecture/frontend.md` 생성 (UI 설계 문서 기반)
- Backend-Detachable 설계, SearchClient 인터페이스
- tag-dictionary.json → 도메인 스키마 매핑
- Disjunctive Faceting, 이미지 서빙 정의
- CLAUDE.md에 프론트엔드 섹션 추가

### [프로젝트] Claude 규칙 파일 구성
- `.claude/rules.md` 생성 (규칙 누적용)
- CLAUDE.md에 참조 링크만 유지

### [분석 스크립트] 새 값 로그 구조 개선
- 세션 정보 상단 추가 (script, timestamp, analyzed/total, new_values_count)
- 중복 값 제거 + count 필드 추가
- item_info, timestamp 제거하여 간소화

### [태그 사전] 중복 값 정리
- formality: casual → informal
- mood: casual, chic, fancy, neat 제거 (15→11개)
- feature: belt → built-in-belt

### [뷰어] 포트 충돌 처리 변경
- 자동 포트 변경 → 명확한 에러 메시지 + 종료
- Windows 프로세스 종료 명령 안내 추가

### [분석 스크립트] 중간 저장 간격 조정
- analyze:base, analyze:selected: 50개마다 중간 저장
- API 딜레이: 1000ms → 500ms

### [분석 스크립트] new-values-log 중간 저장 추가
- 새 값이 처음 발견될 때마다 중간 저장 (I/O 최소화)
- summary 섹션 분리: 개수(value_counts)와 타임스탬프는 분석 완료 시에만 저장
- values 배열에서 count 필드 제거 → summary.value_counts로 이동

### [태그 사전] material 값 통합
- cotton, polyester, linen → fabric으로 통합
- 이유: 이미지만으로 시각적 구분 불가 (knit, denim, leather 등은 구분 가능)
- 명확한 합성 소재(nylon, vinyl, enamel)는 유지

### [태그 사전] feature에 distressed 추가
- 의도적인 찢김/해진 디자인 (찢어진 청바지 등)
- condition:torn(손상 상태)과 구분

### [태그 사전] material 추가 정리
- silk 제거 → satin으로 통합 (satin은 직조 방식, 시각적 광택 표현)
- wool 제거 → knit이 시각적 특성 커버, 비니트 양모는 fabric으로

### [분석 스크립트] item_type flexible 모드 적용
- flexibleAttrs에 item_type 추가
- 사전에 없는 새 item_type 값도 new-values-log에 기록됨

### [분석 스크립트] 진행 로그 저장 + SIGINT 핸들러 추가
- 콘솔 로그를 메모리 버퍼에 저장
- 50개마다 중간 저장 (기존 결과 저장과 동기화)
- Ctrl+C 시 안전하게 저장 후 종료 (결과, 새 값, 진행 로그)
- 저장 위치: `logs/progress-{script}-{timestamp}.log`
