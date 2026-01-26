# 이미지 분석 파이프라인 설계

> 스크립트 명령어, new-values-log 구조 → CLAUDE.md 참조
> 분석 결과 스키마 → `docs/reference/analysis-result-schema.md` 참조

---

## 설계 결정

| 결정 | 이유 |
|------|------|
| 개별 파일 저장 | 증분 분석, 중단/재시작, 메모리 효율 |
| 테스트 단일 파일 | 빠른 검토, 비교 용이 |
| description 추가 | 검색 품질 향상 |
| description_ko 추가 | 다국어 지원 |
| 1초 딜레이 | API 속도 제한 대응 |
| logs/ 분리 | 검색 데이터(data/)와 실행 기록(logs/) 분리 |

---

## 출력 구조

```
data/
├── analysis/
│   ├── selected-results.json  # analyze:selected
│   ├── base-results.json      # analyze:base
│   └── items/{id}.json        # analyze:all (개별)
└── feedback/
    └── new-values-log.json    # 새 값 발견

logs/
└── {script}-{timestamp}.json  # 성능 측정 (.gitignore)
```

---

## 테스트 워크플로우

1. `config/selected-items.json`에 base_name 입력
2. `pnpm run analyze:selected` 실행
3. `data/feedback/new-values-log.json` 검토
4. `tag-dictionary.json` 업데이트 (필요시)
5. 전체 분석 실행
