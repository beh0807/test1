# Troubleshooting

개발 중 자주 발생하는 문제와 해결 방법.

---

## 포트 충돌 (EADDRINUSE)

### 증상
```
Error: listen EADDRINUSE: address already in use :::3000
```

### 원인
- 이전 서버 프로세스가 완전히 종료되지 않음
- `tsx watch` 강제 종료 시 좀비 프로세스 발생
- 터미널 강제 종료

### 해결

**Windows:**
```powershell
# 1. 포트 사용 프로세스 확인
netstat -ano | findstr :3000

# 2. PID 확인 후 종료
taskkill /F /PID <PID번호>
```

**Mac/Linux:**
```bash
# 1. 포트 사용 프로세스 확인
lsof -i :3000

# 2. 종료
kill -9 <PID>
```

### 예방
- 서버 종료 시 **Ctrl+C** 사용 (터미널 강제 종료 X)
- Graceful shutdown이 구현되어 있음 ([index.ts:34-49](../../packages/backend/src/index.ts#L34-L49))

---

## Graceful Shutdown

### 구현 위치
`packages/backend/src/index.ts`

### 동작
1. `SIGINT` (Ctrl+C) 또는 `SIGTERM` 수신
2. 새 연결 수신 중단 (`server.close()`)
3. 진행 중인 요청 완료 대기
4. 5초 타임아웃 시 강제 종료

### 코드
```typescript
const shutdown = () => {
  console.log('\nShutting down server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
  setTimeout(() => {
    console.error('Forced shutdown');
    process.exit(1);
  }, 5000);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
```

### 한계
- `tsx watch` 모드에서 파일 변경 시 watcher가 강제 재시작 (graceful 아님)
- Ctrl+C 종료 시에만 graceful shutdown 적용

---

## 향후 추가 예정

- TypeScript 컴파일 오류
- Vite 프록시 문제
- Gemini API 오류
