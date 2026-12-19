---
title: Markdown Guide
date: 2026-12-18
description: The Markdown features this blog supports, from tables and task lists to code blocks.
tags: [markdown]
---

This post shows how each Markdown feature looks on the site. Copy what you need into your own posts.

## Text

You can write **bold**, *italic*, ~~strikethrough~~ and `inline code`. Links work as usual, like [Bun's documentation](https://bun.com/docs), and bare URLs such as https://bun.com become links on their own.

> Quotes are indented and set in a lighter colour.

## Lists

1. Numbered lists
2. Keep their order
3. Across lines

- [x] Task lists render checkboxes
- [ ] Unchecked items stay empty

## Code

```ts
const server = Bun.serve({
  port: 3000,
  fetch: () => new Response("Hello from Bun"),
});
```

## Tables

| Command | What it does |
|---|---|
| `bun run dev` | Starts the server and reloads on changes |
| `bun test` | Runs the tests in `test/` |
| `bun start` | Starts the server in production mode |

## Images

Put images in `public/images` and reference them with an absolute path, for example `![A description](/images/photo.jpg)`.
