# 이미지 분석 프롬프트 템플릿

PUBG 아이템 이미지를 Gemini로 분석할 때 사용하는 프롬프트 정의.

## 프롬프트 구조

```
You are analyzing a PUBG game item image for a visual search system.
The item's equipment slot is: {preview_category}

## STRICT attributes (use ONLY these values):
{strict_attributes}

## FLEXIBLE attributes (prefer these values, but add new if clearly needed):
{flexible_attributes}

Analyze the image and return a JSON object with these attributes:

{response_schema}

For description: Describe the item's key visual characteristics - shape, color, distinctive features, and overall impression. Be concise but informative.

Return ONLY the JSON object, no additional text.
```

## 변수 설명

### `{preview_category}`
아이템의 장비 슬롯. CSV의 `preview_category`를 태그 사전 슬롯명으로 매핑.

| preview_category | 슬롯명 |
|-----------------|--------|
| TORSO | Torso |
| LEGS | Legs |
| OUTER | Outer |
| FEET | Feet |
| HEAD | Head |
| HANDS | Hands |
| MASK | Mask |
| GLASSES | Eyes |
| BACKPACK | Backpack |
| HELMET | Helmet |
| VEST | Vest |
| BELT | Belt |
| JAMMERPACK | Jammerpack |

### `{strict_attributes}`
`tag-dictionary.json`에서 `mode: "strict"` 속성들을 동적으로 생성.

**생성 규칙:**
```
- {attr_name}: [{values}]
- {attr_name}: [{values}] ({special_hint})  // special_hint가 있는 경우
```

**예시:**
```
- color: [beige, black, blue, brown, ...]
- pattern: [camouflage, check, colorblock, ...]
- material: [cotton, denim, ...] (특수 소재 발견 시 'special' 사용)
- item_type: [jacket, coat, vest, ...]  // 슬롯별로 다름
```

### `{flexible_attributes}`
`tag-dictionary.json`에서 `mode: "flexible"` 속성들.

**생성 규칙:**
```
- {attr_name}: [{values}] (can add new values if needed)
```

**예시:**
```
- mood: [active, combat, comfortable, ...] (can add new values if needed)
- feature: [belt, button, embroidery, ...] (can add new values if needed)
- accessory: [badge, band, chain, ...] (can add new values if needed)
```

### `{response_schema}`
기대하는 JSON 응답 구조.

```json
{
  "description": "string (1-2 sentences describing the item's visual appearance in English)",
  "description_ko": "string (same description in Korean)",
  "item_type": "string (from allowed values for {preview_category})",
  "color": "string (primary color)",
  "secondary_colors": ["array of secondary colors"],
  "palette": "string",
  "pattern": "string",
  "fit": "string or null",
  "neckline": "string or null (for tops)",
  "sleeve": "string or null (for tops)",
  "material": ["array of materials"],
  "texture": "string or null",
  "style": "string",
  "era": "string",
  "formality": "string",
  "condition": "string",
  "feature": ["array of features"],
  "accessory": ["array of accessories or empty"],
  "mood": ["array of 3-5 mood keywords"]
}
```

## 프롬프트 생성 로직 (의사코드)

```typescript
function generatePrompt(dict: TagDictionary, slot: string): string {
  const strictAttrs: string[] = [];
  const flexibleAttrs: string[] = [];

  for (const [key, attr] of Object.entries(dict)) {
    if (key === "_meta") continue;

    // item_type은 슬롯별로 처리
    if (key === "item_type") {
      const slotValues = attr[slot];  // 해당 슬롯의 허용 값
      strictAttrs.push(`- item_type: [${slotValues.join(", ")}]`);
      continue;
    }

    const hint = attr.special_hint ? ` (${attr.special_hint})` : "";

    if (attr.mode === "strict") {
      strictAttrs.push(`- ${key}: [${attr.values.join(", ")}]${hint}`);
    } else {  // flexible
      flexibleAttrs.push(`- ${key}: [${attr.values.join(", ")}] (can add new values if needed)`);
    }
  }

  return buildPromptTemplate(slot, strictAttrs, flexibleAttrs);
}
```

## API 호출 방식

```typescript
// Vertex AI SDK 사용
import { VertexAI } from "@google-cloud/vertexai";

const vertexAI = new VertexAI({
  project: "gcp-kdc-hackathon-project",
  location: "us-central1"
});

const model = vertexAI.getGenerativeModel({
  model: "gemini-2.0-flash-001"
});

// 이미지와 프롬프트 전송
const result = await model.generateContent({
  contents: [{
    role: "user",
    parts: [
      { inlineData: { mimeType: "image/png", data: base64ImageData } },
      { text: prompt }
    ]
  }]
});
```

## 응답 파싱

Gemini 응답에서 JSON 추출:

```typescript
const text = response.candidates?.[0]?.content?.parts?.[0]?.text || "";

// 코드 블록 내 JSON 추출 시도
const jsonMatch =
  text.match(/```json\s*([\s\S]*?)\s*```/) ||
  text.match(/```\s*([\s\S]*?)\s*```/) ||
  [null, text];

const jsonStr = jsonMatch[1] || text;
const tags = JSON.parse(jsonStr.trim());
```
