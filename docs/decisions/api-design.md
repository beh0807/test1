# API 설계 결정

## 엔드포인트 목록 (MVP)

| Method | Endpoint | 용도 |
|--------|----------|------|
| GET | /api/search | 검색 + 필터링 |
| GET | /api/items/:id | 단건 조회 |
| GET | /api/images/:id | 이미지 스트리밍 |
| GET | /api/stats | 통계 |

## GET /api/search

### 결정: GET 유지 (POST 아님)
- **근거**:
  - 캐싱 가능, 북마크 가능, URL 공유 가능
  - filters는 `JSON.stringify()`로 query param 전달
  - URL 길이 제한(2048자) 내 충분히 동작
  - breaking change 방지

### Request (Query Params)
```
?query=검색어
&filters={"color":["red","blue"]}
&page=1
&pageSize=20
&mode=natural
```

### Response
```typescript
{
  items: Item[],
  total: number,
  facets: Facet[],
  translation?: {        // mode=natural일 때만
    original: string,
    filters: Record<string, string[]>,
    confidence: number
  }
}
```

## Filter 로직

### 필드간 관계
- **다른 필드 간**: AND (color + style → 둘 다 만족)

### 같은 필드 내 (필드별 차등)

| 필드 | 연산 | 예시 | 이유 |
|------|------|------|------|
| material | AND | ["leather", "fur"] → 둘 다 있는 아이템 | 조합 의도 |
| color | AND | ["red", "blue"] → 멀티컬러 아이템 | 단일색 드묾 |
| 그 외 | OR | ["casual", "street"] → 하나라도 | 탐색/확장 |

Disjunctive Faceting으로 필터 선택 시에도 다른 옵션 개수 유지.

## Pagination

- **방식**: page/pageSize (1-based)
- **기본값**: page=1, pageSize=20
- **최대**: pageSize ≤ 100

## Empty Query

- 빈 query → 전체 아이템 반환 (탐색 모드)

## Error 응답

### 현재 (MVP)
```json
{ "error": "Invalid search params" }
{ "error": "Item not found" }
```

### 향후 표준화 (예정)
```typescript
interface ApiError {
  error: {
    code: 'INVALID_PARAMS' | 'NOT_FOUND' | 'INTERNAL_ERROR';
    message: string;
  }
}
```
