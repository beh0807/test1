/**
 * API Routes
 */

import { Router } from 'express';
import * as fs from 'fs';
import * as path from 'path';
import { z } from 'zod';
import { itemStore } from '../services/item-store.js';
import { SearchEngine } from '../services/search-engine.js';
import { translateQuery } from '../services/query-translator.js';
import type { SearchParams } from '../types/index.js';

const router = Router();

const IMAGE_DIR = 'C:\\Users\\e.baek\\2026-AI-HKT\\raw\\item_images';

// SearchParams 스키마
const SearchParamsSchema = z.object({
  query: z.string().optional(),
  filters: z.record(z.array(z.string())).default({}),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(20),
  mode: z.enum(['text', 'natural']).default('text')  // text: 기존 검색, natural: LLM 쿼리 변환
});

// GET /api/search
router.get('/search', async (req, res) => {
  try {
    const parsed = SearchParamsSchema.parse({
      query: req.query.query,
      filters: req.query.filters ? JSON.parse(String(req.query.filters)) : {},
      page: req.query.page,
      pageSize: req.query.pageSize,
      mode: req.query.mode
    });

    let searchParams: SearchParams = {
      query: parsed.query,
      filters: parsed.filters,
      page: parsed.page,
      pageSize: parsed.pageSize
    };

    // 자연어 모드: 쿼리를 필터로 변환
    if (parsed.mode === 'natural' && parsed.query) {
      const translated = await translateQuery(parsed.query);

      // 변환된 필터와 기존 필터 병합
      const mergedFilters = { ...parsed.filters };
      for (const [key, values] of Object.entries(translated.filters)) {
        if (mergedFilters[key]) {
          // 기존 필터와 합집합
          mergedFilters[key] = [...new Set([...mergedFilters[key], ...values])];
        } else {
          mergedFilters[key] = values;
        }
      }

      searchParams = {
        query: translated.textQuery,  // 필터로 변환 안 된 부분만 텍스트 검색
        filters: mergedFilters,
        page: parsed.page,
        pageSize: parsed.pageSize
      };

      // 응답에 변환 정보 포함 (디버깅/UI용)
      const engine = new SearchEngine(itemStore.getAll());
      const result = engine.search(searchParams);

      return res.json({
        ...result,
        translation: {
          original: parsed.query,
          filters: translated.filters,
          textQuery: translated.textQuery,
          confidence: translated.confidence
        }
      });
    }

    const engine = new SearchEngine(itemStore.getAll());
    const result = engine.search(searchParams);

    res.json(result);
  } catch (err) {
    console.error('Search error:', err);
    res.status(400).json({ error: 'Invalid search params' });
  }
});

// GET /api/items/:id
router.get('/items/:id', (req, res) => {
  const item = itemStore.getById(req.params.id);
  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }
  res.json(item);
});

// GET /api/images/:id
router.get('/images/:id', (req, res) => {
  const imagePath = path.join(IMAGE_DIR, `${req.params.id}.png`);

  if (!fs.existsSync(imagePath)) {
    return res.status(404).json({ error: 'Image not found' });
  }

  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  fs.createReadStream(imagePath).pipe(res);
});

// GET /api/stats
router.get('/stats', (_req, res) => {
  res.json({
    totalItems: itemStore.count()
  });
});

// POST /api/feedback - 사용자 피드백 저장
const FEEDBACK_FILE = path.join(process.cwd(), 'data', 'feedback', 'user-feedback.json');

router.post('/feedback', (req, res) => {
  try {
    const { item_id, message } = req.body;

    if (!item_id || !message) {
      return res.status(400).json({ error: 'item_id and message are required' });
    }

    const feedback = {
      item_id,
      message,
      timestamp: new Date().toISOString(),
    };

    // 기존 피드백 로드 또는 새 배열
    let feedbackList: unknown[] = [];
    if (fs.existsSync(FEEDBACK_FILE)) {
      feedbackList = JSON.parse(fs.readFileSync(FEEDBACK_FILE, 'utf-8'));
    }

    feedbackList.push(feedback);

    // 디렉토리 생성 및 저장
    const dir = path.dirname(FEEDBACK_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(FEEDBACK_FILE, JSON.stringify(feedbackList, null, 2));

    console.log(`[Feedback] ${item_id}: ${message}`);
    res.json({ success: true });
  } catch (err) {
    console.error('Feedback error:', err);
    res.status(500).json({ error: 'Failed to save feedback' });
  }
});

export default router;
