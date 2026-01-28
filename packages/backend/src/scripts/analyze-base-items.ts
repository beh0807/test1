/**
 * PUBG 시리즈 기본 아이템 분석 스크립트
 * base_name이 _01로 끝나는 아이템만 분석 (각 시리즈의 첫 번째)
 * 결과는 개별 파일(data/items/{id}.json)로 저장 (증분 분석)
 */

import * as fs from "fs";
import * as path from "path";
import {
  IMAGE_DIR,
  CSV_PATH,
  ITEMS_DIR,
  LOGS_DIR,
  ItemMetadata,
  TimingRecord,
  loadDictionary,
  parseCSV,
  analyzeImage,
  formatDuration,
  getAnalyzedBaseNames,
  saveNewValuesIntermediate,
  saveNewValuesFinal,
  saveProgressLog,
  NewValuesMap,
} from "./shared/analysis-utils.js";

const SCRIPT_NAME = "base";

// base_name이 _01로 끝나는 아이템 필터링 (중복 base_name은 첫 번째만)
function filterFirstOfSeries(itemsMap: Map<string, ItemMetadata>): ItemMetadata[] {
  const seenBaseNames = new Set<string>();
  const filtered: ItemMetadata[] = [];
  for (const metadata of itemsMap.values()) {
    if (metadata.base_name.endsWith("_01") && !seenBaseNames.has(metadata.base_name)) {
      seenBaseNames.add(metadata.base_name);
      filtered.push(metadata);
    }
  }
  return filtered;
}

// 메인 실행
async function main() {
  const totalStartTime = Date.now();

  // 사전 및 메타데이터 로드
  const dict = loadDictionary();
  const itemsMap = parseCSV(CSV_PATH);
  const allBaseItems = filterFirstOfSeries(itemsMap);
  const analyzedBaseNames = getAnalyzedBaseNames();

  // 미분석 아이템 필터링 (base_name 기준)
  const pendingItems: ItemMetadata[] = [];
  for (const metadata of allBaseItems) {
    if (analyzedBaseNames.has(metadata.base_name)) continue;
    const imagePath = path.join(IMAGE_DIR, `${metadata.item_id}.png`);
    if (fs.existsSync(imagePath)) {
      pendingItems.push(metadata);
    }
  }

  console.log(`분석 시작: ${pendingItems.length}개 (${analyzedBaseNames.size}개 완료됨)\n`);

  let successCount = 0;
  const newValuesMap: NewValuesMap = new Map();
  const timings: TimingRecord[] = [];
  const errors: { base_name: string; reason: string }[] = [];
  const progressLogs: string[] = [];

  // SIGINT 핸들러 (Ctrl+C)
  const handleInterrupt = () => {
    console.log("\n\n중단됨. 데이터 저장 중...");
    if (newValuesMap.size > 0) {
      saveNewValuesIntermediate(newValuesMap, SCRIPT_NAME);
    }
    saveProgressLog(progressLogs, "interrupted", totalStartTime, SCRIPT_NAME);
    console.log("저장 완료.");
    process.exit(0);
  };
  process.on("SIGINT", handleInterrupt);

  for (let i = 0; i < pendingItems.length; i++) {
    const metadata = pendingItems[i];
    const imagePath = path.join(IMAGE_DIR, `${metadata.item_id}.png`);
    const outputPath = path.join(ITEMS_DIR, `${metadata.base_name}.json`);

    try {
      const itemStartTime = Date.now();
      const { result, newValues } = await analyzeImage(imagePath, metadata, dict);
      const itemDuration = Date.now() - itemStartTime;

      timings.push({
        item_id: metadata.item_id,
        name: metadata.name,
        duration_ms: itemDuration,
      });

      // 개별 파일 저장
      fs.writeFileSync(outputPath, JSON.stringify(result, null, 2), "utf-8");
      successCount++;

      // 새 값 중복 제거하며 카운트
      const newForDisplay: string[] = [];
      let hasNewValue = false;
      for (const nv of newValues) {
        const key = `${nv.attr}:${nv.value}`;
        const existing = newValuesMap.get(key);
        if (existing) {
          existing.count++;
        } else {
          newValuesMap.set(key, { base_name: nv.base_name, attr: nv.attr, value: nv.value, count: 1 });
          newForDisplay.push(key);
          hasNewValue = true;
        }
      }

      // 새 값이 처음 발견되면 중간 저장
      if (hasNewValue) {
        saveNewValuesIntermediate(newValuesMap, SCRIPT_NAME);
      }

      // 진행 표시 + 로그 버퍼
      const tags = result.tags;
      const newValStr = newForDisplay.length > 0 ? ` +${newForDisplay.join(",")}` : "";
      const logLine = `[${i + 1}/${pendingItems.length}] ${metadata.base_name} ${formatDuration(itemDuration)} ${tags.item_type || "-"} ${tags.material || "-"}${newValStr}`;
      console.log(logLine);
      progressLogs.push(logLine);

      // 중간 저장 (50개마다)
      if ((i + 1) % 50 === 0) {
        saveProgressLog(progressLogs, "in-progress", totalStartTime, SCRIPT_NAME);
      }

      // API 속도 제한 대응
      await new Promise((resolve) => setTimeout(resolve, 500));
    } catch (error) {
      const reason = error instanceof Error ? error.message : "알 수 없는 오류";
      errors.push({ base_name: metadata.base_name, reason });
    }
  }

  // SIGINT 핸들러 제거
  process.removeListener("SIGINT", handleInterrupt);

  // 에러 출력
  if (errors.length > 0) {
    progressLogs.push("");
    for (const e of errors) {
      const errLine = `실패: ${e.base_name} - ${e.reason}`;
      console.log(errLine);
      progressLogs.push(errLine);
    }
  }

  // 새 값 로그 최종 저장
  if (newValuesMap.size > 0) {
    saveNewValuesFinal(newValuesMap, timings.length, pendingItems.length, SCRIPT_NAME);
  }

  // 진행 로그 최종 저장
  saveProgressLog(progressLogs, "completed", totalStartTime, SCRIPT_NAME);

  // 요약
  const totalDuration = Date.now() - totalStartTime;
  const avgDuration = timings.length > 0
    ? timings.reduce((a, b) => a + b.duration_ms, 0) / timings.length
    : 0;

  console.log(`\n완료: ${successCount}/${pendingItems.length} 성공, ${errors.length} 실패, ${newValuesMap.size} 새 값`);
  console.log(`총 ${formatDuration(totalDuration)} (평균 ${formatDuration(avgDuration)})`);

  // 실행 로그 저장
  if (timings.length > 0) {
    const durations = timings.map(t => t.duration_ms);
    const minDuration = Math.min(...durations);
    const maxDuration = Math.max(...durations);
    const outliers = timings.filter(t => t.duration_ms > avgDuration * 2);

    const logFileName = `${SCRIPT_NAME}-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    const logPath = path.join(LOGS_DIR, logFileName);
    const logData = {
      script: `analyze:${SCRIPT_NAME}`,
      startedAt: new Date(totalStartTime).toISOString(),
      completedAt: new Date().toISOString(),
      summary: {
        total_duration_ms: totalDuration,
        items_analyzed: timings.length,
        success_count: successCount,
        error_count: errors.length,
        avg_duration_ms: Math.round(avgDuration),
        min_duration_ms: minDuration,
        max_duration_ms: maxDuration,
        outliers_count: outliers.length,
      },
      timings,
      outliers: outliers.map(o => ({ ...o, threshold_ms: Math.round(avgDuration * 2) })),
    };
    fs.writeFileSync(logPath, JSON.stringify(logData, null, 2), "utf-8");
    console.log(`로그: ${logPath}`);
  }
}

main().catch(console.error);
