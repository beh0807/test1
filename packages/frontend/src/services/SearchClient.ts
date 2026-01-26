/**
 * SearchClient 인터페이스 - Backend-Detachable 설계
 */

import type { Item, SearchParams, SearchResponse } from '../contracts/types';

export interface SearchClient {
  search(params: SearchParams): Promise<SearchResponse>;
  getItem(id: string): Promise<Item>;
  getImageUrl(id: string): string;
}
