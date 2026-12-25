import type {
  Category,
  FaultDetail,
  FaultLite,
  SearchResponse,
  SelfCheckResponse,
  Symptom,
} from './types';

const BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '');

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg = (data && (data.message || data.error)) || `请求失败（${res.status}）`;
    throw new Error(Array.isArray(msg) ? msg.join('；') : String(msg));
  }
  return data as T;
}

export const api = {
  categories(type?: 'TECH' | 'SYMPTOM') {
    const q = type ? `?type=${type}` : '';
    return request<Category[]>(`/categories${q}`);
  },
  symptoms() {
    return request<Symptom[]>('/symptoms');
  },
  faults(params?: { categorySlug?: string; categoryId?: number; tech?: string }) {
    const search = new URLSearchParams();
    if (params?.categorySlug) search.set('categorySlug', params.categorySlug);
    if (params?.categoryId) search.set('categoryId', String(params.categoryId));
    if (params?.tech) search.set('tech', params.tech);
    const q = search.toString();
    return request<FaultLite[]>(`/faults${q ? `?${q}` : ''}`);
  },
  fault(idOrSlug: string | number) {
    return request<FaultDetail>(`/faults/${idOrSlug}`);
  },
  search(keyword: string) {
    return request<SearchResponse>(`/search?q=${encodeURIComponent(keyword)}`);
  },
  selfCheck(symptomIds: number[]) {
    return request<SelfCheckResponse>('/self-check', {
      method: 'POST',
      body: JSON.stringify({ symptomIds }),
    });
  },
};
