/**
 * 자연어 쿼리 → 태그 필터 변환 서비스
 * Gemini를 사용하여 자연어 검색어를 태그 기반 필터로 변환
 */

import "dotenv/config";
import { VertexAI } from "@google-cloud/vertexai";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

// === 경로 설정 ===
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const VOCABULARY_PATH = "C:\\Users\\e.baek\\2026-AI-HKT\\vocabulary\\tag-dictionary.json";

// === Vertex AI 설정 ===
const PROJECT_ID = process.env.GCP_PROJECT_ID || "gcp-kdc-hackathon-project";
const LOCATION = process.env.GCP_LOCATION || "us-central1";

const vertexAI = new VertexAI({ project: PROJECT_ID, location: LOCATION });
const model = vertexAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });

// === 타입 정의 ===
export interface TranslatedQuery {
  filters: Record<string, string[]>;
  textQuery?: string;  // 필터로 변환 안 된 부분 (아이템 이름 등)
  confidence: number;  // 0.0 ~ 1.0
}

interface TagDictionary {
  [key: string]: {
    values?: string[];
    [slot: string]: string[] | string | undefined;
  };
}

// === 캐시 (동일 쿼리 반복 호출 방지) ===
const queryCache = new Map<string, TranslatedQuery>();
const CACHE_MAX_SIZE = 100;

// === 태그 사전 로드 ===
let tagDictionary: TagDictionary | null = null;

function loadTagDictionary(): TagDictionary {
  if (tagDictionary) return tagDictionary;
  const content = fs.readFileSync(VOCABULARY_PATH, "utf-8");
  tagDictionary = JSON.parse(content);
  return tagDictionary!;
}

// === 프롬프트 생성 ===
function buildPrompt(query: string): string {
  const dict = loadTagDictionary();

  // 필터 가능한 속성과 값 추출
  const filterInfo: string[] = [];

  // 단일 값 속성
  const singleAttrs = ['color', 'palette', 'pattern', 'fit', 'neckline', 'sleeve',
                       'texture', 'style', 'era', 'formality', 'condition'];
  for (const attr of singleAttrs) {
    if (dict[attr]?.values) {
      filterInfo.push(`- ${attr}: [${dict[attr].values!.join(', ')}]`);
    }
  }

  // 다중 값 속성
  const multiAttrs = ['material', 'feature', 'accessory', 'mood'];
  for (const attr of multiAttrs) {
    if (dict[attr]?.values) {
      filterInfo.push(`- ${attr} (다중 선택 가능): [${dict[attr].values!.join(', ')}]`);
    }
  }

  // item_type (슬롯별)
  const itemTypeEntry = dict['item_type'];
  if (itemTypeEntry) {
    const slots = ['Eyes', 'Feet', 'Hands', 'Head', 'Legs', 'Mask', 'Outer', 'Torso',
                   'Backpack', 'Belt', 'Helmet', 'Jammerpack', 'Vest'];
    const itemTypes = new Set<string>();
    for (const slot of slots) {
      const values = itemTypeEntry[slot];
      if (Array.isArray(values)) {
        values.forEach(v => itemTypes.add(v));
      }
    }
    filterInfo.push(`- item_type: [${[...itemTypes].join(', ')}]`);
  }

  // preview_category (슬롯)
  filterInfo.push(`- preview_category (장비 슬롯): [HEAD, TORSO, LEGS, OUTER, FEET, HANDS, MASK, EYES, BACKPACK, HELMET, VEST, BELT]`);

  return `당신은 PUBG 게임 아이템 검색 쿼리 분석기입니다.
사용자의 자연어 검색어를 분석하여 필터 조건으로 변환하세요.

## 사용 가능한 필터
${filterInfo.join('\n')}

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

입력: "빨간 반바지"
출력: {"filters":{"color":["red"],"item_type":["shorts"]},"confidence":0.9}

입력: "청바지"
출력: {"filters":{"material":["denim"],"item_type":["jeans"]},"confidence":0.85}

입력: "후드티"
출력: {"filters":{"item_type":["hoodie"]},"confidence":0.9}

입력: "공포 분위기 찢어진 옷"
출력: {"filters":{"mood":["scary"],"condition":["torn"]},"confidence":0.8}

입력: "Dirty Tank-top"
출력: {"filters":{},"textQuery":"Dirty Tank-top","confidence":0.7}

입력: "사이버펑크 헬멧"
출력: {"filters":{"style":["sci-fi"],"preview_category":["HELMET"]},"confidence":0.85}

입력: "털 가죽 자켓"
출력: {"filters":{"feature":["fur"],"material":["leather"],"item_type":["jacket"]},"confidence":0.9}

입력: "퍼 코트"
출력: {"filters":{"feature":["fur"],"item_type":["coat"]},"confidence":0.85}

입력: "털 달린 후드"
출력: {"filters":{"feature":["fur"],"item_type":["hoodie"]},"confidence":0.85}

입력: "${query}"
출력:`;
}

// === 응답 파싱 ===
function parseResponse(response: string): TranslatedQuery | null {
  try {
    // JSON 부분만 추출 (마크다운 코드블록 제거)
    let jsonStr = response.trim();
    if (jsonStr.startsWith('```')) {
      jsonStr = jsonStr.replace(/^```(?:json)?\s*/, '').replace(/\s*```$/, '');
    }

    const parsed = JSON.parse(jsonStr);

    // 유효성 검사
    if (typeof parsed.filters !== 'object') {
      return null;
    }

    return {
      filters: parsed.filters || {},
      textQuery: parsed.textQuery || undefined,
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5
    };
  } catch {
    console.error('[QueryTranslator] JSON 파싱 실패:', response);
    return null;
  }
}

// === 메인 함수 ===
export async function translateQuery(query: string): Promise<TranslatedQuery> {
  // 빈 쿼리 처리
  const trimmedQuery = query.trim();
  if (!trimmedQuery) {
    return { filters: {}, confidence: 1.0 };
  }

  // 캐시 확인
  if (queryCache.has(trimmedQuery)) {
    return queryCache.get(trimmedQuery)!;
  }

  try {
    const prompt = buildPrompt(trimmedQuery);

    const result = await model.generateContent({
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.1,  // 일관된 응답
        maxOutputTokens: 500,
      }
    });

    const response = result.response;
    const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';

    const translated = parseResponse(text);

    if (translated) {
      // 캐시 저장 (최대 크기 관리)
      if (queryCache.size >= CACHE_MAX_SIZE) {
        const firstKey = queryCache.keys().next().value;
        if (firstKey) queryCache.delete(firstKey);
      }
      queryCache.set(trimmedQuery, translated);

      console.log(`[QueryTranslator] "${trimmedQuery}" → filters:`, translated.filters);
      return translated;
    }
  } catch (error) {
    console.error('[QueryTranslator] Gemini 호출 실패:', error);
  }

  // 실패 시 fallback: 원본 쿼리를 textQuery로
  return {
    filters: {},
    textQuery: trimmedQuery,
    confidence: 0.0
  };
}

// === 캐시 초기화 (테스트용) ===
export function clearCache(): void {
  queryCache.clear();
}
