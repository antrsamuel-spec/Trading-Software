/**
 * Legal texts (D-091): one `.legal` file per text, Markdown with {{placeholders}} filled from
 * config/legal.toml. No imports: the Obsidian generator (scripts/legal_texts.ts) uses this too.
 *
 *   ---
 *   id: terms
 *   title: Terms of use
 *   summary: One sentence.
 *   version: terms          optional: which version number applies (terms | privacy)
 *   ---
 *   Markdown body; [[other-id|label]] links to another legal text.
 */

export interface LegalDoc {
  id: string;
  title: string;
  summary: string;
  version: string | null;
  body: string;
}

export const PLACEHOLDERS = ["name", "address", "email", "country", "content_responsible", "governing_law",
  "terms_version", "privacy_version", "updated", "year", "binance_status", "packages"] as const;
export type Placeholder = (typeof PLACEHOLDERS)[number];

export function parseLegal(source: string, file = "legal"): LegalDoc {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  if (lines[0]?.trim() !== "---") throw new Error(`${file}: a legal text starts with ---`);
  const end = lines.indexOf("---", 1);
  if (end < 0) throw new Error(`${file}: front matter not closed`);
  const meta: Record<string, string> = {};
  for (const line of lines.slice(1, end)) {
    const at = line.indexOf(":");
    if (at > 0) meta[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  for (const key of ["id", "title", "summary"]) if (!meta[key]) throw new Error(`${file}: front matter needs ${key}`);
  const body = lines.slice(end + 1).join("\n").trim();
  for (const m of body.matchAll(/\{\{(\w+)\}\}/g)) {
    if (!(PLACEHOLDERS as readonly string[]).includes(m[1]!)) throw new Error(`${file}: unknown placeholder {{${m[1]}}}`);
  }
  return { id: meta.id!, title: meta.title!, summary: meta.summary!, version: meta.version ?? null, body };
}

/** Replace {{placeholders}}; missing values become a visible marker rather than an empty gap. */
export function fill(body: string, values: Partial<Record<Placeholder, string>>, missing = (key: string) => `[${key.replace(/_/g, " ")} not provided yet]`): string {
  return body.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const v = values[key as Placeholder];
    return v && v.trim() ? v : missing(key);
  });
}

/** Every [[id]] link in a text, for the link check. */
export function legalLinks(body: string): string[] {
  return [...body.matchAll(/\[\[([^\]|]+)(\|[^\]]*)?\]\]/g)].map((m) => m[1]!.trim());
}
