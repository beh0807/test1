/**
 * 분석 결과 실시간 뷰어
 * 이미지 + 태그를 브라우저에서 확인
 */

import express from "express";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const IMAGE_DIR = "C:\\Users\\e.baek\\2026-AI-HKT\\raw\\item_images";
const PROJECT_ROOT = path.resolve(__dirname, "../../../..");
const DATA_DIR = path.join(PROJECT_ROOT, "data");
const ITEMS_DIR = path.join(DATA_DIR, "analysis", "items");
const BASE_RESULTS_PATH = path.join(DATA_DIR, "analysis", "base-results.json");
const SELECTED_RESULTS_PATH = path.join(DATA_DIR, "analysis", "selected-results.json");

const app = express();
const PORT = 3001;

// 이미지 서빙
app.use("/images", express.static(IMAGE_DIR));

// 메인 페이지
app.get("/", (req, res) => {
  const source = (req.query.source as string) || "base";
  const page = parseInt(req.query.page as string) || 1;
  const perPage = 20;

  let results: any[] = [];

  if (source === "items") {
    // 개별 파일에서 로드 (최신순)
    if (fs.existsSync(ITEMS_DIR)) {
      const files = fs.readdirSync(ITEMS_DIR)
        .filter(f => f.endsWith(".json"))
        .map(f => ({
          name: f,
          path: path.join(ITEMS_DIR, f),
          mtime: fs.statSync(path.join(ITEMS_DIR, f)).mtime.getTime()
        }))
        .sort((a, b) => b.mtime - a.mtime);

      const start = (page - 1) * perPage;
      const pageFiles = files.slice(start, start + perPage);

      for (const file of pageFiles) {
        try {
          const content = JSON.parse(fs.readFileSync(file.path, "utf-8"));
          results.push(content);
        } catch {}
      }
    }
  } else {
    // 단일 파일에서 로드
    const filePath = source === "selected" ? SELECTED_RESULTS_PATH : BASE_RESULTS_PATH;
    if (fs.existsSync(filePath)) {
      try {
        results = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      } catch {}
    }
  }

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>분석 결과 뷰어</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, sans-serif; background: #1a1a1a; color: #eee; padding: 20px; }
    .nav { margin-bottom: 20px; }
    .nav a { color: #6af; margin-right: 15px; text-decoration: none; }
    .nav a:hover { text-decoration: underline; }
    .nav a.active { color: #fff; font-weight: bold; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 15px; }
    .item { background: #2a2a2a; border-radius: 8px; overflow: hidden; }
    .item img { width: 100%; height: 150px; object-fit: contain; background: #333; }
    .item .info { padding: 10px; font-size: 12px; }
    .item .name { font-weight: bold; color: #fff; margin-bottom: 5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .item .tag { display: inline-block; background: #444; padding: 2px 6px; border-radius: 3px; margin: 2px; font-size: 11px; }
    .item .tag.type { background: #2a5a8a; }
    .item .tag.color { background: #5a3a5a; }
    .item .tag.material { background: #3a5a3a; }
    .item .desc { color: #aaa; font-size: 11px; margin-top: 8px; line-height: 1.4; }
    .count { color: #888; margin-bottom: 15px; }
    .refresh { position: fixed; bottom: 20px; right: 20px; background: #4a4a4a; color: #fff; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer; }
    .refresh:hover { background: #5a5a5a; }
  </style>
</head>
<body>
  <div class="nav">
    <a href="/?source=base" class="${source === "base" ? "active" : ""}">Base (${source === "base" ? results.length : ""})</a>
    <a href="/?source=selected" class="${source === "selected" ? "active" : ""}">Selected</a>
    <a href="/?source=items" class="${source === "items" ? "active" : ""}">All Items</a>
  </div>
  <div class="count">${results.length}개 결과</div>
  <div class="grid">
    ${results.map(r => `
      <div class="item">
        <img src="/images/${r.item_id}.png" alt="${r.name}" onerror="this.src='data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22/>'">
        <div class="info">
          <div class="name" title="${r.name}">${r.metadata?.base_name || r.name}</div>
          <span class="tag type">${r.tags?.item_type || "-"}</span>
          <span class="tag color">${r.tags?.color || "-"}</span>
          <span class="tag material">${Array.isArray(r.tags?.material) ? r.tags.material.join(", ") : r.tags?.material || "-"}</span>
          ${r.tags?.description_ko ? `<div class="desc">${String(r.tags.description_ko).slice(0, 80)}...</div>` : ""}
        </div>
      </div>
    `).join("")}
  </div>
  <button class="refresh" onclick="location.reload()">새로고침 (F5)</button>
</body>
</html>`;

  res.send(html);
});

const server = app.listen(PORT, () => {
  console.log(`뷰어 실행: http://localhost:${PORT}`);
  console.log(`  /?source=base     - base-results.json`);
  console.log(`  /?source=selected - selected-results.json`);
  console.log(`  /?source=items    - 개별 파일 (최신순)`);
});

server.on("error", (err: NodeJS.ErrnoException) => {
  if (err.code === "EADDRINUSE") {
    console.error(`\n포트 ${PORT} 사용 중.`);
    console.error(`기존 뷰어가 실행 중이면 그대로 사용하거나, 종료 후 재실행하세요.`);
    console.error(`  Windows: netstat -ano | findstr :${PORT}`);
    console.error(`           taskkill /PID <번호> /F`);
    process.exit(1);
  }
});
