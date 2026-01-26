/**
 * PUBG Item Search API Server
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { itemStore } from './services/item-store.js';
import apiRouter from './routes/api.js';

const PORT = process.env.PORT || 3000;

async function main() {
  // 아이템 로드
  await itemStore.load();

  const app = express();

  app.use(cors());
  app.use(express.json());

  // API 라우터
  app.use('/api', apiRouter);

  // Health check
  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', items: itemStore.count() });
  });

  const server = app.listen(PORT, () => {
    console.log(`API server running on http://localhost:${PORT}`);
  });

  // Graceful shutdown
  const shutdown = () => {
    console.log('\nShutting down server...');
    server.close(() => {
      console.log('Server closed');
      process.exit(0);
    });
    // 5초 후 강제 종료
    setTimeout(() => {
      console.error('Forced shutdown');
      process.exit(1);
    }, 5000);
  };

  process.on('SIGINT', shutdown);   // Ctrl+C
  process.on('SIGTERM', shutdown);  // kill 명령
}

main().catch(console.error);
