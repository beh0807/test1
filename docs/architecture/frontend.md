# Frontend Architecture

## 설계 원칙

### Backend-Detachable
`SearchClient` 인터페이스로 Mock/API 전환 가능.
```
SearchClient (interface)
├── MockSearchClient  // 테스트용
└── ApiSearchClient   // 실제 API
```

### Central Configuration
스타일 값은 `uiConfig.ts`에서 관리 → CSS 변수로 주입.

### Disjunctive Faceting
필터 선택 시에도 다른 옵션 개수 유지. 초기 facet 캐시 후 병합.

### Category-Type Linking
`preview_category` 선택 시 해당 `item_type`만 표시. `TYPE_BY_CATEGORY` 매핑 사용.

---

## 데이터 계약

타입 정의: `packages/shared/src/index.ts` 참조
- Item, ItemMetadata, ItemTags
- SearchParams, SearchResponse, Facet, FacetValue

---

## 컴포넌트 구조

```
App
├── Header
├── SearchRow (검색바)
├── ToolbarRow (아이템 수, 정렬)
├── SuggestedTags
├── Content
│   ├── Sidebar → FacetGroup[] → FacetValueItem[]
│   └── Main
│       ├── ActiveFilters
│       ├── ItemGrid → ItemCard[]
│       └── Pagination
└── ItemDetailModal
```

---

## 상태 관리

| State | 용도 |
|-------|------|
| `params` | 검색 파라미터 (filters, page) |
| `response` | API 응답 (items, total, facets) |
| `cachedFacets` | 초기 facet 캐시 |
| `sortBy` | 클라이언트 정렬 |
| `selectedItem` | 모달 표시 아이템 |

---

## 데이터 흐름

```
User Action → setParams() → search() → API
                                  ↓
                            setResponse()
                                  ↓
                         facet 캐시 병합
                                  ↓
                              UI Render
```

---

## 파일 구조

```
packages/frontend/src/
├── App.tsx, App.css
├── config/uiConfig.ts    # 설정 + TYPE_BY_CATEGORY
├── contracts/types.ts    # shared re-export
└── services/
    ├── SearchClient.ts
    └── ApiSearchClient.ts
```

---

## 반응형

| Breakpoint | Grid | Sidebar |
|------------|------|---------|
| > 1600px | 10열 | O |
| > 1280px | 8열 | O |
| > 960px | 6열 | O |
| ≤ 640px | 2열 | X |
