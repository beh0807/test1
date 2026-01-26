# 문서 구조 가이드

## 원칙

1. **Single Source of Truth**: 중복 금지, 참조로 연결
2. **얇게 유지**: 코드가 source of truth면 문서화 불필요
3. **역할 분리**: 각 위치에 한 가지 목적의 문서만

---

## 문서 위치별 역할

| 위치 | 역할 | 예시 |
|------|------|------|
| **PROJECT.md** | 프로젝트 개요 (1페이지) | 목표, 기술스택, 폴더구조 |
| **CLAUDE.md** | AI 작업 제약사항 | 외부 경로, 태그 규칙, 스크립트 명령어 |
| **docs/architecture/** | 시스템 설계 (how) | 컴포넌트 관계, 데이터 흐름 |
| **docs/decisions/** | 설계 결정 (why) | API 방식 선택 근거, 분업 경계 |
| **docs/prompts/** | AI 프롬프트 템플릿 | Gemini 호출 프롬프트 |
| **docs/reference/** | 참조 스키마 | 분석 결과 형식, CSV 필드 정의 |
| **docs/guides/** | 운영 가이드 | 셋업, 트러블슈팅 |

---

## 중복 방지 규칙

### 코드와 문서
- 스타일 값, 설정 → 코드(uiConfig.ts)가 source of truth
- 타입 정의 → 코드(types/)가 source of truth
- 문서는 구조와 의도만 설명

### 문서 간
- 스크립트 명령어 → CLAUDE.md 단일 위치
- API 스펙 → docs/decisions/api-design.md 단일 위치
- 다른 문서는 참조 링크로 연결

---

## 문서 작성 체크리스트

새 문서 작성 전:
- [ ] 이미 다른 문서에 있는 내용인가?
- [ ] 코드가 source of truth인 내용인가?
- [ ] 적절한 위치(폴더)인가?

기존 문서 수정 시:
- [ ] 다른 문서와 중복 발생하는가?
- [ ] 참조 링크가 유효한가?

---

## 폴더 구조 철학

> 상세 원칙: `docs/decisions/folder-structure-philosophy.md` 참조

- **수동 vs 자동**: 같은 폴더에 두지 않음
- **upstream → downstream**: 의존 방향 단방향
- **삭제 가능 여부**: 재생성 가능한 데이터는 별도 관리
