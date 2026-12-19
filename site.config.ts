const env = process.env;

function siteUrl(): string {
  const url = env.SITE_URL?.trim();
  if (url) return url.replace(/\/+$/, "");
  if (env.RAILWAY_PUBLIC_DOMAIN) return `https://${env.RAILWAY_PUBLIC_DOMAIN}`;
  return `http://localhost:${env.PORT ?? 3000}`;
}

export const site = {
  title: env.SITE_TITLE?.trim() || "My Bun Blog",
  description: env.SITE_DESCRIPTION?.trim() || "Notes on building things, written in Markdown and served by Bun.",
  author: env.SITE_AUTHOR?.trim() || "Your Name",
  url: siteUrl(),
  lang: "en",
  postsPerPage: 10,
  nav: [
    { label: "Blog", href: "/blog" },
    { label: "About", href: "/about" },
    { label: "RSS", href: "/feed.xml" },
  ],
};

export type Site = typeof site;
