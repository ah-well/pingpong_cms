/**
 * 种子脚本：把原单页手册里的 8 个错误动作、6 个技术分类、10 个症状、
 * 症状权重全部写入数据库。可重复执行（每次会清空重建业务数据）。
 *
 *   npm run seed
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

type RawFault = {
  id: string;
  name: string;
  brief: string;
  tech: string[];
  w: Record<string, number>;
  manifest: string[];
  cause: string[];
  harm: string[];
  key: string[];
  drills: { bare: string[]; ball: string[] };
  tips: string[];
  related: string[];
};

type SeedData = {
  TECHS: { name: string; desc: string }[];
  SYMPTOMS: { id: string; name: string; core: boolean }[];
  ERRORS: RawFault[];
  ALIAS: Record<string, string[]>;
  SYM_ALIAS: Record<string, string[]>;
};

const seed: SeedData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'seed-data.json'), 'utf8'),
);

/** 技术分类中文名 → slug */
const TECH_SLUG: Record<string, string> = {
  正手攻球: 'forehand-drive',
  正手拉球: 'forehand-loop',
  反手: 'backhand',
  发球: 'serve',
  步法: 'footwork',
  站位握拍: 'stance-grip',
};

const TECH_ICON: Record<string, string> = {
  正手攻球: '🏓',
  正手拉球: '🌀',
  反手: '✋',
  发球: '🎯',
  步法: '👟',
  站位握拍: '🧍',
};

/**
 * 把练习文本里的组次单独抽出来存 setsReps（便于后台单独编辑），
 * 原文位置用 {sets} 占位；前端渲染时把 {sets} 替换回组次，保证句子完整。
 */
function extractSetsReps(text: string): { content: string; setsReps: string } {
  const m = text.match(/(\d+\s*[^\s×x，。]{0,4}\s*[×x]\s*\d+\s*组)/);
  if (m) {
    const setsReps = m[0].replace(/\s+/g, ' ').trim();
    const content = text
      .replace(m[0], '{sets}')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return { content, setsReps };
  }
  return { content: text, setsReps: '' };
}

async function main() {
  console.log('🌱 开始写入种子数据 …');

  // ---- 1. 清空（顺序按外键依赖）----
  await prisma.faultSymptom.deleteMany();
  await prisma.practice.deleteMany();
  await prisma.faultCategory.deleteMany();
  await prisma.fault.deleteMany();
  await prisma.symptom.deleteMany();
  await prisma.category.deleteMany();
  await prisma.adminUser.deleteMany();
  // 重置自增，保证每次 seed 后 id 稳定（症状固定 1~10、错误固定 1~8），文档示例可直接复用。
  // 仅 SQLite 有 sqlite_sequence 表；切换 PostgreSQL 时该语句会报错，已被 catch 忽略。
  try {
    await prisma.$executeRawUnsafe(
      "DELETE FROM sqlite_sequence WHERE name IN ('Category','Fault','Practice','Symptom','FaultSymptom','FaultCategory','AdminUser')",
    );
  } catch {
    /* 非 SQLite 环境忽略 */
  }
  console.log('   已清空旧数据');

  // ---- 2. 管理员 ----
  const admin = await prisma.adminUser.create({
    data: {
      username: 'admin',
      passwordHash: bcrypt.hashSync('pingpong123', 10),
      displayName: '总教练',
      role: 'ADMIN',
    },
  });
  console.log(`   管理员：${admin.username} / pingpong123`);

  // ---- 3. 技术分类 ----
  const techMap = new Map<string, number>();
  for (let i = 0; i < seed.TECHS.length; i++) {
    const t = seed.TECHS[i];
    const c = await prisma.category.create({
      data: {
        name: t.name,
        slug: TECH_SLUG[t.name] ?? `tech-${i + 1}`,
        type: 'TECH',
        description: t.desc,
        icon: TECH_ICON[t.name] ?? '🏓',
        sortOrder: (i + 1) * 10,
      },
    });
    techMap.set(t.name, c.id);
  }
  console.log(`   技术分类 ${techMap.size} 个`);

  // ---- 4. 症状（同时建一条 type=SYMPTOM 的分类，供导航使用）----
  const symptomMap = new Map<string, number>();
  for (let i = 0; i < seed.SYMPTOMS.length; i++) {
    const s = seed.SYMPTOMS[i];
    const cat = await prisma.category.create({
      data: {
        name: s.name,
        slug: `sym-${s.id}`,
        type: 'SYMPTOM',
        description: s.core ? '核心自查项' : '辅助自查项',
        icon: '•',
        sortOrder: (i + 1) * 10,
      },
    });
    const created = await prisma.symptom.create({
      data: {
        slug: s.id,
        name: s.name,
        description: '',
        aliases: JSON.stringify(seed.SYM_ALIAS[s.id] ?? []),
        isCore: s.core,
        sortOrder: (i + 1) * 10,
        categoryId: cat.id,
      },
    });
    symptomMap.set(s.id, created.id);
  }
  console.log(`   症状 ${symptomMap.size} 项`);

  // ---- 5. 错误动作 + 练习项 + 分类关联 ----
  const faultMap = new Map<string, number>();
  const rawById = new Map<string, RawFault>();
  for (let i = 0; i < seed.ERRORS.length; i++) {
    const e = seed.ERRORS[i];
    rawById.set(e.id, e);

    const practices: {
      type: string;
      content: string;
      setsReps: string;
      sortOrder: number;
    }[] = [];
    e.drills.bare.forEach((line, idx) => {
      const { content, setsReps } = extractSetsReps(line);
      practices.push({ type: 'BARE', content, setsReps, sortOrder: (idx + 1) * 10 });
    });
    e.drills.ball.forEach((line, idx) => {
      const { content, setsReps } = extractSetsReps(line);
      practices.push({ type: 'BALL', content, setsReps, sortOrder: (idx + 1) * 10 });
    });

    const catIds = e.tech.map((name) => techMap.get(name)).filter(Boolean) as number[];

    const fault = await prisma.fault.create({
      data: {
        slug: e.id,
        name: e.name,
        summary: e.brief,
        aliases: JSON.stringify(seed.ALIAS[e.id] ?? []),
        symptoms: JSON.stringify(e.manifest),
        causes: JSON.stringify(e.cause),
        harms: JSON.stringify(e.harm),
        keyPoints: JSON.stringify(e.key),
        practiceNotes: JSON.stringify(e.tips),
        relatedFaultIds: '[]', // 第二遍回填
        status: 'PUBLISHED',
        sortOrder: (i + 1) * 10,
        practices: { create: practices },
        categories: {
          create: catIds.map((id) => ({ categoryId: id })),
        },
      },
    });

    // 症状权重
    const links = Object.entries(e.w).map(([sid, weight]) => ({
      faultId: fault.id,
      symptomId: symptomMap.get(sid),
      weight,
    }));
    await prisma.faultSymptom.createMany({
      data: links.filter((l) => l.symptomId != null) as any,
    });

    faultMap.set(e.id, fault.id);
  }
  console.log(`   错误动作 ${faultMap.size} 个（含徒手/有球练习项、症状权重）`);

  // ---- 6. 回填相关错误 id ----
  for (const [slug, id] of faultMap) {
    const raw = rawById.get(slug);
    const related = (raw?.related ?? [])
      .map((r) => faultMap.get(r))
      .filter((x): x is number => typeof x === 'number');
    await prisma.fault.update({
      data: { relatedFaultIds: JSON.stringify(related) },
      where: { id },
    });
  }
  console.log('   相关错误关联已回填');

  // ---- 7. 汇总 ----
  const [c, f, p, s, w] = await Promise.all([
    prisma.category.count(),
    prisma.fault.count(),
    prisma.practice.count(),
    prisma.symptom.count(),
    prisma.faultSymptom.count(),
  ]);
  console.log(
    `✅ 完成：分类 ${c} / 错误 ${f} / 练习项 ${p} / 症状 ${s} / 权重 ${w}`,
  );
}

main()
  .catch((e) => {
    console.error('❌ seed 失败：', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
