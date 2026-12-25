import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private map(c: any) {
    return {
      id: c.id,
      name: c.name,
      slug: c.slug,
      type: c.type,
      description: c.description,
      icon: c.icon,
      sortOrder: c.sortOrder,
      published: c.published,
      faultCount: c._count?.faults ?? 0,
    };
  }

  async findAll(type?: string, includeUnpublished = false) {
    const list = await this.prisma.category.findMany({
      where: {
        ...(type ? { type } : {}),
        ...(includeUnpublished ? {} : { published: true }),
      },
      orderBy: [{ type: 'asc' }, { sortOrder: 'asc' }, { id: 'asc' }],
      include: { _count: { select: { faults: true } } },
    });
    return list.map((c) => this.map(c));
  }

  async findOne(id: number) {
    const c = await this.prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { faults: true } } },
    });
    if (!c) throw new NotFoundException('分类不存在');
    return this.map(c);
  }

  async create(dto: CreateCategoryDto) {
    const slug = dto.slug?.trim() || `cat-${Date.now()}`;
    const exists = await this.prisma.category.findUnique({ where: { slug } });
    if (exists) throw new ConflictException(`slug「${slug}」已被占用`);
    const created = await this.prisma.category.create({
      data: {
        name: dto.name,
        slug,
        type: dto.type ?? 'TECH',
        description: dto.description ?? '',
        icon: dto.icon ?? '',
        sortOrder: dto.sortOrder ?? 0,
        published: dto.published ?? true,
      },
    });
    return this.findOne(created.id);
  }

  async update(id: number, dto: UpdateCategoryDto) {
    await this.findOne(id);
    if (dto.slug) {
      const dup = await this.prisma.category.findUnique({ where: { slug: dto.slug } });
      if (dup && dup.id !== id) throw new ConflictException(`slug「${dto.slug}」已被占用`);
    }
    await this.prisma.category.update({ where: { id }, data: { ...dto } });
    return this.findOne(id);
  }

  async remove(id: number) {
    await this.findOne(id);
    await this.prisma.faultCategory.deleteMany({ where: { categoryId: id } });
    await this.prisma.category.delete({ where: { id } });
    return { success: true, id };
  }
}
