export type CategoryType = 'TECH' | 'SYMPTOM';
export type FaultStatus = 'PUBLISHED' | 'DRAFT';
export type PracticeType = 'BARE' | 'BALL';

export interface Category {
  id: number;
  name: string;
  slug: string;
  type: CategoryType;
  description: string;
  icon: string;
  sortOrder: number;
  published: boolean;
  faultCount?: number;
}

export interface Symptom {
  id: number;
  slug: string;
  name: string;
  description: string;
  isCore: boolean;
  sortOrder: number;
}

export interface Practice {
  id: number;
  type: PracticeType;
  content: string;
  setsReps: string;
  sortOrder: number;
}

export interface FaultLite {
  id: number;
  slug: string;
  name: string;
  summary: string;
  sortOrder: number;
  techNames?: string[];
  practices?: { all: Practice[] };
}

export interface FaultDetail extends FaultLite {
  status: FaultStatus;
  aliases: string[];
  symptoms: string[];
  causes: string[];
  harms: string[];
  keyPoints: string[];
  practiceNotes: string[];
  relatedFaultIds: number[];
  relatedFaults: FaultLite[];
  practices: { bare: Practice[]; ball: Practice[]; all: Practice[] };
  techNames: string[];
  categories: { id: number; name: string; slug: string; type: CategoryType }[];
  symptomWeights: { symptomId: number; weight: number }[];
}

export interface SearchHit {
  id: number;
  slug: string;
  name: string;
  summary: string;
  techNames: string[];
  /** 内部计分，仅用于排序，不展示 */
  score: number;
  /** 相对匹配度：第 1 名为 100，其余按比例换算，范围 1-100 */
  relevance: number;
  matched: { field: string; text: string }[];
}

export interface SearchResponse {
  query: string;
  total: number;
  results: SearchHit[];
}

export interface SelfCheckItem {
  id: number;
  slug: string;
  name: string;
  summary: string;
  score: number;
  matchedCount: number;
  matched: { symptomId: number; slug: string; name: string; weight: number }[];
  /** 是否属于「先练这 1-3 条」的推荐集 */
  recommended: boolean;
  /** 口语化推荐理由，由命中的症状名生成 */
  reason: string;
}

export interface SelfCheckResponse {
  symptomIds: number[];
  total: number;
  results: SelfCheckItem[];
  message?: string;
}
