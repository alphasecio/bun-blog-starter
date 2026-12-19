import type { BunRequest } from "bun";
import { join, normalize, sep } from "node:path";
import { site } from "../site.config";
import { isSlug, loadContent, type Content } from "./content";
import { robots, rss, sitemap } from "./feeds";
import { aboutPage, blogPage, homePage, notFoundPage, postPage, tagPage } from "./views";

const root = join(import.meta.dir, "..");
const contentDir = join(root, "content");
const publicDir = join(root, "public");
const production = process.env.NODE_ENV === "production";
const port = Number(process.env.PORT) || 3000;

const securityHeaders = {
  "content-security-policy":
    "default-src 'self'; img-src 'self' https: data:; style-src 'self'; script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

let cached: Content | undefined;

async function content(): Promise<Content> {
  if (production && cached) return cached;
  cached = await loadContent(contentDir, { includeDrafts: !production });
  return cached;
}

function respond(body: string | Blob, type: string, { status = 200, cache = "public, max-age=300" } = {}): Response {
  return new Response(body, { status, headers: { ...securityHeaders, "content-type": type, "cache-control": cache } });
}

const htmlType = "text/html; charset=utf-8";

async function notFound(path: string): Promise<Response> {
  return respond(notFoundPage(site, path), htmlType, { status: 404, cache: "no-store" });
}

async function serveStatic(pathname: string): Promise<Response | undefined> {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return undefined;
  }
  const filePath = normalize(join(publicDir, decoded));
  if (!filePath.startsWith(publicDir + sep)) return undefined;
  const file = Bun.file(filePath);
  if (!(await file.exists())) return undefined;
  const cache = filePath.endsWith(".css") ? "public, max-age=3600" : "public, max-age=86400";
  return respond(file, file.type, { cache });
}

type Handler = (req: BunRequest) => Response | Promise<Response>;

// Each page answers GET and HEAD only; other methods fall through to fetch() and get a 405.
const pages: Record<string, Handler> = {
  "/healthz": () => new Response("ok"),
  "/": async () => respond(homePage(site, (await content()).posts), htmlType),
  "/blog": async () => {
    const { posts, tags } = await content();
    return respond(blogPage(site, posts, [...tags.keys()].sort()), htmlType);
  },
  "/blog/:slug": async (req) => {
    const { posts } = await content();
    const index = isSlug(req.params.slug) ? posts.findIndex((post) => post.slug === req.params.slug) : -1;
    if (index === -1) return notFound(new URL(req.url).pathname);
    return respond(postPage(site, posts[index], posts[index - 1], posts[index + 1]), htmlType);
  },
  "/tags/:tag": async (req) => {
    const tagged = isSlug(req.params.tag) ? (await content()).tags.get(req.params.tag) : undefined;
    if (!tagged) return notFound(new URL(req.url).pathname);
    return respond(tagPage(site, req.params.tag, tagged), htmlType);
  },
  "/about": async (req) => {
    const { about } = await content();
    if (!about) return notFound(new URL(req.url).pathname);
    return respond(aboutPage(site, about), htmlType);
  },
  "/feed.xml": async () => respond(rss(site, (await content()).posts), "application/rss+xml; charset=utf-8"),
  "/sitemap.xml": async () => {
    const { posts, tags, about } = await content();
    return respond(sitemap(site, posts, [...tags.keys()].sort(), Boolean(about)), "application/xml; charset=utf-8");
  },
  "/robots.txt": () => respond(robots(site), "text/plain; charset=utf-8"),
};

const server = Bun.serve({
  port,
  routes: Object.fromEntries(Object.entries(pages).map(([path, handler]) => [path, { GET: handler, HEAD: handler }])),
  async fetch(req) {
    const url = new URL(req.url);
    if (req.method !== "GET" && req.method !== "HEAD") {
      return new Response("Method Not Allowed", { status: 405, headers: { ...securityHeaders, allow: "GET, HEAD" } });
    }
    if (url.pathname.length > 1 && url.pathname.endsWith("/")) {
      return Response.redirect(url.pathname.replace(/\/+$/, "").replace(/^\/+/, "/") + url.search, 301);
    }
    return (await serveStatic(url.pathname)) ?? notFound(url.pathname);
  },
  error(error) {
    console.error(error);
    return new Response("Internal Server Error", { status: 500, headers: securityHeaders });
  },
});

const { posts } = await content();
console.log(`${site.title}: ${posts.length} posts, listening on ${server.url} (${production ? "production" : "development"})`);
