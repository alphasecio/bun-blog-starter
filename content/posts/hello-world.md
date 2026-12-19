---
title: Hello, World
date: 2026-12-19
description: How this blog works, where posts live, and the frontmatter fields each post can use.
tags: [bun, meta]
---

This blog is a single Bun server with no runtime dependencies. Posts are Markdown files in `content/posts`, and Bun turns them into HTML with its built-in Markdown parser when the server starts.

## Write a post

Create a file such as `content/posts/my-first-post.md`. The file name becomes the URL, so this one is served at `/blog/my-first-post`. Use lowercase letters, numbers and hyphens only.

Start the file with a frontmatter block:

```yaml
---
title: My First Post
date: 2026-12-20
description: One or two sentences for search results and link previews.
tags: [notes, bun]
---
```

Then write the post in Markdown below it. Push to GitHub and Railway redeploys the site.

## Frontmatter fields

| Field | Required | What it does |
|---|---|---|
| `title` | Yes | Post title, page title and feed entry |
| `date` | Yes | Publish date, used for sorting |
| `description` | No | Meta description and summary; defaults to the first paragraph |
| `tags` | No | List of tags, each with its own page at `/tags/<tag>` |
| `updated` | No | Last updated date, shown on the post and in the sitemap |
| `image` | No | Path or URL of an image for link previews |
| `draft` | No | Set to `true` to hide the post in production |

## What you get

Every page is rendered on the server, so there is no client-side JavaScript to load. The site also serves an RSS feed at `/feed.xml`, a sitemap at `/sitemap.xml` and structured data for search engines on every post.
