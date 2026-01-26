/**
 * Search Engine - 필터링, Disjunctive Faceting, 페이지네이션
 */

import type { Item, SearchParams, SearchResponse, Facet, FacetValue, FilterField } from '../types/index.js';
import { ALL_FILTER_FIELDS, AND_FILTER_FIELDS } from '../types/index.js';

// 검색어 동의어/이형 매핑 (검색 시 모든 변형을 함께 검색)
const SEARCH_SYNONYMS: Record<string, string[]> = {
  '자켓': ['재킷'],
  '재킷': ['자켓'],
  '티셔츠': ['티셔쯔', 't셔츠'],
  '후드': ['후디'],
  '후디': ['후드'],
};

export class SearchEngine {
  constructor(private items: Item[]) {}

  search(params: SearchParams): SearchResponse {
    // 1. 텍스트 검색 적용
    const queried = params.query ? this.textSearch(this.items, params.query) : this.items;

    // 2. 필터 적용
    const filtered = this.filter(queried, params.filters);

    // 3. Facet 계산 (Disjunctive) - 텍스트 검색 결과 기반
    const facets = this.calculateFacets(params.filters, queried);

    // 4. 페이지네이션
    const total = filtered.length;
    const start = (params.page - 1) * params.pageSize;
    const paged = filtered.slice(start, start + params.pageSize);

    return { items: paged, total, facets };
  }

  private textSearch(items: Item[], query: string): Item[] {
    const q = query.toLowerCase().trim();
    if (!q) return items;

    // 동의어 확장: 원래 검색어 + 동의어들
    const searchTerms = [q, ...(SEARCH_SYNONYMS[q] || [])];

    return items.filter(item => {
      for (const term of searchTerms) {
        // 이름 검색
        if (item.name.toLowerCase().includes(term)) return true;
        if (item.metadata.base_name.toLowerCase().includes(term)) return true;

        // 설명 검색
        if (item.tags.description.toLowerCase().includes(term)) return true;
        if (item.tags.description_ko.includes(term)) return true;

        // 태그 값 검색
        const tags = item.tags as unknown as Record<string, unknown>;
        for (const value of Object.values(tags)) {
          if (typeof value === 'string' && value.toLowerCase().includes(term)) return true;
          if (Array.isArray(value) && value.some(v => String(v).toLowerCase().includes(term))) return true;
        }
      }

      return false;
    });
  }

  private filter(items: Item[], filters: Record<string, string[]>): Item[] {
    if (Object.keys(filters).length === 0) return items;

    return items.filter(item => {
      for (const [field, values] of Object.entries(filters)) {
        if (!values || values.length === 0) continue;
        if (!this.matchesFilter(item, field, values)) return false;
      }
      return true;
    });
  }

  private matchesFilter(item: Item, field: string, values: string[]): boolean {
    // preview_category 필터
    if (field === 'preview_category') {
      return values.some(v =>
        item.metadata.preview_category.toLowerCase() === v.toLowerCase()
      );
    }

    // release_year 필터
    if (field === 'release_year') {
      const year = item.metadata.release_year;
      if (!year) return false;
      return values.includes(year);
    }

    const itemValue = (item.tags as unknown as Record<string, unknown>)[field];
    const useAndLogic = AND_FILTER_FIELDS.includes(field as typeof AND_FILTER_FIELDS[number]);

    // 배열 필드
    if (Array.isArray(itemValue)) {
      // AND: 선택한 모든 값이 아이템에 있어야 함
      if (useAndLogic) {
        return values.every(v => itemValue.includes(v));
      }
      // OR: 선택한 값 중 하나라도 있으면 됨
      return values.some(v => itemValue.includes(v));
    }

    // 단일 값 필드
    if (itemValue === null || itemValue === undefined) return false;
    const strValue = String(itemValue);

    // AND (단일 값): 선택한 값 중 하나라도 일치하면 됨 (단일 값이므로 AND/OR 동일)
    // 단, color는 secondary_colors도 확인
    if (field === 'color' && useAndLogic) {
      const secondaryColors = (item.tags as unknown as Record<string, unknown>)['secondary_colors'];
      const allColors = Array.isArray(secondaryColors)
        ? [strValue, ...secondaryColors]
        : [strValue];
      return values.every(v => allColors.includes(v));
    }

    return values.includes(strValue);
  }

  private calculateFacets(selectedFilters: Record<string, string[]>, baseItems: Item[]): Facet[] {
    const facets: Facet[] = [];

    // preview_category facet
    facets.push(this.calculateFacet('preview_category', selectedFilters, baseItems));

    // 태그 필드 facets
    for (const field of ALL_FILTER_FIELDS) {
      facets.push(this.calculateFacet(field, selectedFilters, baseItems));
    }

    // release_year facet
    facets.push(this.calculateFacet('release_year', selectedFilters, baseItems));

    return facets;
  }

  private calculateFacet(field: string, selectedFilters: Record<string, string[]>, baseItems: Item[]): Facet {
    // Disjunctive: 해당 필드 제외한 필터로 아이템 필터링
    const filtersWithoutField = { ...selectedFilters };
    delete filtersWithoutField[field];

    const itemsForFacet = this.filter(baseItems, filtersWithoutField);
    const counts = new Map<string, number>();

    for (const item of itemsForFacet) {
      const values = this.getFieldValues(item, field);
      for (const value of values) {
        if (value) counts.set(value, (counts.get(value) || 0) + 1);
      }
    }

    const selectedValues = selectedFilters[field] || [];

    const facetValues: FacetValue[] = Array.from(counts.entries())
      .map(([value, count]) => ({
        value,
        count,
        selected: selectedValues.includes(value)
      }))
      .sort((a, b) => b.count - a.count);

    return { field, values: facetValues };
  }

  private getFieldValues(item: Item, field: string): string[] {
    if (field === 'preview_category') {
      return [item.metadata.preview_category];
    }

    if (field === 'release_year') {
      return item.metadata.release_year ? [item.metadata.release_year] : [];
    }

    const value = (item.tags as unknown as Record<string, unknown>)[field];

    if (Array.isArray(value)) {
      return value.filter(v => v != null).map(String);
    }

    if (value === null || value === undefined || value === '') {
      return [];
    }

    return [String(value)];
  }
}
