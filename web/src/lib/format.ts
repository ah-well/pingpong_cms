import type { FaultDetail, Practice } from '../types';

/** 练习项渲染：把 {sets} 占位替换成组次，保证句子完整 */
export function practiceText(p: Practice): string {
  const sets = (p.setsReps || '').trim();
  if (p.content.includes('{sets}')) {
    return p.content.replace(/\{sets\}/g, sets).replace(/\s{2,}/g, ' ').trim();
  }
  return sets ? `${p.content}（${sets}）` : p.content;
}

/** 快速自查 / 症状页共用的一句话摘要 */
export function shortSummary(text: string, max = 40): string {
  if (!text) return '';
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** 生成可一键复制的纯文本练习计划 */
export function planText(f: FaultDetail): string {
  const lines: string[] = [];
  lines.push(`【${f.name}】`);
  if (f.summary) lines.push(`一句话：${f.summary}`);
  if (f.techNames?.length) lines.push(`技术分类：${f.techNames.join(' / ')}`);
  lines.push('');

  const block = (title: string, items: string[]) => {
    if (!items?.length) return;
    lines.push(`${title}`);
    items.forEach((t) => lines.push(`- ${t}`));
    lines.push('');
  };

  block('常见表现', f.symptoms);
  block('为什么会这样', f.causes);
  block('危害', f.harms);
  block('正确要领', f.keyPoints);

  const bare = f.practices.bare ?? [];
  const ball = f.practices.ball ?? [];
  if (bare.length || ball.length) {
    lines.push('纠正练习');
    if (bare.length) {
      lines.push('  徒手：');
      bare.forEach((p, i) => lines.push(`  ${i + 1}. ${practiceText(p)}`));
    }
    if (ball.length) {
      lines.push('  有球：');
      ball.forEach((p, i) => lines.push(`  ${i + 1}. ${practiceText(p)}`));
    }
    lines.push('');
  }

  block('练习注意事项', f.practiceNotes);

  if (f.relatedFaults?.length) {
    lines.push('相关错误：' + f.relatedFaults.map((r) => r.name).join('；'));
  }
  lines.push('');
  lines.push('（来自「好逑」）');
  return lines.join('\n');
}
