# Query Translation Prompt

자연어 검색 쿼리를 태그 필터로 변환하는 Gemini 프롬프트.

## 목적
사용자의 자연어 검색어(한국어/영어)를 태그 사전 기반 필터 JSON으로 변환.

## 프롬프트 구조

```
당신은 PUBG 게임 아이템 검색 쿼리 분석기입니다.
사용자의 자연어 검색어를 분석하여 필터 조건으로 변환하세요.

## 사용 가능한 필터
- color: [beige, black, blue, brown, ...]
- palette (다중 선택 가능): [bright, dark, midtone, ...]
- style: [casual, fantasy, formal, military, ...]
- item_type: [jacket, shirt, pants, boots, ...]
- material (다중 선택 가능): [leather, denim, fabric, ...]
- mood (다중 선택 가능): [combat, stylish, rugged, ...]
- preview_category (장비 슬롯): [HEAD, TORSO, LEGS, ...]
... (태그 사전 전체 값)

## 규칙
1. 검색어에서 명확히 파악 가능한 속성만 추출
2. 모호하거나 확실하지 않으면 해당 필터 생략
3. 아이템 이름이나 시리즈명처럼 보이면 textQuery에 포함
4. confidence는 추출 확신도 (0.0~1.0)

## 출력 형식 (JSON만 출력)
{"filters":{"속성명":["값"]},"textQuery":"필터 외 검색어","confidence":0.9}

## 예시
입력: "군인 스타일 검은색 자켓"
출력: {"filters":{"style":["military"],"color":["black"],"item_type":["jacket"]},"confidence":0.95}

입력: "{사용자 쿼리}"
출력:
```

## 동적 필터 목록 생성

프롬프트는 `tag-dictionary.json`에서 필터 목록을 동적으로 생성합니다.

```typescript
// 단일 값 속성
const singleAttrs = ['color', 'palette', 'pattern', 'fit', ...];

// 다중 값 속성
const multiAttrs = ['material', 'feature', 'accessory', 'mood'];

// item_type (슬롯별 유니온)
const itemTypes = new Set<string>();
for (const slot of slots) {
  dict['item_type'][slot].forEach(v => itemTypes.add(v));
}
```

## 모델 설정

- **모델**: `gemini-2.0-flash-001`
- **temperature**: 0.1 (일관된 응답)
- **maxOutputTokens**: 500

## 캐싱

- 동일 쿼리 반복 호출 방지 (메모리 캐시)
- 최대 100개 쿼리 캐시
- LRU 방식 제거

## 예시 변환 결과

| 입력 | 변환 필터 | confidence |
|------|-----------|------------|
| 군인 스타일 검은색 자켓 | `{style:["military"],color:["black"],item_type:["jacket"]}` | 0.95 |
| 빨간 반바지 | `{color:["red"],item_type:["shorts"]}` | 0.9 |
| 청바지 | `{material:["denim"],item_type:["jeans"]}` | 0.85 |
| 후드티 | `{item_type:["hoodie"]}` | 0.9 |
| 공포 분위기 찢어진 옷 | `{mood:["scary"],condition:["torn"]}` | 0.8 |
| Dirty Tank-top | `{textQuery:"Dirty Tank-top"}` | 0.7 |

## API 사용

```
GET /api/search?query=군인+스타일+자켓&mode=natural
```

응답에 `translation` 필드 포함:
```json
{
  "items": [...],
  "total": 2,
  "facets": [...],
  "translation": {
    "original": "군인 스타일 자켓",
    "filters": {"style":["military"],"item_type":["jacket"]},
    "textQuery": null,
    "confidence": 0.9
  }
}
```

## Fallback 처리

1. Gemini 호출 실패 → 원본 쿼리로 텍스트 검색
2. JSON 파싱 실패 → 원본 쿼리로 텍스트 검색
3. confidence 0.0 → 필터 변환 실패 표시
