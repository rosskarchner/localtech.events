// Tags are lowercase slugs: "rust", "civic-tech", "beginner-friendly".
export const TAG_RE = /^[a-z0-9][a-z0-9-]{0,29}$/;
export const MAX_TAGS = 8;

export function normalizeTag(raw: string) {
  return raw.trim().toLowerCase().replace(/^#/, "").replace(/[\s_]+/g, "-").replace(/[^a-z0-9-]/g, "").replace(/^-+|-+$/g, "").slice(0, 30);
}

export function parseTags(raw: string): string[] {
  return [...new Set(raw.split(",").map(normalizeTag).filter((t) => TAG_RE.test(t)))].slice(0, MAX_TAGS);
}
