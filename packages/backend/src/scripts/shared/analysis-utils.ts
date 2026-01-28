/**
 * 분석 스크립트 공통 모듈
 * - 타입 정의, 유틸리티 함수, 로그 저장 로직
 * - 스크립트별 차이: 아이템 선택 로직, 출력 방식만 다름
 */

import "dotenv/config";
import { VertexAI } from "@google-cloud/vertexai";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

// === 경로 설정 ===
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const IMAGE_DIR = "C:\\Users\\e.baek\\2026-AI-HKT\\raw\\item_images";
export const CSV_PATH = "C:\\Users\\e.baek\\2026-AI-HKT\\raw\\item-character.csv";
export const VOCABULARY_PATH = "C:\\Users\\e.baek\\2026-AI-HKT\\vocabulary\\tag-dictionary.json";

export const PROJECT_ROOT = path.resolve(__dirname, "../../../../..");
export const DATA_DIR = path.join(PROJECT_ROOT, "data");
export const LOGS_DIR = path.join(PROJECT_ROOT, "logs");
export const ITEMS_DIR = path.join(DATA_DIR, "analysis", "items");
export const NEW_VALUES_LOG_PATH = path.join(DATA_DIR, "feedback", "new-values-log.json");

// === Vertex AI 설정 ===
const PROJECT_ID = process.env.GCP_PROJECT_ID || "gcp-kdc-hackathon-project";
const LOCATION = process.env.GCP_LOCATION || "us-central1";

const vertexAI = new VertexAI({ project: PROJECT_ID, location: LOCATION });
const model = vertexAI.getGenerativeModel({ model: "gemini-2.0-flash-001" });

// === 타입 정의 ===
export interface DictAttribute {
  type: string;
  mode: "strict" | "flexible";
  description: string;
  values?: string[];
  special_hint?: string;
  [key: string]: unknown;
}

export interface TagDictionary {
  _meta: Record<string, unknown>;
  [key: string]: DictAttribute | Record<string, unknown>;
}

export interface ItemMetadata {
  item_id: string;
  name: string;
  release_date: string;
  event_name: string;
  collection_name: string;
  comment1: string;
  game_item_id: string;
  category: string;
  preview_category: string;
  equipslot_id: string;
  constraint_slotnames_block: string;
  constraint_slotnames_hide: string;
  analytic_category: string;
  item_type: string;
  base_name: string;
}

export interface AnalysisResult {
  item_id: string;
  name: string;
  metadata: ItemMetadata;
  tags: Record<string, unknown>;
  proposed_tags?: Record<string, string[]>;
  normalization_log?: NormalizationLogEntry[];
  analyzedAt: string;
}

export interface DetectedNewValue {
  base_name: string;
  attr: string;
  value: string;
}

export interface TimingRecord {
  item_id: string;
  name: string;
  duration_ms: number;
}

interface NewValueEntry {
  base_name: string;
  new_value: Record<string, string>;
}

interface ValueCount {
  key: string;
  count: number;
}

interface NewValuesLog {
  session: { script: string };
  values: NewValueEntry[];
  summary?: {
    timestamp: string;
    analyzed: number;
    total: number;
    new_values_count: number;
    value_counts: ValueCount[];
  };
}

// === 정규화 타입 ===
export interface NormalizationLogEntry {
  action: "moved" | "removed" | "discarded" | "proposed";
  value: string;
  from?: string;
  to?: string;
  reason: string;
}

export interface NormalizationResult {
  tags: Record<string, unknown>;
  proposed_tags: Record<string, string[]>;
  log: NormalizationLogEntry[];
}

// 충돌 해결 정책: 아래 값들은 era 우선 (기본은 style 우선)
const ERA_WINS_FOR: string[] = [];  // 예: ["vintage"] 추가 시 vintage는 era로 이동

// === 사전 로드 ===
export function loadDictionary(): TagDictionary {
  const content = fs.readFileSync(VOCABULARY_PATH, "utf-8");
  return JSON.parse(content);
}

// === CSV 파싱 ===
export function parseCSV(csvPath: string): Map<string, ItemMetadata> {
  const content = fs.readFileSync(csvPath, "utf-8");
  const lines = content.split("\n");
  const headers = lines[0].replace(/^\uFEFF/, "").split(",").map(h => h.trim());

  // 모든 컬럼 인덱스 추출
  const idx = (name: string) => headers.indexOf(name);

  const items = new Map<string, ItemMetadata>();

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map(v => v.trim());
    if (values.length > idx("item_id")) {
      const itemId = values[idx("item_id")];
      items.set(itemId, {
        item_id: itemId,
        name: values[idx("name")] || "",
        release_date: values[idx("release_date")] || "",
        event_name: values[idx("event_name")] || "",
        collection_name: values[idx("collection_name")] || "",
        comment1: values[idx("comment1")] || "",
        game_item_id: values[idx("game_item_id")] || "",
        category: values[idx("category")] || "",
        preview_category: values[idx("preview_category")] || "",
        equipslot_id: values[idx("equipslot_id")] || "",
        constraint_slotnames_block: values[idx("constraint_slotnames_block")] || "",
        constraint_slotnames_hide: values[idx("constraint_slotnames_hide")] || "",
        analytic_category: values[idx("analytic_category")] || "",
        item_type: values[idx("item_type")] || "",
        base_name: values[idx("base_name")] || "",
      });
    }
  }

  return items;
}

// === 슬롯 매핑 ===
function mapPreviewCategoryToSlot(previewCategory: string): string {
  const mapping: Record<string, string> = {
    "TORSO": "Torso", "LEGS": "Legs", "OUTER": "Outer", "FEET": "Feet",
    "HEAD": "Head", "HANDS": "Hands", "MASK": "Mask", "GLASSES": "Eyes",
    "BACKPACK": "Backpack", "HELMET": "Helmet", "VEST": "Vest",
    "BELT": "Belt", "JAMMERPACK": "Jammerpack",
  };
  return mapping[previewCategory.toUpperCase()] || previewCategory;
}

// === 프롬프트 생성 ===
function generatePrompt(dict: TagDictionary, previewCategory: string): string {
  const strictAttrs: string[] = [];
  const flexibleAttrs: string[] = [];

  for (const [key, attr] of Object.entries(dict)) {
    if (key === "_meta" || typeof attr !== "object" || !("mode" in attr)) continue;
    const a = attr as DictAttribute;

    if (key === "item_type") {
      const slotValues = (a as Record<string, unknown>)[previewCategory] as string[] | undefined;
      if (slotValues) strictAttrs.push(`- item_type: [${slotValues.join(", ")}]`);
      continue;
    }

    if (!a.values) continue;
    const hint = a.special_hint ? ` (${a.special_hint})` : "";

    if (a.mode === "strict") {
      strictAttrs.push(`- ${key}: [${a.values.join(", ")}]${hint}`);
    } else {
      flexibleAttrs.push(`- ${key}: [${a.values.join(", ")}] (can add new values if needed)`);
    }
  }

  return `You are analyzing a PUBG game item image for a visual search system.
The item's equipment slot is: ${previewCategory}

## STRICT attributes (use ONLY these values):
${strictAttrs.join("\n")}

## FLEXIBLE attributes (prefer these values, but add new if clearly needed):
${flexibleAttrs.join("\n")}

Analyze the image and return a JSON object with these attributes:

{
  "description": "string (1-2 sentences describing the item's visual appearance in English)",
  "description_ko": "string (same description in Korean)",
  "item_type": "string (from allowed values for ${previewCategory})",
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

For description: Describe the item's key visual characteristics - shape, color, distinctive features, and overall impression. Be concise but informative.

Return ONLY the JSON object, no additional text.`;
}

// === 이미지 분석 ===
export async function analyzeImage(
  imagePath: string,
  metadata: ItemMetadata,
  dict: TagDictionary
): Promise<{ result: AnalysisResult; newValues: DetectedNewValue[] }> {
  const imageBuffer = fs.readFileSync(imagePath);
  const imageData = imageBuffer.toString("base64");
  const slot = mapPreviewCategoryToSlot(metadata.preview_category);
  const prompt = generatePrompt(dict, slot);

  const result = await model.generateContent({
    contents: [{
      role: "user",
      parts: [
        { inlineData: { mimeType: "image/png", data: imageData } },
        { text: prompt },
      ],
    }],
  });

  const text = result.response.candidates?.[0]?.content?.parts?.[0]?.text || "";

  let rawTags: Record<string, unknown>;
  try {
    const jsonMatch = text.match(/```json\s*([\s\S]*?)\s*```/) ||
      text.match(/```\s*([\s\S]*?)\s*```/) || [null, text];
    rawTags = JSON.parse((jsonMatch[1] || text).trim());
  } catch {
    rawTags = { rawResponse: text };
  }

  // 태그 정규화
  const normalized = normalizeTags(rawTags, slot, dict);
  const tags = normalized.tags;

  const newValues = detectNewValues(tags, dict, metadata);

  return {
    result: {
      item_id: metadata.item_id,
      name: metadata.name,
      metadata,
      tags,
      proposed_tags: Object.keys(normalized.proposed_tags).length > 0 ? normalized.proposed_tags : undefined,
      normalization_log: normalized.log.length > 0 ? normalized.log : undefined,
      analyzedAt: new Date().toISOString(),
    } as AnalysisResult,
    newValues,
  };
}

// === 새 값 감지 ===
function detectNewValues(
  tags: Record<string, unknown>,
  dict: TagDictionary,
  metadata: ItemMetadata
): DetectedNewValue[] {
  const newValues: DetectedNewValue[] = [];
  const flexibleAttrs = ["mood", "feature", "accessory", "item_type"];

  for (const attr of flexibleAttrs) {
    const dictAttr = dict[attr] as DictAttribute | undefined;
    if (!dictAttr?.values) continue;

    const tagValue = tags[attr];
    if (!tagValue) continue;

    const values = Array.isArray(tagValue) ? tagValue : [tagValue];
    for (const v of values) {
      if (typeof v === "string" && !dictAttr.values.includes(v.toLowerCase())) {
        newValues.push({ base_name: metadata.base_name, attr, value: v });
      }
    }
  }

  return newValues;
}

// === 태그 정규화 ===
/**
 * LLM 원본 태그를 사전 기준으로 정규화
 * - 잘못된 필드의 값을 올바른 필드로 이동
 * - null/빈 값 제거
 * - strict 필드 검증
 */
export function normalizeTags(
  rawTags: Record<string, unknown>,
  slot: string,
  dict: TagDictionary
): NormalizationResult {
  const log: NormalizationLogEntry[] = [];
  const proposed_tags: Record<string, string[]> = {};
  const tags: Record<string, unknown> = { ...rawTags };

  // 사전에서 값 목록 추출
  const patternValues = (dict.pattern as DictAttribute)?.values || [];
  const styleValues = (dict.style as DictAttribute)?.values || [];
  const eraValues = (dict.era as DictAttribute)?.values || [];

  // null/빈 값 제거 대상 필드
  const nullableFields = ["accessory", "feature", "mood"];
  const nullValues = [null, "", "none", "null", "n/a", "없음"];

  // 1) null/빈 값 제거
  for (const field of nullableFields) {
    const val = tags[field];
    if (!val) continue;

    const arr = Array.isArray(val) ? val : [val];
    const cleaned = arr.filter((v) => {
      if (v === null || v === undefined) {
        log.push({ action: "removed", value: "null", from: field, reason: "null value" });
        return false;
      }
      const lower = String(v).toLowerCase().trim();
      if (nullValues.includes(lower) || lower === "") {
        log.push({ action: "removed", value: String(v), from: field, reason: "empty/none value" });
        return false;
      }
      return true;
    });
    tags[field] = cleaned.length > 0 ? cleaned : [];
  }

  // 2) 값 이동: feature/mood → pattern/style/era
  const sourceFields = ["feature", "mood", "accessory"];

  for (const srcField of sourceFields) {
    const srcVal = tags[srcField];
    if (!srcVal) continue;

    const arr = Array.isArray(srcVal) ? [...srcVal] : [srcVal];
    const remaining: unknown[] = [];

    for (const v of arr) {
      if (typeof v !== "string") {
        remaining.push(v);
        continue;
      }
      const lower = v.toLowerCase();

      // pattern 체크
      if (patternValues.includes(lower)) {
        tags.pattern = lower;
        log.push({ action: "moved", value: v, from: srcField, to: "pattern", reason: "value in pattern.values" });
        continue;
      }

      // style vs era 충돌 해결
      const inStyle = styleValues.includes(lower);
      const inEra = eraValues.includes(lower);

      if (inStyle && inEra) {
        // 충돌: ERA_WINS_FOR에 있으면 era, 아니면 style
        if (ERA_WINS_FOR.includes(lower)) {
          tags.era = lower;
          log.push({ action: "moved", value: v, from: srcField, to: "era", reason: "value in era.values (era priority)" });
        } else {
          tags.style = lower;
          log.push({ action: "moved", value: v, from: srcField, to: "style", reason: "value in style.values (style priority)" });
        }
        continue;
      }

      if (inStyle) {
        tags.style = lower;
        log.push({ action: "moved", value: v, from: srcField, to: "style", reason: "value in style.values" });
        continue;
      }

      if (inEra) {
        tags.era = lower;
        log.push({ action: "moved", value: v, from: srcField, to: "era", reason: "value in era.values" });
        continue;
      }

      remaining.push(v);
    }

    tags[srcField] = remaining;
  }

  // 3) strict 필드 검증
  const strictFields = ["color", "palette", "pattern", "fit", "neckline", "sleeve", "material", "texture", "style", "era", "formality", "condition"];

  for (const field of strictFields) {
    const dictAttr = dict[field] as DictAttribute | undefined;
    if (!dictAttr?.values) continue;

    const val = tags[field];
    if (!val) continue;

    const isMulti = dictAttr.type?.startsWith("multi");

    if (isMulti) {
      const arr = Array.isArray(val) ? val : [val];
      const valid: string[] = [];
      for (const v of arr) {
        const lower = String(v).toLowerCase();
        if (dictAttr.values.includes(lower)) {
          valid.push(lower);
        } else {
          log.push({ action: "discarded", value: String(v), from: field, reason: `not in ${field}.values (strict)` });
        }
      }
      tags[field] = [...new Set(valid)].sort();
    } else {
      const lower = String(val).toLowerCase();
      if (!dictAttr.values.includes(lower)) {
        log.push({ action: "discarded", value: String(val), from: field, reason: `not in ${field}.values (strict)` });
        delete tags[field];
      } else {
        tags[field] = lower;
      }
    }
  }

  // 4) flexible 필드에서 사전에 없는 값 → proposed_tags로 분리
  const flexibleFields = ["mood", "feature", "accessory"];

  for (const field of flexibleFields) {
    const dictAttr = dict[field] as DictAttribute | undefined;
    if (!dictAttr?.values) continue;

    const val = tags[field];
    if (!val) continue;

    const arr = Array.isArray(val) ? val : [val];
    const valid: string[] = [];
    const proposed: string[] = [];

    for (const v of arr) {
      const lower = String(v).toLowerCase();
      if (dictAttr.values.includes(lower)) {
        valid.push(lower);
      } else {
        proposed.push(String(v));
        log.push({ action: "proposed", value: String(v), from: field, reason: `new value for flexible field` });
      }
    }

    tags[field] = [...new Set(valid)].sort();
    if (proposed.length > 0) {
      proposed_tags[field] = proposed;
    }
  }

  // 5) item_type 검증 (슬롯별)
  const itemTypeAttr = dict.item_type as Record<string, unknown>;
  const slotValues = itemTypeAttr?.[slot] as string[] | undefined;
  if (slotValues && tags.item_type) {
    const val = String(tags.item_type).toLowerCase();
    if (!slotValues.includes(val)) {
      // flexible이므로 proposed로
      if (!proposed_tags.item_type) proposed_tags.item_type = [];
      proposed_tags.item_type.push(String(tags.item_type));
      log.push({ action: "proposed", value: String(tags.item_type), from: "item_type", reason: `not in item_type.${slot}` });
      delete tags.item_type;
    } else {
      tags.item_type = val;
    }
  }

  // 6) multi 필드 중복 제거 및 정렬
  for (const field of ["material", "feature", "accessory", "mood", "secondary_colors"]) {
    const val = tags[field];
    if (Array.isArray(val)) {
      tags[field] = [...new Set(val.map((v) => String(v).toLowerCase()))].sort();
    }
  }

  return { tags, proposed_tags, log };
}

// === 유틸리티 ===
export function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

export function getKSTTimestamp(): string {
  const now = new Date();
  const kst = new Date(now.getTime() + 9 * 60 * 60 * 1000);
  return kst.toISOString().replace("Z", "+09:00");
}

// === 새 값 로그 저장 ===
export type NewValuesMap = Map<string, { base_name: string; attr: string; value: string; count: number }>;

export function saveNewValuesIntermediate(newValuesMap: NewValuesMap, scriptName: string): void {
  const feedbackDir = path.dirname(NEW_VALUES_LOG_PATH);
  if (!fs.existsSync(feedbackDir)) fs.mkdirSync(feedbackDir, { recursive: true });

  const log: NewValuesLog = {
    session: { script: scriptName },
    values: Array.from(newValuesMap.values()).map(v => ({
      base_name: v.base_name,
      new_value: { [v.attr]: v.value },
    })),
  };
  fs.writeFileSync(NEW_VALUES_LOG_PATH, JSON.stringify(log, null, 2), "utf-8");
}

export function saveNewValuesFinal(
  newValuesMap: NewValuesMap,
  analyzed: number,
  total: number,
  scriptName: string
): void {
  const feedbackDir = path.dirname(NEW_VALUES_LOG_PATH);
  if (!fs.existsSync(feedbackDir)) fs.mkdirSync(feedbackDir, { recursive: true });

  const log: NewValuesLog = {
    session: { script: scriptName },
    values: Array.from(newValuesMap.values()).map(v => ({
      base_name: v.base_name,
      new_value: { [v.attr]: v.value },
    })),
    summary: {
      timestamp: getKSTTimestamp(),
      analyzed,
      total,
      new_values_count: newValuesMap.size,
      value_counts: Array.from(newValuesMap.entries()).map(([key, v]) => ({ key, count: v.count })),
    },
  };
  fs.writeFileSync(NEW_VALUES_LOG_PATH, JSON.stringify(log, null, 2), "utf-8");
}

// === 진행 로그 저장 ===
export function saveProgressLog(
  progressLogs: string[],
  status: "in-progress" | "completed" | "interrupted",
  startTime: number,
  scriptName: string
): void {
  if (progressLogs.length === 0) return;
  if (!fs.existsSync(LOGS_DIR)) fs.mkdirSync(LOGS_DIR, { recursive: true });

  const timestamp = new Date(startTime).toISOString().replace(/[:.]/g, "-");
  const logPath = path.join(LOGS_DIR, `progress-${scriptName}-${timestamp}.log`);
  const header = `# analyze:${scriptName} [${status}] ${getKSTTimestamp()}\n\n`;
  fs.writeFileSync(logPath, header + progressLogs.join("\n"), "utf-8");
}

// === 분석된 base_name 조회 (개별 파일 저장 방식용) ===
export function getAnalyzedBaseNames(): Set<string> {
  const analyzed = new Set<string>();
  if (!fs.existsSync(ITEMS_DIR)) {
    fs.mkdirSync(ITEMS_DIR, { recursive: true });
    return analyzed;
  }

  const files = fs.readdirSync(ITEMS_DIR);
  for (const file of files) {
    if (file.endsWith(".json")) analyzed.add(file.replace(".json", ""));
  }
  return analyzed;
}
