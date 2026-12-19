import type { Site } from "../site.config";
import type { Page, Post } from "./content";
import { html, raw, type Raw } from "./html";

type Meta = {
  title?: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string;
  jsonLd?: Record<string, unknown>;
  noindex?: boolean;
};

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function absolute(site: Site, path: string): string {
  return /^https?:\/\//.test(path) ? path : `${site.url}${path.startsWith("/") ? "" : "/"}${path}`;
}

function jsonLd(data: Record<string, unknown>): Raw {
  return raw(`<script type="application/ld+json">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`);
}

export function layout(site: Site, meta: Meta, body: Raw): string {
  const title = meta.title ? `${meta.title} · ${site.title}` : site.title;
  const url = absolute(site, meta.path);
  const image = meta.image ? absolute(site, meta.image) : undefined;
  return (
    "<!doctype html>" +
    html`<html lang="${site.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="description" content="${meta.description}">
<meta name="author" content="${site.author}">
${meta.noindex ? raw('<meta name="robots" content="noindex">') : ""}
<link rel="canonical" href="${url}">
<link rel="alternate" type="application/rss+xml" title="${site.title}" href="/feed.xml">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
<meta name="color-scheme" content="light dark">
<meta property="og:site_name" content="${site.title}">
<meta property="og:type" content="${meta.type ?? "website"}">
<meta property="og:title" content="${meta.title ?? site.title}">
<meta property="og:description" content="${meta.description}">
<meta property="og:url" content="${url}">
${image ? html`<meta property="og:image" content="${image}">` : ""}
<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}">
${meta.jsonLd ? jsonLd(meta.jsonLd) : ""}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="site-header">
<a class="brand" href="/">${site.title}</a>
<nav aria-label="Main">${site.nav.map((item) => html`<a href="${item.href}">${item.label}</a>`)}</nav>
</header>
<main id="main">
${body}
</main>
<footer class="site-footer">
<p>© ${new Date().getUTCFullYear()} ${site.author} · Built with <a href="https://bun.com">Bun</a></p>
</footer>
</body>
</html>`.value
  );
}

function postMeta(post: Post): Raw {
  return html`<p class="meta">
<time datetime="${isoDate(post.date)}">${dateFormat.format(post.date)}</time>
<span>${post.readingMinutes} min read</span>
${post.draft ? raw('<span class="draft">Draft</span>') : ""}
</p>`;
}

function tagList(tags: string[]): Raw {
  if (!tags.length) return raw("");
  return html`<ul class="tags">${tags.map((tag) => html`<li><a href="/tags/${tag}">#${tag}</a></li>`)}</ul>`;
}

function postList(posts: Post[]): Raw {
  if (!posts.length) return html`<p class="empty">No posts yet. Add a Markdown file to <code>content/posts</code>.</p>`;
  return html`<ol class="post-list">${posts.map(
    (post) => html`<li>
<article>
<h2><a href="/blog/${post.slug}">${post.title}</a></h2>
${postMeta(post)}
<p>${post.description}</p>
</article>
</li>`,
  )}</ol>`;
}

export function homePage(site: Site, posts: Post[]): string {
  const latest = posts.slice(0, 5);
  return layout(
    site,
    {
      description: site.description,
      path: "/",
      jsonLd: { "@context": "https://schema.org", "@type": "WebSite", name: site.title, url: site.url, description: site.description },
    },
    html`<section class="intro">
<h1>${site.title}</h1>
<p>${site.description}</p>
</section>
<section>
<h2 class="section-title">Latest posts</h2>
${postList(latest)}
${posts.length > latest.length ? html`<p><a href="/blog">All ${posts.length} posts →</a></p>` : ""}
</section>`,
  );
}

export function blogPage(site: Site, posts: Post[], tags: string[]): string {
  return layout(
    site,
    { title: "Blog", description: `All posts from ${site.title}.`, path: "/blog" },
    html`<h1>Blog</h1>
${tags.length ? html`<nav class="tag-cloud" aria-label="Tags">${tagList(tags)}</nav>` : ""}
${postList(posts)}`,
  );
}

export function tagPage(site: Site, tag: string, posts: Post[]): string {
  return layout(
    site,
    { title: `#${tag}`, description: `Posts tagged ${tag} on ${site.title}.`, path: `/tags/${tag}` },
    html`<h1>Posts tagged #${tag}</h1>
${postList(posts)}
<p><a href="/blog">← All posts</a></p>`,
  );
}

export function postPage(site: Site, post: Post, newer?: Post, older?: Post): string {
  const path = `/blog/${post.slug}`;
  return layout(
    site,
    {
      title: post.title,
      description: post.description,
      path,
      type: "article",
      image: post.image,
      noindex: post.draft,
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: post.title,
        description: post.description,
        datePublished: post.date.toISOString(),
        dateModified: (post.updated ?? post.date).toISOString(),
        author: { "@type": "Person", name: site.author },
        mainEntityOfPage: absolute(site, path),
        ...(post.image ? { image: absolute(site, post.image) } : {}),
        ...(post.tags.length ? { keywords: post.tags.join(", ") } : {}),
      },
    },
    html`<article class="post">
<header>
<h1>${post.title}</h1>
${postMeta(post)}
${post.updated ? html`<p class="meta">Updated <time datetime="${isoDate(post.updated)}">${dateFormat.format(post.updated)}</time></p>` : ""}
</header>
<div class="prose">${raw(post.html)}</div>
<footer>${tagList(post.tags)}</footer>
</article>
<nav class="pager" aria-label="More posts">
${newer ? html`<a rel="prev" href="/blog/${newer.slug}">← ${newer.title}</a>` : raw("<span></span>")}
${older ? html`<a rel="next" href="/blog/${older.slug}">${older.title} →</a>` : raw("<span></span>")}
</nav>`,
  );
}

export function aboutPage(site: Site, page: Page): string {
  return layout(
    site,
    { title: page.title, description: page.description, path: "/about" },
    html`<article class="post">
<h1>${page.title}</h1>
<div class="prose">${raw(page.html)}</div>
</article>`,
  );
}

export function notFoundPage(site: Site, path: string): string {
  return layout(
    site,
    { title: "Page not found", description: "This page doesn't exist.", path, noindex: true },
    html`<section class="intro">
<h1>Page not found</h1>
<p>There's nothing at <code>${path}</code>. Try the <a href="/blog">blog</a> or the <a href="/">home page</a>.</p>
</section>`,
  );
}
