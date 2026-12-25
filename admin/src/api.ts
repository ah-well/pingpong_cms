import type { AdminUser, Category, Fault, Practice, Symptom } from './types';

const BASE = ((import.meta.env.VITE_API_BASE as string | undefined) ?? '/api').replace(/\/$/, '');
const TOKEN_KEY = 'pp-admin-token';
const USER_KEY = 'pp-admin-user';

export const auth = {
  token: () => localStorage.getItem(TOKEN_KEY) ?? '',
  user(): AdminUser | null {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AdminUser) : null;
  },
  save(token: string, user: AdminUser) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

interface ReqOptions {
  method?: string;
  body?: unknown;
  query?: Record<string, string | number | undefined>;
}

async function req<T>(path: string, options: ReqOptions = {}): Promise<T> {
  const search = new URLSearchParams();
  Object.entries(options.query ?? {}).forEach(([k, v]) => {
    if (v !== undefined && v !== '') search.set(k, String(v));
  });
  const qs = search.toString();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = auth.token();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${BASE}${path}${qs ? `?${qs}` : ''}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;

  if (!res.ok) {
    if (res.status === 401) {
      auth.clear();
      if (!location.hash.includes('/login')) location.hash = '#/login';
    }
    const message = (data && (data.message || data.error)) || `请求失败（${res.status}）`;
    throw new Error(Array.isArray(message) ? message.join('；') : String(message));
  }
  return data as T;
}

export const api = {
  login(username: string, password: string) {
    return req<{ token: string; user: AdminUser }>('/admin/login', {
      method: 'POST',
      body: { username, password },
    });
  },
  profile() {
    return req<AdminUser>('/admin/profile');
  },

  faults: {
    list(params?: { status?: string; categoryId?: number }) {
      return req<Fault[]>('/admin/faults', { query: params });
    },
    detail(id: number) {
      return req<Fault>(`/admin/faults/${id}`);
    },
    create(body: unknown) {
      return req<Fault>('/admin/faults', { method: 'POST', body });
    },
    update(id: number, body: unknown) {
      return req<Fault>(`/admin/faults/${id}`, { method: 'PATCH', body });
    },
    remove(id: number) {
      return req<{ success: boolean; id: number }>(`/admin/faults/${id}`, { method: 'DELETE' });
    },
    reorder(items: { id: number; sortOrder: number }[]) {
      return req<{ success: boolean; count: number }>('/admin/faults/reorder', {
        method: 'PATCH',
        body: { items },
      });
    },
    setStatus(id: number, status: 'PUBLISHED' | 'DRAFT') {
      return req<Fault>(`/admin/faults/${id}/status`, { method: 'PATCH', body: { status } });
    },
    setWeights(id: number, items: { symptomId: number; weight: number }[]) {
      return req<unknown>(`/admin/faults/${id}/weights`, { method: 'PUT', body: { items } });
    },
  },

  categories: {
    list(type?: string) {
      return req<Category[]>('/admin/categories', { query: { type } });
    },
    create(body: Partial<Category>) {
      return req<Category>('/admin/categories', { method: 'POST', body });
    },
    update(id: number, body: Partial<Category>) {
      return req<Category>(`/admin/categories/${id}`, { method: 'PATCH', body });
    },
    remove(id: number) {
      return req<{ success: boolean }>(`/admin/categories/${id}`, { method: 'DELETE' });
    },
  },

  symptoms: {
    list() {
      return req<Symptom[]>('/admin/symptoms');
    },
    create(body: Record<string, unknown>) {
      return req<Symptom>('/admin/symptoms', { method: 'POST', body });
    },
    update(id: number, body: Record<string, unknown>) {
      return req<Symptom>(`/admin/symptoms/${id}`, { method: 'PATCH', body });
    },
    remove(id: number) {
      return req<{ success: boolean }>(`/admin/symptoms/${id}`, { method: 'DELETE' });
    },
  },
};

/** 表单 -> 接口 payload，剥离服务端生成字段 */
export function toFaultPayload(values: Record<string, unknown>) {
  const practices = (values.practices as Practice[] | undefined) ?? [];
  return {
    name: values.name,
    slug: values.slug || undefined,
    summary: values.summary ?? '',
    status: values.status,
    sortOrder: Number(values.sortOrder ?? 0),
    symptoms: values.symptoms ?? [],
    causes: values.causes ?? [],
    harms: values.harms ?? [],
    keyPoints: values.keyPoints ?? [],
    practiceNotes: values.practiceNotes ?? [],
    categoryIds: values.categoryIds ?? [],
    relatedFaultIds: values.relatedFaultIds ?? [],
    practices: practices.map((p, i) => ({
      type: p.type,
      content: p.content,
      setsReps: p.setsReps ?? '',
      sortOrder: i * 10,
    })),
  };
}
