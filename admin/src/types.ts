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
  aliases: string[] | string;
  isCore: boolean;
  sortOrder: number;
  categoryId?: number | null;
}

export interface Practice {
  id?: number;
  type: PracticeType;
  content: string;
  setsReps: string;
  sortOrder: number;
}

export interface Fault {
  id: number;
  slug: string;
  name: string;
  summary: string;
  status: FaultStatus;
  sortOrder: number;
  symptoms: string[];
  causes: string[];
  harms: string[];
  keyPoints: string[];
  practiceNotes: string[];
  relatedFaultIds: number[];
  relatedFaults: { id: number; slug: string; name: string }[];
  practices: { bare: Practice[]; ball: Practice[]; all: Practice[] };
  categories: { id: number; name: string; slug: string; type: CategoryType }[];
  techNames: string[];
  symptomWeights: { symptomId: number; weight: number }[];
}

export interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  role: string;
}
