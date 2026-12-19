import { readdir } from "node:fs/promises";
import { basename, join } from "node:path";

export type Post = {
  slug: string;
  title: string;
  description: string;
  date: Date;
  updated?: Date;
  tags: string[];
  draft: boolean;
  image?: string;
  readingMinutes: number;
  html: string;
};

export type Page = {
  title: string;
  description: string;
  html: string;
};

export type Content = {
  posts: Post[];
  tags: Map<string, Post[]>;
  about?: Page;
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;

export function isSlug(value: string): boolean {
  return SLUG.test(value);
}

export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function splitFrontmatter(source: string): { data: Record<string, unknown>; body: string } {
  const match = source.match(FRONTMATTER);
  if (!match) return { data: {}, body: source };
  const data = Bun.YAML.parse(match[1]);
  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    throw new Error("frontmatter must be a YAML mapping");
  }
  return { data: data as Record<string, unknown>, body: source.slice(match[0].length) };
}

export function renderMarkdown(body: string): string {
  return Bun.markdown.html(body, { headings: { ids: true }, autolinks: true });
}

function toDate(value: unknown, field: string): Date {
  const date = value instanceof Date ? value : new Date(String(value));
  if (Number.isNaN(date.getTime())) throw new Error(`"${field}" is not a valid date`);
  return date;
}

function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function summary(markdown: string, max = 160): string {
  const firstParagraph = markdown.split(/\r?\n\s*\r?\n/).find((block) => /\w/.test(plainText(block))) ?? "";
  const text = plainText(firstParagraph);
  if (text.length <= max) return text;
  return text.slice(0, max - 1).replace(/\s+\S*$/, "") + "…";
}

export function parsePost(slug: string, source: string): Post {
  const { data, body } = splitFrontmatter(source);
  if (typeof data.title !== "string" || !data.title.trim()) throw new Error(`"title" is required`);
  if (data.date === undefined) throw new Error(`"date" is required`);
  const tags = Array.isArray(data.tags) ? data.tags : typeof data.tags === "string" ? [data.tags] : [];
  const words = plainText(body).split(" ").filter(Boolean).length;
  return {
    slug,
    title: data.title.trim(),
    description: typeof data.description === "string" && data.description.trim() ? data.description.trim() : summary(body),
    date: toDate(data.date, "date"),
    updated: data.updated === undefined ? undefined : toDate(data.updated, "updated"),
    tags: [...new Set(tags.map((tag) => toSlug(String(tag))).filter(Boolean))],
    draft: data.draft === true,
    image: typeof data.image === "string" && data.image.trim() ? data.image.trim() : undefined,
    readingMinutes: Math.max(1, Math.round(words / 220)),
    html: renderMarkdown(body),
  };
}

export function parsePage(source: string): Page {
  const { data, body } = splitFrontmatter(source);
  return {
    title: typeof data.title === "string" && data.title.trim() ? data.title.trim() : "About",
    description: typeof data.description === "string" && data.description.trim() ? data.description.trim() : summary(body),
    html: renderMarkdown(body),
  };
}

export async function loadContent(dir: string, { includeDrafts = false } = {}): Promise<Content> {
  const postsDir = join(dir, "posts");
  const files = (await readdir(postsDir).catch(() => [] as string[])).filter((file) => file.endsWith(".md"));
  const posts: Post[] = [];

  for (const file of files) {
    const slug = basename(file, ".md");
    if (!isSlug(slug)) {
      console.warn(`skipping ${file}: file names must be lowercase words joined by hyphens`);
      continue;
    }
    try {
      const post = parsePost(slug, await Bun.file(join(postsDir, file)).text());
      if (!post.draft || includeDrafts) posts.push(post);
    } catch (error) {
      console.warn(`skipping ${file}: ${(error as Error).message}`);
    }
  }

  posts.sort((a, b) => b.date.getTime() - a.date.getTime() || a.title.localeCompare(b.title));

  const tags = new Map<string, Post[]>();
  for (const post of posts) {
    for (const tag of post.tags) tags.set(tag, [...(tags.get(tag) ?? []), post]);
  }

  const aboutFile = Bun.file(join(dir, "about.md"));
  const about = (await aboutFile.exists()) ? parsePage(await aboutFile.text()) : undefined;

  return { posts, tags, about };
}
