# PUBG 아이템 CSV 필드 참조

**원본 파일**: `C:\Users\e.baek\2026-AI-HKT\raw\item-character.csv`
**총 아이템 수**: 4,261개

---

## 분류 필드 값 목록

### category (아이템 대분류)
| 값 | 개수 |
|---|---:|
| Multislot | 719 |
| EquipSkin | 662 |
| Legs | 629 |
| Feet | 593 |
| Body | 503 |
| Jacket | 364 |
| Head | 264 |
| Hands | 248 |
| Eyes | 142 |
| Mask | 128 |
| Belt | 8 |

---

### preview_category (미리보기 카테고리)
태그 사전의 item_type 슬롯과 매핑됨

| 값 | 개수 | 사전 슬롯명 |
|---|---:|---|
| TORSO | 861 | Torso |
| LEGS | 692 | Legs |
| FEET | 553 | Feet |
| OUTER | 553 | Outer |
| BACKPACK | 321 | Backpack |
| HEAD | 320 | Head |
| HELMET | 317 | Helmet |
| HANDS | 248 | Hands |
| MASK | 213 | Mask |
| GLASSES | 145 | Eyes |
| VEST | 19 | Vest |
| BELT | 7 | Belt |
| JAMMERPACK | 5 | Jammerpack |
| (empty) | 6 | - |

---

### equipslot_id (장비 슬롯 ID)
| 값 | 개수 |
|---|---:|
| Torso | 861 |
| Legs | 694 |
| Feet | 554 |
| Outer | 553 |
| Head | 320 |
| Hands | 248 |
| Mask | 213 |
| Eyes | 145 |
| Belt | 8 |
| (empty) | 662 |

---

### analytic_category (분석 카테고리)
| 값 | 개수 |
|---|---:|
| skin.costume | 3,298 |
| skin.gear | 662 |
| (empty/기타) | 301 |

---

### item_type (아이템 유형)
| 값 | 개수 |
|---|---:|
| costume | 3,298 |
| gear | 662 |
| (기타 파싱 오류) | 301 |

---

## 필드 설명

| 필드명 | 설명 | 용도 |
|---|---|---|
| item_id | 고유 아이템 ID | 이미지 파일명과 매핑 |
| name | 아이템 이름 | 검색, 표시 |
| release_date | 출시일 | 필터링 |
| event_name | 이벤트명 | 필터링 |
| collection_name | 컬렉션명 | 필터링 |
| category | 아이템 대분류 | 필터링 |
| preview_category | 미리보기 슬롯 | 태그 사전 슬롯 매핑 |
| equipslot_id | 장비 슬롯 | 필터링 |
| analytic_category | 분석 분류 | costume/gear 구분 |
| item_type | 아이템 타입 | costume/gear 구분 |
| base_name | 기본 아이템명 | 변형 아이템 그룹핑 |

---

## 주요 분류 체계

### Costume vs Gear
- **Costume** (3,298개): 시각적 의상 아이템
  - Torso, Legs, Feet, Outer, Head, Hands, Mask, Eyes, Belt
- **Gear** (662개): 장비 아이템
  - Backpack, Helmet, Vest, Jammerpack

### 슬롯별 분포
```
TORSO(861) > LEGS(692) > FEET/OUTER(553) > BACKPACK(321) > HEAD(320)
> HELMET(317) > HANDS(248) > MASK(213) > GLASSES(145) > VEST(19)
> BELT(7) > JAMMERPACK(5)
```
