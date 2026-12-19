import type { Site } from "../site.config";
import type { Post } from "./content";
import { escape } from "./html";

export function rss(site: Site, posts: Post[]): string {
  const items = posts
    .slice(0, 20)
    .map((post) => {
      const url = `${site.url}/blog/${post.slug}`;
      return `<item>
<title>${escape(post.title)}</title>
<link>${escape(url)}</link>
<guid isPermaLink="true">${escape(url)}</guid>
<pubDate>${post.date.toUTCString()}</pubDate>
<description>${escape(post.description)}</description>
${post.tags.map((tag) => `<category>${escape(tag)}</category>`).join("")}
</item>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escape(site.title)}</title>
<link>${escape(site.url)}</link>
<description>${escape(site.description)}</description>
<language>${escape(site.lang)}</language>
<atom:link href="${escape(site.url)}/feed.xml" rel="self" type="application/rss+xml"/>
${posts[0] ? `<lastBuildDate>${(posts[0].updated ?? posts[0].date).toUTCString()}</lastBuildDate>` : ""}
${items}
</channel>
</rss>`;
}

export function sitemap(site: Site, posts: Post[], tags: string[], hasAbout: boolean): string {
  const urls: { loc: string; lastmod?: Date }[] = [
    { loc: "/", lastmod: posts[0]?.updated ?? posts[0]?.date },
    { loc: "/blog", lastmod: posts[0]?.updated ?? posts[0]?.date },
    ...(hasAbout ? [{ loc: "/about" }] : []),
    ...posts.map((post) => ({ loc: `/blog/${post.slug}`, lastmod: post.updated ?? post.date })),
    ...tags.map((tag) => ({ loc: `/tags/${tag}` })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    ({ loc, lastmod }) =>
      `<url><loc>${escape(site.url + loc)}</loc>${lastmod ? `<lastmod>${lastmod.toISOString().slice(0, 10)}</lastmod>` : ""}</url>`,
  )
  .join("\n")}
</urlset>`;
}

export function robots(site: Site): string {
  return `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`;
}
