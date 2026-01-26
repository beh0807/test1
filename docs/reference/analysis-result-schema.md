# 분석 결과 스키마

이미지 분석 결과의 타입 정의와 저장 형식.

## AnalysisResult (개별 아이템 분석 결과)

저장 위치: `data/analysis/items/{base_name}.json`

> **참고**: 동일 base_name을 가진 아이템(컬러 변형)은 첫 번째만 분석/저장됩니다.

```typescript
interface AnalysisResult {
  item_id: string;           // 아이템 고유 ID
  name: string;              // 아이템 이름
  metadata: ItemMetadata;    // CSV 메타데이터
  tags: Tags;                // Gemini 분석 결과
  analyzedAt: string;        // 분석 시각 (ISO 8601)
}
```

### ItemMetadata (CSV 메타데이터)

CSV의 모든 필드를 포함합니다.

```typescript
interface ItemMetadata {
  item_id: string;                    // 아이템 고유 ID
  name: string;                       // 아이템 이름
  release_date: string;               // 출시일 (YYYY-MM-DD)
  event_name: string;                 // 이벤트명 (store_exclusive 등)
  collection_name: string;            // 컬렉션명
  comment1: string;                   // 내부 메모 (GC, PHQ 등)
  game_item_id: string;               // 게임 내부 ID
  category: string;                   // CSV category 필드
  preview_category: string;           // 장비 슬롯 (TORSO, LEGS, ...)
  equipslot_id: string;               // 장비 슬롯 ID
  constraint_slotnames_block: string; // 블록 슬롯
  constraint_slotnames_hide: string;  // 숨김 슬롯
  analytic_category: string;          // 분석 카테고리 (skin.costume 등)
  item_type: string;                  // CSV item_type (costume, gear 등)
  base_name: string;                  // 시리즈 기본 이름 (예: UE_Body_C_01)
}
```

### Tags (Gemini 분석 결과)

```typescript
interface Tags {
  // 설명
  description: string;       // 영문 설명 (1-2문장)
  description_ko: string;    // 한국어 설명

  // 필수 속성
  item_type: string;         // 아이템 유형 (슬롯별 허용 값)
  color: string;             // 주요 색상
  pattern: string;           // 패턴 유형

  // 선택 속성 (null 가능)
  secondary_colors: string[];// 보조 색상
  palette: string | null;    // 색감/톤
  fit: string | null;        // 핏/실루엣
  neckline: string | null;   // 넥라인 (상의)
  sleeve: string | null;     // 소매 (상의)
  texture: string | null;    // 질감
  style: string | null;      // 스타일 테마
  era: string | null;        // 시대/분위기
  formality: string | null;  // 격식
  condition: string | null;  // 상태

  // 다중 값 속성
  material: string[];        // 소재 목록
  feature: string[];         // 디테일/특징
  accessory: string[];       // 부착 액세서리
  mood: string[];            // 분위기 키워드 (3-5개)
}
```

## 예시 데이터

```json
{
  "item_id": "1708001",
  "name": "Dirty Tank-top (White)",
  "metadata": {
    "item_id": "1708001",
    "name": "Dirty Tank-top (White)",
    "release_date": "2018-01-01",
    "event_name": "",
    "collection_name": "",
    "comment1": "",
    "game_item_id": "Item_UE_Body_C_01_C",
    "category": "Body",
    "preview_category": "TORSO",
    "equipslot_id": "Torso",
    "constraint_slotnames_block": "",
    "constraint_slotnames_hide": "",
    "analytic_category": "skin.costume",
    "item_type": "costume",
    "base_name": "UE_Body_C_01"
  },
  "tags": {
    "description": "A classic black leather jacket with silver zipper details and minimal design.",
    "description_ko": "실버 지퍼 디테일과 미니멀한 디자인의 클래식 블랙 레더 재킷.",
    "item_type": "jacket",
    "color": "black",
    "secondary_colors": ["silver"],
    "palette": "dark",
    "pattern": "solid",
    "fit": "regular",
    "neckline": "collar",
    "sleeve": "long-sleeve",
    "material": ["leather"],
    "texture": "smooth",
    "style": "street",
    "era": "modern",
    "formality": "informal",
    "condition": "new",
    "feature": ["zipper", "pocket"],
    "accessory": [],
    "mood": ["edgy", "stylish", "rugged"]
  },
  "analyzedAt": "2026-01-25T14:30:00.000+09:00"
}
```

## NewValuesLog (새 값 감지 로그)

저장 위치: `data/feedback/new-values-log.json`

flexible 모드 속성에서 사전에 없는 새 값이 감지되면 기록.

- **중간 저장**: 새 값이 처음 발견될 때마다 values 배열만 저장 (I/O 최소화)
- **최종 저장**: 분석 완료 시 summary 섹션 추가 (개수, 타임스탬프)

```typescript
interface NewValuesLog {
  session: {
    script: string;          // 실행 스크립트 (analyze:base, analyze:all, ...)
  };
  values: NewValueEntry[];
  summary?: {                // 분석 완료 시에만 추가
    timestamp: string;       // 완료 시각 (KST, +09:00)
    analyzed: number;        // 분석 완료 수
    total: number;           // 전체 대상 수
    new_values_count: number;// 새 값 종류 수
    value_counts: ValueCount[];
  };
}

interface NewValueEntry {
  base_name: string;         // 최초 발견 아이템
  new_value: {
    [attr: string]: string;  // { "mood": "새로운값" }
  };
}

interface ValueCount {
  key: string;               // "attr:value" 형식
  count: number;             // 발견 횟수
}
```

## 새 값 감지 로직

```typescript
const flexibleAttrs = ["mood", "feature", "accessory", "item_type"];

function detectNewValues(tags: Tags, dict: TagDictionary): NewValue[] {
  const newValues: NewValue[] = [];

  for (const attr of flexibleAttrs) {
    const dictValues = dict[attr].values;  // 사전에 정의된 값들
    const tagValues = tags[attr];          // 분석 결과 값들

    for (const value of tagValues) {
      // 소문자로 비교
      if (!dictValues.includes(value.toLowerCase())) {
        newValues.push({ attr, value });
      }
    }
  }

  return newValues;
}
```

## 실행 로그

저장 위치: `logs/{script}-{timestamp}.json`

```typescript
interface ExecutionLog {
  script: string;
  startedAt: string;
  completedAt: string;
  summary: {
    total_duration_ms: number;
    items_analyzed: number;
    success_count: number;
    error_count: number;
    avg_duration_ms: number;
    min_duration_ms: number;
    max_duration_ms: number;
    outliers_count: number;
  };
  timings: TimingRecord[];
  outliers: TimingRecord[];  // 평균의 2배 초과
}

interface TimingRecord {
  item_id: string;
  name: string;
  duration_ms: number;
}
```
