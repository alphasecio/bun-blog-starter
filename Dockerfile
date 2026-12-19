FROM oven/bun:1.4.5-slim

WORKDIR /app
ENV NODE_ENV=production

COPY package.json site.config.ts ./
COPY src ./src
COPY content ./content
COPY public ./public

USER bun
EXPOSE 3000
CMD ["bun", "src/server.ts"]
