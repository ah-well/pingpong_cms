import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { parseList, stringifyList } from '../common/list';
import { PrismaService } from '../prisma/prisma.service';
import { CreateSymptomDto, UpdateSymptomDto } from './dto/symptom.dto';

@Injectable()
export class SymptomsService {
  constructor(private readonly prisma: PrismaService) {}

  private map(s: any) {
    return {
      id: s.id,
      slug: s.slug,
      name: s.name,
      description: s.description,
      aliases: parseList(s.aliases),
      isCore: s.isCore,
      sortOrder: s.sortOrder,
      categoryId: s.categoryId,
      weightCount: s._count?.faultLinks ?? 0,
    };
  }

  async findAll() {
    const list = await this.prisma.symptom.findMany({
      orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { faultLinks: true } } },
    });
    return list.map((s) => this.map(s));
  }

  async findOne(id: number) {
    const s = await this.prisma.symptom.findUnique({
      where: { id },
      include: { _count: { select: { faultLinks: true } } },
    });
    if (!s) throw new NotFoundException('症状不存在');
    return this.map(s);
  }

  async create(dto: CreateSymptomDto) {
    const slug = dto.slug?.trim() || `sym-${Date.now()}`;
    const exists = await this.prisma.symptom.findUnique({ where: { slug } });
    if (exists) throw new ConflictException(`slug「${slug}」已被占用`);

    let categoryId = dto.categoryId ?? null;
    if (!categoryId) {
      // 症状默认挂一个同名的 SYMPTOM 类型分类，方便手册站按症状导航
      const cat = await this.prisma.category.create({
        data: {
          name: dto.name,
          slug: `sym-${slug}`,
          type: 'SYMPTOM',
          description: '核心自查项',
          icon: '•',
          sortOrder: dto.sortOrder ?? 0,
        },
      });
      categoryId = cat.id;
    }

    const created = await this.prisma.symptom.create({
      data: {
        name: dto.name,
        slug,
        description: dto.description ?? '',
        aliases: stringifyList(dto.aliases ?? []),
        isCore: dto.isCore ?? false,
        sortOrder: dto.sortOrder ?? 0,
        categoryId,
      },
    });
    return this.findOne(created.id);
  }

  async update(id: number, dto: UpdateSymptomDto) {
    await this.findOne(id);
    if (dto.slug) {
      const dup = await this.prisma.symptom.findUnique({ where: { slug: dto.slug } });
      if (dup && dup.id !== id) throw new ConflictException(`slug「${dto.slug}」已被占用`);
    }
    await this.prisma.symptom.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.slug !== undefined ? { slug: dto.slug } : {}),
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.aliases !== undefined ? { aliases: stringifyList(dto.aliases) } : {}),
        ...(dto.isCore !== undefined ? { isCore: dto.isCore } : {}),
        ...(dto.sortOrder !== undefined ? { sortOrder: dto.sortOrder } : {}),
        ...(dto.categoryId !== undefined ? { categoryId: dto.categoryId } : {}),
      },
    });
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.faultSymptom.deleteMany({ where: { symptomId: id } });
    const s = await this.prisma.symptom.findUnique({ where: { id } });
    await this.prisma.symptom.delete({ where: { id } });
    // 顺带清掉对应的 SYMPTOM 分类（若确实存在且没有别的东西引用）
    if (s?.categoryId) {
      const cat = await this.prisma.category.findUnique({ where: { id: s.categoryId } });
      if (cat && cat.type === 'SYMPTOM') {
        await this.prisma.category.delete({ where: { id: cat.id } }).catch(() => undefined);
      }
    }
    return { success: true, id };
  }

  /** 直接覆盖某个错误的症状权重（后台权重配置页用） */
  async setFaultWeights(
    faultId: number,
    items: { symptomId: number; weight: number }[],
  ) {
    const fault = await this.prisma.fault.findUnique({ where: { id: faultId } });
    if (!fault) throw new NotFoundException('错误动作不存在');

    await this.prisma.$transaction([
      this.prisma.faultSymptom.deleteMany({ where: { faultId } }),
      ...items
        .filter((i) => Number.isFinite(i.symptomId))
        .map((i) =>
          this.prisma.faultSymptom.create({
            data: {
              faultId,
              symptomId: Number(i.symptomId),
              weight: Math.min(1, Math.max(0, Number(i.weight) || 0)),
            },
          }),
        ),
    ]);

    return this.prisma.faultSymptom.findMany({
      where: { faultId },
      include: { symptom: true },
    });
  }
}
