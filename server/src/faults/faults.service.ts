import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { FAULT_INCLUDE, serializeFault } from '../common/fault.serializer';
import { parseList, stringifyList } from '../common/list';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFaultDto, PracticeItemDto, UpdateFaultDto } from './dto/fault.dto';

/** 搜索命中片段：取关键词前后各 24 字 */
function snippet(text: string, term: string): string {
  const low = text.toLowerCase();
  const idx = low.indexOf(term);
  if (idx < 0) return text.slice(0, 60);
  const start = Math.max(0, idx - 24);
  const end = Math.min(text.length, idx + term.length + 24);
  return `${start > 0 ? '…' : ''}${text.slice(start, end)}${end < text.length ? '…' : ''}`;
}

@Injectable()
export class FaultsService {
  constructor(private readonly prisma: PrismaService) {}

  /** 公开列表：GET /api/faults?categoryId=&categorySlug=&tech= */
  async findAll(params: {
    categoryId?: number;
    categorySlug?: string;
    tech?: string;
    status?: string;
    includeUnpublished?: boolean;
    keyword?: string;
  }) {
    const where: any = {};

    if (params.includeUnpublished) {
      if (params.status) where.status = params.status;
    } else {
      where.status = 'PUBLISHED';
    }

    const slug = params.categorySlug || params.tech;
    if (params.categoryId) {
      where.categories = { some: { categoryId: params.categoryId } };
    } else if (slug) {
      where.categories = { some: { category: { slug } } };
    }

    if (params.keyword) {
      where.name = { contains: params.keyword };
    }

    const list = await this.prisma.fault.findMany({
      where,
      include: FAULT_INCLUDE,
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
    });
    return list.map((f) => serializeFault(f));
  }

  /** 详情：支持数字 id 或 slug（e1 …） */
  async findOne(idOrSlug: string) {
    const numeric = Number(idOrSlug);
    const where = Number.isInteger(numeric) && numeric > 0
      ? { OR: [{ id: numeric }, { slug: idOrSlug }] }
      : { slug: idOrSlug };

    const fault = await this.prisma.fault.findFirst({ where, include: FAULT_INCLUDE });
    if (!fault) throw new NotFoundException('错误动作不存在');

    const data: any = serializeFault(fault);
    const relatedIds: number[] = data.relatedFaultIds ?? [];
    data.relatedFaults = relatedIds.length
      ? (
          await this.prisma.fault.findMany({
            where: { id: { in: relatedIds }, status: 'PUBLISHED' },
            include: FAULT_INCLUDE,
          })
        ).map((f) => {
          const lite: any = serializeFault(f);
          return { id: lite.id, slug: lite.slug, name: lite.name, summary: lite.summary };
        })
      : [];
    return data;
  }

  /**
   * 多字段搜索：GET /api/search?q=
   * 按「错误名称 > 俗称 > 技术分类 > 概括 > 常见表现 > 关联症状 > 原因/要领」加权，
   * 与原单页手册的搜索评分口径一致。
   */
  async search(rawQuery: string, limit = 20) {
    const keyword = (rawQuery ?? '').trim();
    if (!keyword) return { query: '', total: 0, results: [] };

    const terms = keyword.toLowerCase().split(/\s+/).filter(Boolean);

    const [faults, symptoms] = await Promise.all([
      this.prisma.fault.findMany({
        where: { status: 'PUBLISHED' },
        include: FAULT_INCLUDE,
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      }),
      this.prisma.symptom.findMany(),
    ]);
    const symptomById = new Map(symptoms.map((s) => [s.id, s]));

    const ranked = faults
      .map((f) => {
        const d: any = serializeFault(f);
        let score = 0;
        const matched: { field: string; text: string }[] = [];

        const test = (field: string, weight: number, text?: string | null) => {
          if (!text) return;
          const low = String(text).toLowerCase();
          const hit = terms.find((t) => low.includes(t));
          if (hit) {
            score += weight;
            if (matched.length < 8) matched.push({ field, text: snippet(String(text), hit) });
          }
        };

        // ① 名称 / 俗称
        test('错误名称', 100, d.name);
        for (const alias of parseList(f.aliases)) test('俗称', 80, alias);

        // 技术分类
        for (const t of d.techNames) test('技术分类', 50, t);

        // 一句话概括
        test('一句话概括', 45, d.summary);

        // ② 常见表现
        for (const line of d.symptoms) test('常见表现', 38, line);

        // 关联症状（名称 + 别名），按权重加分
        for (const sw of d.symptomWeights) {
          const s = symptomById.get(sw.symptomId);
          if (!s) continue;
          const hit = [s.name, ...parseList(s.aliases)].some((text) =>
            terms.some((t) => String(text).toLowerCase().includes(t)),
          );
          if (hit) {
            score += Math.round(20 + 60 * (sw.weight ?? 0));
            if (matched.length < 8) matched.push({ field: '相关症状', text: s.name });
          }
        }

        // ③ 原因 ⑤ 要领
        for (const line of d.causes) test('为什么会出现', 24, line);
        for (const line of d.keyPoints) test('正确要领', 24, line);

        // ④ 危害 ⑥ 练习 ⑦ 注意事项
        for (const line of d.harms) test('危害', 16, line);
        for (const p of d.practices.all) test('纠正练习', 18, `${p.content}${p.setsReps}`);
        for (const line of d.practiceNotes) test('练习注意事项', 12, line);

        return {
          id: d.id,
          slug: d.slug,
          name: d.name,
          summary: d.summary,
          techNames: d.techNames,
          score,
          matched,
        };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);

    // 原始 score 只用于排序；对外展示的 relevance 换算成相对匹配度（第 1 名为 100，其余按比例，1~100）
    const topScore = ranked.length ? ranked[0].score : 0;
    const results = ranked.slice(0, limit).map((r) => ({
      ...r,
      relevance: topScore > 0
        ? Math.max(1, Math.min(100, Math.round((r.score / topScore) * 100)))
        : 0,
    }));

    return { query: keyword, total: results.length, results };
  }

  /**
   * 快速自查：POST /api/self-check
   * score = 所选症状对该错误的平均权重 × 100（0~100）
   */
  async selfCheck(symptomIds: number[]) {
    const ids = [...new Set((symptomIds ?? []).map((n) => Number(n)))]
      .filter((n) => Number.isInteger(n) && n > 0);
    if (!ids.length) throw new BadRequestException('请至少选择一个有效症状');

    const links: any[] = await this.prisma.faultSymptom.findMany({
      where: { symptomId: { in: ids }, fault: { status: 'PUBLISHED' } },
      include: { symptom: true, fault: { include: FAULT_INCLUDE } },
    });

    if (!links.length) {
      return { symptomIds: ids, total: 0, results: [], message: '没有匹配到错误动作，试试多选几个症状' };
    }

    const grouped = new Map<number, { fault: any; matched: any[] }>();
    for (const l of links) {
      if (!grouped.has(l.faultId)) grouped.set(l.faultId, { fault: l.fault, matched: [] });
      grouped.get(l.faultId)!.matched.push({
        symptomId: l.symptomId,
        slug: l.symptom.slug,
        name: l.symptom.name,
        weight: l.weight,
      });
    }

    const ranked = [...grouped.values()]
      .map((item) => {
        const sum = item.matched.reduce((acc, m) => acc + m.weight, 0);
        return {
          id: item.fault.id,
          slug: item.fault.slug,
          name: item.fault.name,
          summary: item.fault.summary,
          score: Math.round((sum / ids.length) * 100),
          matchedCount: item.matched.length,
          matched: item.matched.sort((a, b) => b.weight - a.weight),
        };
      })
      // 同分时命中症状多的排前面：命中越多，说明越贴近你描述的情况
      .sort((a, b) => b.score - a.score || b.matchedCount - a.matchedCount || a.id - b.id);

    // 推荐集：第 1 名必推荐；其余条目分数需达到第 1 名的约 0.85 倍才纳入，最多 3 条，至少保留 1 条
    const topScore = ranked[0]?.score ?? 0;
    const threshold = topScore * 0.85;
    let recommendedCount = 0;
    const results = ranked.map((item, idx) => {
      const recommended = idx === 0 || (recommendedCount < 3 && item.score >= threshold);
      if (recommended) recommendedCount += 1;
      return {
        ...item,
        recommended,
        reason: this.selfCheckReason(item.matched, idx === 0),
      };
    });

    return { symptomIds: ids, total: results.length, results };
  }

  /** 把命中的症状名拼成一句口语化理由，不对外暴露内部计分 */
  private selfCheckReason(matched: { name: string }[], isTop: boolean) {
    const names = matched.slice(0, 3).map((m) => m.name).filter(Boolean);
    const quoted = names.length ? `「${names.join('、')}」` : '你说的这些情况';
    return isTop
      ? `你说到${quoted}，这条最贴合，建议先从这个动作改起。`
      : `和${quoted}也有些关系，把最贴合的那条改完再回来看它。`;
  }

  // ------------------------------------------------------------------ 管理侧

  private practiceData(items: PracticeItemDto[] | undefined) {
    if (!items) return undefined;
    return items.map((p, i) => ({
      type: p.type,
      content: p.content,
      setsReps: p.setsReps ?? '',
      sortOrder: p.sortOrder ?? (i + 1) * 10,
    }));
  }

  async create(dto: CreateFaultDto) {
    const slug = dto.slug?.trim() || `f-${Date.now()}`;
    const dup = await this.prisma.fault.findUnique({ where: { slug } });
    if (dup) throw new ConflictException(`slug「${slug}」已被占用`);

    const created = await this.prisma.fault.create({
      data: {
        slug,
        name: dto.name,
        summary: dto.summary ?? '',
        symptoms: stringifyList(dto.symptoms ?? []),
        causes: stringifyList(dto.causes ?? []),
        harms: stringifyList(dto.harms ?? []),
        keyPoints: stringifyList(dto.keyPoints ?? []),
        practiceNotes: stringifyList(dto.practiceNotes ?? []),
        relatedFaultIds: stringifyList(dto.relatedFaultIds ?? []),
        status: dto.status ?? 'DRAFT',
        sortOrder: dto.sortOrder ?? 0,
        ...(dto.practices?.length
          ? { practices: { create: this.practiceData(dto.practices)! } }
          : {}),
        ...(dto.categoryIds?.length
          ? { categories: { create: dto.categoryIds.map((id) => ({ categoryId: id })) } }
          : {}),
      },
    });

    return this.findOne(String(created.id));
  }

  async update(id: number, dto: UpdateFaultDto) {
    const exists = await this.prisma.fault.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('错误动作不存在');

    if (dto.slug) {
      const dup = await this.prisma.fault.findUnique({ where: { slug: dto.slug } });
      if (dup && dup.id !== id) throw new ConflictException(`slug「${dto.slug}」已被占用`);
    }

    const data: any = {};
    for (const key of ['name', 'slug', 'summary', 'status', 'sortOrder'] as const) {
      if (dto[key] !== undefined) data[key] = dto[key];
    }
    for (const key of ['symptoms', 'causes', 'harms', 'keyPoints', 'practiceNotes'] as const) {
      if (dto[key] !== undefined) data[key] = stringifyList(dto[key]);
    }
    if (dto.relatedFaultIds !== undefined) {
      data.relatedFaultIds = stringifyList(dto.relatedFaultIds.filter((x) => x !== id));
    }

    await this.prisma.$transaction(async (tx) => {
      if (Object.keys(data).length) {
        await tx.fault.update({ where: { id }, data });
      }
      if (dto.practices) {
        await tx.practice.deleteMany({ where: { faultId: id } });
        const items = this.practiceData(dto.practices) ?? [];
        for (const item of items) {
          await tx.practice.create({ data: { ...item, faultId: id } });
        }
      }
      if (dto.categoryIds) {
        await tx.faultCategory.deleteMany({ where: { faultId: id } });
        for (const categoryId of dto.categoryIds) {
          await tx.faultCategory.create({ data: { faultId: id, categoryId } });
        }
      }
    });

    return this.findOne(String(id));
  }

  async remove(id: number) {
    const exists = await this.prisma.fault.findUnique({ where: { id } });
    if (!exists) throw new NotFoundException('错误动作不存在');

    await this.prisma.$transaction([
      this.prisma.faultSymptom.deleteMany({ where: { faultId: id } }),
      this.prisma.practice.deleteMany({ where: { faultId: id } }),
      this.prisma.faultCategory.deleteMany({ where: { faultId: id } }),
      this.prisma.fault.delete({ where: { id } }),
    ]);

    // 清理其他错误里指向它的「相关错误」引用
    const others = await this.prisma.fault.findMany({ where: { NOT: { id } } });
    for (const other of others) {
      const ids = parseList(other.relatedFaultIds)
        .map((v) => Number(v))
        .filter((v) => Number.isFinite(v) && v !== id);
      const next = stringifyList(ids);
      if (next !== other.relatedFaultIds) {
        await this.prisma.fault.update({ where: { id: other.id }, data: { relatedFaultIds: next } });
      }
    }

    return { success: true, id };
  }

  async reorder(items: { id: number; sortOrder: number }[]) {
    for (const item of items) {
      await this.prisma.fault.update({
        where: { id: Number(item.id) },
        data: { sortOrder: Number(item.sortOrder) || 0 },
      });
    }
    return { success: true, count: items.length };
  }
}
