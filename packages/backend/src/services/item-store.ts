/**
 * Item Store - JSON 파일 기반 아이템 저장소
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import type { Item } from '../types/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, '../../../..');
const ITEMS_DIR = path.join(PROJECT_ROOT, 'data', 'analysis', 'items');
const CSV_PATH = 'C:\\Users\\e.baek\\2026-AI-HKT\\raw\\item-character.csv';

export class ItemStore {
  private items: Map<string, Item> = new Map();
  private allItems: Item[] = [];
  private releaseDates: Map<string, string> = new Map();

  async load(): Promise<void> {
    // 1. CSV에서 release_date 로드
    this.loadReleaseDates();

    // 2. JSON 아이템 로드
    if (!fs.existsSync(ITEMS_DIR)) {
      console.warn(`Items directory not found: ${ITEMS_DIR}`);
      return;
    }

    const files = fs.readdirSync(ITEMS_DIR).filter(f => f.endsWith('.json'));

    for (const file of files) {
      try {
        const filePath = path.join(ITEMS_DIR, file);
        const content = fs.readFileSync(filePath, 'utf-8');
        const item = JSON.parse(content) as Item;

        // release_date 추가
        const releaseDate = this.releaseDates.get(item.item_id);
        if (releaseDate) {
          item.metadata.release_date = releaseDate;
          item.metadata.release_year = releaseDate.substring(0, 4);
        }

        this.items.set(item.item_id, item);
      } catch (err) {
        console.error(`Failed to load ${file}:`, err);
      }
    }

    this.allItems = Array.from(this.items.values());
    console.log(`Loaded ${this.allItems.length} items`);
  }

  private loadReleaseDates(): void {
    if (!fs.existsSync(CSV_PATH)) {
      console.warn(`CSV not found: ${CSV_PATH}`);
      return;
    }

    const content = fs.readFileSync(CSV_PATH, 'utf-8');
    const lines = content.split('\n');

    // 헤더 파싱
    const header = lines[0].replace(/^\uFEFF/, '').split(',');
    const itemIdIdx = header.indexOf('item_id');
    const releaseDateIdx = header.indexOf('release_date');

    if (itemIdIdx === -1 || releaseDateIdx === -1) {
      console.warn('CSV missing required columns');
      return;
    }

    // 데이터 파싱
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const cols = line.split(',');
      const itemId = cols[itemIdIdx];
      const releaseDate = cols[releaseDateIdx];

      if (itemId && releaseDate) {
        this.releaseDates.set(itemId, releaseDate);
      }
    }

    console.log(`Loaded ${this.releaseDates.size} release dates`);
  }

  getAll(): Item[] {
    return this.allItems;
  }

  getById(id: string): Item | undefined {
    return this.items.get(id);
  }

  count(): number {
    return this.allItems.length;
  }
}

// 싱글톤 인스턴스
export const itemStore = new ItemStore();
