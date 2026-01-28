/**
 * ApiSearchClient - API 서버 호출 구현
 */

import type { Item, SearchParams, SearchResponse } from '../contracts/types';
import type { SearchClient } from './SearchClient';

export class ApiSearchClient implements SearchClient {
  constructor(private baseUrl: string = '/api') {}

  async search(params: SearchParams): Promise<SearchResponse> {
    const query = new URLSearchParams();

    if (params.query) query.set('query', params.query);
    query.set('page', String(params.page));
    query.set('pageSize', String(params.pageSize));
    query.set('mode', params.mode || 'natural');

    if (Object.keys(params.filters).length > 0) {
      query.set('filters', JSON.stringify(params.filters));
    }

    const res = await fetch(`${this.baseUrl}/search?${query}`);
    if (!res.ok) throw new Error('Search failed');
    return res.json();
  }

  async getItem(id: string): Promise<Item> {
    const res = await fetch(`${this.baseUrl}/items/${id}`);
    if (!res.ok) throw new Error('Item not found');
    return res.json();
  }

  getImageUrl(id: string): string {
    return `${this.baseUrl}/images/${id}`;
  }
}

// 싱글톤 인스턴스
export const apiClient = new ApiSearchClient();
