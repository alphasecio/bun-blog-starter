import { describe, expect, test } from "bun:test";
import { join } from "node:path";
import { isSlug, loadContent, parsePost, splitFrontmatter, toSlug } from "../src/content";
import { escape, html, raw } from "../src/html";

describe("slugs", () => {
  test("accepts lowercase words joined by hyphens", () => {
    expect(isSlug("hello-world")).toBe(true);
    expect(isSlug("post-2")).toBe(true);
  });

  test("rejects anything that could escape the posts folder", () => {
    for (const bad of ["../secret", "Hello", "a--b", "-a", "a/b", "a.md", ""]) expect(isSlug(bad)).toBe(false);
  });

  test("turns tags into slugs", () => {
    expect(toSlug("Cloud Security")).toBe("cloud-security");
    expect(toSlug("  Bun.js!  ")).toBe("bun-js");
  });
});

describe("frontmatter", () => {
  test("splits YAML from the body", () => {
    const { data, body } = splitFrontmatter("---\ntitle: Hi\ntags: [a, b]\n---\nBody");
    expect(data).toEqual({ title: "Hi", tags: ["a", "b"] });
    expect(body).toBe("Body");
  });

  test("handles Windows line endings", () => {
    expect(splitFrontmatter("---\r\ntitle: Hi\r\n---\r\nBody").data.title).toBe("Hi");
  });

  test("returns an empty object when there is no frontmatter", () => {
    expect(splitFrontmatter("# Just text").data).toEqual({});
  });
});

describe("posts", () => {
  test("parses fields and falls back to the first paragraph for the description", () => {
    const post = parsePost("example", "---\ntitle: Example\ndate: 2026-12-01\ntags: [Bun, bun, Web Dev]\n---\nFirst paragraph here.\n\nSecond.");
    expect(post.title).toBe("Example");
    expect(post.date.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(post.tags).toEqual(["bun", "web-dev"]);
    expect(post.description).toBe("First paragraph here.");
    expect(post.draft).toBe(false);
    expect(post.html).toContain("<p>First paragraph here.</p>");
  });

  test("requires a title and a valid date", () => {
    expect(() => parsePost("x", "---\ndate: 2026-12-01\n---\nBody")).toThrow("title");
    expect(() => parsePost("x", "---\ntitle: X\n---\nBody")).toThrow("date");
    expect(() => parsePost("x", "---\ntitle: X\ndate: soon\n---\nBody")).toThrow("date");
  });

  test("loads the sample content, newest first, without drafts", async () => {
    const { posts, about } = await loadContent(join(import.meta.dir, "..", "content"));
    expect(posts.length).toBeGreaterThan(0);
    expect(posts.every((post) => !post.draft)).toBe(true);
    for (let i = 1; i < posts.length; i++) expect(posts[i - 1].date.getTime()).toBeGreaterThanOrEqual(posts[i].date.getTime());
    expect(about?.title).toBe("About");
  });
});

describe("html", () => {
  test("escapes interpolated values", () => {
    expect(html`<p>${'<script>"x"</script>'}</p>`.value).toBe("<p>&lt;script&gt;&quot;x&quot;&lt;/script&gt;</p>");
    expect(escape("a & 'b'")).toBe("a &amp; &#39;b&#39;");
  });

  test("leaves raw values and nested templates alone", () => {
    expect(html`<div>${raw("<b>ok</b>")}${html`<i>${"<"}</i>`}</div>`.value).toBe("<div><b>ok</b><i>&lt;</i></div>");
  });
});
