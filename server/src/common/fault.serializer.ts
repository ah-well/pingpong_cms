import type { Prisma } from '@prisma/client';
import { parseList, parseNumberList } from './list';

/** 查询 Fault 时统一带上的关联，避免各处写法不一致 */
export const FAULT_INCLUDE: Prisma.FaultInclude = {
  practices: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
  categories: { include: { category: true } },
  symptomLinks: { include: { symptom: true } },
};

export type PracticeDTO = {
  id: number;
  type: string;
  content: string;
  setsReps: string;
  sortOrder: number;
};

/** 把数据库行转成前端直接可用的 API 结构（数组字段还原成真数组） */
export function serializeFault(f: any) {
  const practices: PracticeDTO[] = (f.practices ?? [])
    .slice()
    .sort((a: any, b: any) => a.sortOrder - b.sortOrder || a.id - b.id)
    .map((p: any) => ({
      id: p.id,
      type: p.type,
      content: p.content,
      setsReps: p.setsReps,
      sortOrder: p.sortOrder,
    }));

  const categories = (f.categories ?? [])
    .map((fc: any) => fc.category)
    .filter(Boolean)
    .map((c: any) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      type: c.type,
      icon: c.icon,
    }));

  const symptomWeights = (f.symptomLinks ?? [])
    .map((l: any) => ({
      symptomId: l.symptomId,
      slug: l.symptom?.slug ?? '',
      name: l.symptom?.name ?? '',
      weight: l.weight,
    }))
    .sort((a: any, b: any) => b.weight - a.weight);

  return {
    id: f.id,
    slug: f.slug,
    name: f.name,
    summary: f.summary,
    aliases: parseList(f.aliases),
    // ② 常见表现 ③ 原因 ④ 危害 ⑤ 要领 ⑦ 注意事项
    symptoms: parseList(f.symptoms),
    causes: parseList(f.causes),
    harms: parseList(f.harms),
    keyPoints: parseList(f.keyPoints),
    practiceNotes: parseList(f.practiceNotes),
    relatedFaultIds: parseNumberList(f.relatedFaultIds),
    status: f.status,
    sortOrder: f.sortOrder,
    createdAt: f.createdAt,
    updatedAt: f.updatedAt,
    // ⑥ 纠正练习方法：同时给出分类视图与平铺视图
    practices: {
      bare: practices.filter((p) => p.type === 'BARE'),
      ball: practices.filter((p) => p.type === 'BALL'),
      all: practices,
    },
    categories,
    techNames: categories.filter((c: any) => c.type === 'TECH').map((c: any) => c.name),
    symptomWeights,
  };
}

export function serializeFaultLite(f: any) {
  const full = serializeFault({ ...f, practices: f.practices ?? [], symptomLinks: f.symptomLinks ?? [] });
  return {
    id: full.id,
    slug: full.slug,
    name: full.name,
    summary: full.summary,
    status: full.status,
    sortOrder: full.sortOrder,
    categories: full.categories,
    techNames: full.techNames,
  };
}
