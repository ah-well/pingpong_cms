/**
 * SQLite 不支持标量数组，八段式里的 symptoms / causes / harms / keyPoints /
 * practiceNotes / relatedFaultIds 统一以 JSON 字符串落库。
 * 切 PostgreSQL 时可把这些字段改成 String[] / Int[]，并只保留下面两个函数的直通实现。
 */
export function parseList(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map((v) => String(v)) : [];
  } catch {
    return [];
  }
}

export function parseNumberList(value: string | null | undefined): number[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.map((v) => Number(v)).filter((v) => Number.isFinite(v))
      : [];
  } catch {
    return [];
  }
}

export function stringifyList(value: unknown): string {
  return JSON.stringify(Array.isArray(value) ? value : []);
}
