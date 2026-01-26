# PUBG 아이템 비주얼 검색 서비스

## 목표
PUBG 의상 아이템(4,000+개) 시각적 특징 기반 자연어 검색 웹 서비스

## 검색 예시
"빨간색 자켓", "청 반바지", "군인 스타일", "사이버펑크 헬멧"

## 핵심 기능
1. 이미지 → Gemini 분석 → 태그 추출 → 임베딩
2. 자연어 → 태그 변환 → 벡터 유사도 검색
3. AI Agent 도구 (검색/통계/유사아이템)

## 기술 스택
TypeScript, Express, Drizzle ORM, React+Vite, SQLite+sqlite-vec, Vertex AI (Gemini 2.0 Flash), pnpm workspaces

## 도메인
- 분류: Costume(3,298), Gear(662)
- 슬롯: Torso, Legs, Outer, Feet, Head, Hands, Mask, Eyes, Backpack, Helmet, Vest, Belt, Jammerpack
- 태그 사전: strict/flexible 모드 (CLAUDE.md 참조)

## 구조
3-패키지 모노레포 (pnpm workspaces):
- **shared**: API contract 타입 (Item, SearchParams, SearchResponse)
- **backend**: Express 서버 + Gemini 분석 스크립트
- **frontend**: React SPA (SearchClient 인터페이스)