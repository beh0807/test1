/**
 * normalizeTags 단위 테스트
 * 실행: npx tsx packages/backend/src/scripts/shared/normalization.test.ts
 */

import { normalizeTags, TagDictionary } from "./analysis-utils.js";

// 테스트용 최소 사전
const testDict: TagDictionary = {
  _meta: { version: "test" },
  pattern: {
    type: "single_required",
    mode: "strict",
    description: "패턴",
    values: ["solid", "stripe", "camouflage", "check"],
  },
  style: {
    type: "single_optional",
    mode: "strict",
    description: "스타일",
    values: ["casual", "street", "goth", "horror", "sci-fi", "retro", "military"],
  },
  era: {
    type: "single_optional",
    mode: "strict",
    description: "시대",
    values: ["modern", "vintage", "retro", "futuristic"],
  },
  color: {
    type: "single_required",
    mode: "strict",
    description: "색상",
    values: ["black", "white", "red", "blue"],
  },
  material: {
    type: "multi_optional",
    mode: "strict",
    description: "소재",
    values: ["leather", "fabric", "denim"],
  },
  feature: {
    type: "multi_optional",
    mode: "flexible",
    description: "특징",
    values: ["zipper", "pocket", "button"],
  },
  mood: {
    type: "multi_optional",
    mode: "flexible",
    description: "분위기",
    values: ["edgy", "stylish", "rugged"],
  },
  accessory: {
    type: "multi_optional",
    mode: "flexible",
    description: "액세서리",
    values: ["badge", "chain"],
  },
  item_type: {
    type: "single_required_by_slot",
    mode: "flexible",
    description: "아이템 유형",
    Torso: ["shirt", "tshirt", "hoodie"],
    Outer: ["jacket", "coat"],
  },
};

interface TestCase {
  name: string;
  rawTags: Record<string, unknown>;
  slot: string;
  expected: {
    moved?: string[];
    removed?: string[];
    discarded?: string[];
    proposed?: string[];
  };
}

const testCases: TestCase[] = [
  {
    name: "stripe → pattern 이동",
    rawTags: { feature: ["zipper", "stripe"], pattern: "solid" },
    slot: "Torso",
    expected: { moved: ["stripe→pattern"] },
  },
  {
    name: "street → style 이동",
    rawTags: { mood: ["edgy", "street"], style: null },
    slot: "Torso",
    expected: { moved: ["street→style"] },
  },
  {
    name: "vintage → era 이동",
    rawTags: { mood: ["rugged", "vintage"] },
    slot: "Outer",
    expected: { moved: ["vintage→era"] },
  },
  {
    name: "retro 충돌 → style 우선",
    rawTags: { mood: ["retro"] },
    slot: "Torso",
    expected: { moved: ["retro→style"] },
  },
  {
    name: "null/none 값 제거",
    rawTags: { accessory: [null, "none", "", "badge"], feature: ["n/a"] },
    slot: "Torso",
    expected: { removed: ["null", "none", "", "n/a"] },
  },
  {
    name: "strict 필드 검증 - 유효하지 않은 값 제거",
    rawTags: { color: "invalid_color", material: ["leather", "unknown"] },
    slot: "Torso",
    expected: { discarded: ["invalid_color", "unknown"] },
  },
  {
    name: "flexible 필드 - 새 값은 proposed로",
    rawTags: { mood: ["edgy", "mysterious"] },
    slot: "Torso",
    expected: { proposed: ["mysterious"] },
  },
];

function runTests(): void {
  let passed = 0;
  let failed = 0;

  console.log("=== normalizeTags 테스트 ===\n");

  for (const tc of testCases) {
    const result = normalizeTags(tc.rawTags, tc.slot, testDict);
    const log = result.log;

    let success = true;
    const errors: string[] = [];

    // moved 검증
    if (tc.expected.moved) {
      for (const exp of tc.expected.moved) {
        const [val, to] = exp.split("→");
        const found = log.some(
          (l) => l.action === "moved" && l.value.toLowerCase() === val && l.to === to
        );
        if (!found) {
          success = false;
          errors.push(`Expected moved: ${exp}`);
        }
      }
    }

    // removed 검증
    if (tc.expected.removed) {
      for (const val of tc.expected.removed) {
        const found = log.some((l) => l.action === "removed");
        if (!found) {
          success = false;
          errors.push(`Expected removed: ${val}`);
        }
      }
    }

    // discarded 검증
    if (tc.expected.discarded) {
      for (const val of tc.expected.discarded) {
        const found = log.some(
          (l) => l.action === "discarded" && l.value.toLowerCase() === val.toLowerCase()
        );
        if (!found) {
          success = false;
          errors.push(`Expected discarded: ${val}`);
        }
      }
    }

    // proposed 검증
    if (tc.expected.proposed) {
      for (const val of tc.expected.proposed) {
        const found = log.some(
          (l) => l.action === "proposed" && l.value.toLowerCase() === val.toLowerCase()
        );
        if (!found) {
          success = false;
          errors.push(`Expected proposed: ${val}`);
        }
      }
    }

    if (success) {
      console.log(`✓ ${tc.name}`);
      passed++;
    } else {
      console.log(`✗ ${tc.name}`);
      errors.forEach((e) => console.log(`  - ${e}`));
      console.log(`  Log: ${JSON.stringify(log, null, 2)}`);
      failed++;
    }
  }

  console.log(`\n결과: ${passed}/${passed + failed} 통과`);
  process.exit(failed > 0 ? 1 : 0);
}

runTests();
