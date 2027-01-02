/** The command bar of the page that presents OBRIUM (D-199): which functions a typed text means. */
export interface Searchable { code: string; name: string; about: string }

/** A code typed in full comes first, then codes that begin so, then names, then descriptions. */
export function find<T extends Searchable>(list: readonly T[], typed: string): T[] {
  const q = typed.trim().toLowerCase();
  if (!q) return [];
  const score = (f: T) => (f.code.toLowerCase() === q ? 4 : f.code.toLowerCase().startsWith(q) ? 3 : f.name.toLowerCase().includes(q) ? 2 : f.about.toLowerCase().includes(q) ? 1 : 0);
  return list.map((f) => [score(f), f] as const).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).map(([, f]) => f);
}
