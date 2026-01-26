# 프로젝트 셋업 가이드

새 환경에서 이 프로젝트를 구성하기 위해 필요한 사항.

---

## 1. 전제조건

다음이 설치되어 있어야 함:

- Node.js 20+
- pnpm (`npm install -g pnpm`)
- Google Cloud CLI (`gcloud`)

---

## 2. GCP 인증

Vertex AI 사용을 위한 ADC(Application Default Credentials) 설정:

```bash
gcloud auth application-default login
```

**주의**: Vertex AI Studio에서 발급받은 API 키(AIza...)는 사용 불가.
Vertex AI SDK는 ADC 방식만 지원.

---

## 3. 환경 변수

`packages/backend/.env` 파일 생성:

```env
GCP_PROJECT_ID=gcp-kdc-hackathon-project
GCP_LOCATION=us-central1
```

---

## 4. 의존성 설치

```bash
cd test1
pnpm install
```

---

## 5. 개발 서버 실행

### Backend (Express API)
```bash
# 프로젝트 루트에서
pnpm --filter backend run dev

# 또는 packages/backend 폴더에서
cd packages/backend
pnpm run dev
```
- 포트: http://localhost:3000
- 핫 리로드: tsx watch 사용

### Frontend (React + Vite)
```bash
# 프로젝트 루트에서
pnpm --filter frontend run dev

# 또는 packages/frontend 폴더에서
cd packages/frontend
pnpm run dev
```
- 포트: http://localhost:5173 (사용 중이면 5174, 5175...)
- API 프록시: vite.config.ts에서 `/api` → `localhost:3000` 설정

### 동시 실행
두 터미널에서 각각 실행하거나, 루트에서:
```bash
pnpm run dev  # 루트 package.json에 설정된 경우
```

---

## 6. 분석 스크립트 실행

```bash
# packages/backend 폴더에서
cd packages/backend
pnpm run analyze:selected

# 또는 프로젝트 루트에서
pnpm --filter backend run analyze:selected
```

성공 시 `data/analysis/items/*.json` 생성됨.

---

## 7. 빌드

```bash
# Backend
pnpm --filter backend run build

# Frontend
pnpm --filter frontend run build
```

---

## 참조 문서

| 문서 | 위치 |
|------|------|
| 프로젝트 정의 | [PROJECT.md](../../PROJECT.md) |
| AI 제약사항 | [CLAUDE.md](../../CLAUDE.md) |
| 패키지 구조 | [docs/architecture/package-structure.md](../architecture/package-structure.md) |
| 문제 해결 | [docs/guides/troubleshooting.md](./troubleshooting.md) |

