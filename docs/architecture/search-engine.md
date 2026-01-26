# Search Engine Architecture

## 검색 파이프라인

```
Query → [자연어 변환] → 텍스트 검색 → 필터 적용 → Facet 계산 → 페이지네이션
```

---

## 자연어 검색 (QueryTranslator)

`mode=natural` 시 Gemini로 자연어 → 필터 변환.

```
"털 가죽 자켓" → { feature: ["fur"], material: ["leather"], item_type: ["jacket"] }
```

- 프롬프트: `docs/prompts/query-translation-prompt.md` 참조
- 캐싱: 동일 쿼리 100개까지
- Fallback: 실패 시 텍스트 검색

---

## 텍스트 검색

### 검색 대상
- name, base_name, description, description_ko, 태그 값

### 동의어 확장
```typescript
'자켓' ↔ '재킷', '후드' ↔ '후디'
```

---

## 필터링

- **같은 필드 내**: OR
- **다른 필드 간**: AND

---

## Disjunctive Faceting

각 facet 필드별로 해당 필드 필터 제외 후 개수 계산.

```typescript
for (field of facetFields) {
  filtersWithoutField = { ...filters };
  delete filtersWithoutField[field];
  countValues(filter(items, filtersWithoutField), field);
}
```

---

## 페이지네이션

- 서버 사이드
- 기본 pageSize: 20, 최대: 100

---

## 파일 구조

```
packages/backend/src/
├── services/
│   ├── search-engine.ts     # SearchEngine
│   ├── query-translator.ts  # 자연어 변환
│   └── item-store.ts        # 데이터 로딩
├── routes/api.ts            # GET /api/search
└── types/index.ts
```

---

## API

상세 스펙: `docs/decisions/api-design.md` 참조
