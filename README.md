# bun-blog-starter
A Markdown blog that runs on [Bun](https://bun.sh) with no runtime dependencies. Posts are Markdown files with YAML frontmatter, rendered by Bun's built-in parsers, and the server also generates an RSS feed, a sitemap, tag pages and Open Graph tags. The design follows your system's light or dark setting.

![The starter's home page in the light theme next to a post in the dark theme](.github/screenshot.png)

[![Deploy on Railway](https://railway.com/button.svg)](https://railway.com/deploy/bun-blog-starter?referralCode=alphasec)

### Writing posts
Add a Markdown file to `content/posts/`. The file name becomes the URL, so `content/posts/my-first-post.md` is served at `/blog/my-first-post`. Use lowercase letters, numbers and hyphens in file names.

Each post starts with frontmatter:

```yaml
---
title: My First Post
date: 2026-12-19
description: One line for the post list, search results and the feed.
tags: [bun, notes]
---
```

`title` and `date` are required. You can also set `updated`, `image` (a URL for social previews) and `draft: true`, which hides the post in production. If you leave out `description`, the first lines of the post are used. The about page is `content/about.md`, and static files such as images go in `public/`.

### Configuration
All settings are optional environment variables.

| Variable | Used for | Default |
|---|---|---|
| `SITE_TITLE` | Header, page titles and feed | My Bun Blog |
| `SITE_DESCRIPTION` | Home page, meta tags and feed | A short placeholder |
| `SITE_AUTHOR` | Meta tags and feed | Your Name |
| `SITE_URL` | Canonical links, feed and sitemap | The Railway domain, or localhost |
| `PORT` | Port the server listens on | 3000 |

Navigation links are in `site.config.ts`.

### Running locally
Install Bun 1.4.5 or later, then run `bun dev`. The server restarts when you change code and reloads posts on every request, so drafts and edits show up straight away. Run the tests with `bun test`.

To run it the way it runs in production:

`docker build -t bun-blog .`

`docker run -p 3000:3000 bun-blog`

### Deploying on Railway
The button above deploys the blog with a public domain and a health check on `/healthz`. The deployed service is linked to this repository, so to publish your own posts, open the service settings, find Upstream Repo under Source and click Eject. Railway copies the repo into your GitHub account, and each push to it redeploys the blog. If you add a custom domain, set `SITE_URL` to it.
