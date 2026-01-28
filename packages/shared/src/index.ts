/**
 * API Contract Types - Frontend/Backend 공유
 */

// === Item 관련 ===
export interface ItemMetadata {
  item_id: string;
  name: string;
  category: string;
  preview_category: string;
  equipslot_id: string;
  base_name: string;
  release_date?: string;
  release_year?: string;
}

export interface ItemTags {
  description: string;
  description_ko: string;
  item_type: string;
  color: string;
  secondary_colors: string[];
  palette: string | null;
  pattern: string;
  fit: string | null;
  neckline: string | null;
  sleeve: string | null;
  material: string[];
  texture: string | null;
  style: string | null;
  era: string | null;
  formality: string | null;
  condition: string | null;
  feature: string[];
  accessory: string[];
  mood: string[];
}

export interface Item {
  item_id: string;
  name: string;
  metadata: ItemMetadata;
  tags: ItemTags;
  analyzedAt: string;
}

// === Search API ===
export interface SearchParams {
  query?: string;
  filters: Record<string, string[]>;
  page: number;
  pageSize: number;
  mode?: 'text' | 'natural';
}

export interface FacetValue {
  value: string;
  count: number;
  selected: boolean;
}

export interface Facet {
  field: string;
  values: FacetValue[];
}

export interface SearchResponse {
  items: Item[];
  total: number;
  facets: Facet[];
}

// === Error 타입 (향후 표준화용) ===
export interface ApiError {
  error: {
    code: string;
    message: string;
  };
}
