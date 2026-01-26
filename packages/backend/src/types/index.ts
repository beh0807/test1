/**
 * Web API 타입 정의
 */

// 공통 타입은 shared에서 re-export
export type {
  Item,
  ItemMetadata,
  ItemTags,
  SearchParams,
  SearchResponse,
  Facet,
  FacetValue,
  ApiError
} from '@pubg-search/shared';

// === Backend 전용 타입 ===

// 필터 가능한 필드 목록
export const SINGLE_FILTER_FIELDS = [
  'color', 'palette', 'pattern', 'fit', 'neckline', 'sleeve',
  'texture', 'style', 'era', 'formality', 'condition', 'item_type'
] as const;

export const MULTI_FILTER_FIELDS = [
  'material', 'feature', 'accessory', 'mood'
] as const;

// AND 로직 적용 필드 (조합 의도: "가죽+털" = 둘 다 있는 아이템)
export const AND_FILTER_FIELDS = ['material', 'color','feature'] as const;

export const ALL_FILTER_FIELDS = [...SINGLE_FILTER_FIELDS, ...MULTI_FILTER_FIELDS] as const;

export type FilterField = typeof ALL_FILTER_FIELDS[number];

// 자연어 쿼리 변환 결과
export interface TranslatedQuery {
  filters: Record<string, string[]>;
  textQuery?: string;
  confidence: number;
}
