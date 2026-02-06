import type { Env, Article, FeedConfig } from "./types";
import { feeds } from "./config";
import { extractArticleLinks, scrapeArticle } from "./scraper";
import { generateRss } from "./rss";
import { FEED_CACHE_MAX_AGE, MOUNT_PREFIX } from "./defaults";

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    // Detect mount prefix (e.g. "/rss" on a custom domain) so generated links are correct
    const prefix = url.pathname.startsWith(MOUNT_PREFIX) ? MOUNT_PREFIX : "";
    const path = url.pathname.slice(prefix.length) || "/";

    // GET /feed/{slug}
    const feedMatch = path.match(/^\/feed\/([a-z0-9-]+)$/);
    if (feedMatch) {
      const slug = feedMatch[1];
      const feed = feeds.find((f) => f.slug === slug);
      if (!feed) {
        return new Response("Feed not found", { status: 404 });
      }

      let articles: Article[] = [];
      try {
        const articlesJson = await env.KV.get(`feed:${slug}:articles`);
        articles = articlesJson ? JSON.parse(articlesJson) : [];
      } catch {
        console.error(`Corrupt KV data for feed:${slug}:articles`);
      }

      const rss = generateRss(feed, articles, url.href);
      return new Response(rss, {
        headers: {
          "Content-Type": "application/rss+xml; charset=utf-8",
          "Cache-Control": `public, max-age=${FEED_CACHE_MAX_AGE}`,
        },
      });
    }

    // GET /feeds — list available feeds
    if (path === "/feeds") {
      const feedList = feeds.map((f) => ({
        slug: f.slug,
        title: f.title,
        description: f.description,
        url: `${url.origin}${prefix}/feed/${f.slug}`,
      }));
      return new Response(JSON.stringify(feedList, null, 2), {
        headers: { "Content-Type": "application/json" },
      });
    }

    // GET / — landing page
    if (path === "/") {
      const links = feeds
        .map((f) => `<li><a href="${prefix}/feed/${f.slug}">${f.title}</a> — ${f.description}</li>`)
        .join("\n        ");
      const html = `<!DOCTYPE html>
<html>
<head><title>rss-anything</title></head>
<body>
  <h1>rss-anything</h1>
  <p>RSS feeds generated from sites that don't have them.</p>
  <h2>Available feeds</h2>
  <ul>
    ${links}
  </ul>
</body>
</html>`;
      return new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    return new Response("Not found", { status: 404 });
  },

  async scheduled(
    _controller: ScheduledController,
    env: Env,
    ctx: ExecutionContext
  ): Promise<void> {
    ctx.waitUntil(updateAllFeeds(env));
  },
};

async function updateAllFeeds(env: Env): Promise<void> {
  for (const feed of feeds) {
    try {
      await updateFeed(feed, env);
    } catch (err) {
      console.error(`Error updating feed ${feed.slug}:`, err);
    }
  }
}

async function updateFeed(
  feed: FeedConfig,
  env: Env
): Promise<void> {
  console.log(`Updating feed: ${feed.slug}`);

  // Get previously seen URLs
  let seen: string[] = [];
  try {
    const seenJson = await env.KV.get(`feed:${feed.slug}:seen`);
    seen = seenJson ? JSON.parse(seenJson) : [];
  } catch {
    console.error(`Corrupt KV data for feed:${feed.slug}:seen`);
  }
  const seenSet = new Set(seen);

  // Get existing articles
  let articles: Article[] = [];
  try {
    const articlesJson = await env.KV.get(`feed:${feed.slug}:articles`);
    articles = articlesJson ? JSON.parse(articlesJson) : [];
  } catch {
    console.error(`Corrupt KV data for feed:${feed.slug}:articles`);
  }

  // Extract current article links from the listing page using AI
  const entries = await extractArticleLinks(feed, env);
  console.log(`Found ${entries.length} articles on ${feed.listUrl}`);

  // Find new entries
  const newEntries = entries.filter((e) => !seenSet.has(e.url));
  console.log(`${newEntries.length} new articles to scrape`);

  if (newEntries.length === 0) {
    return;
  }

  // Scrape new articles
  const newArticles: Article[] = [];
  for (const entry of newEntries) {
    const article = await scrapeArticle(entry.url, feed, entry.date);
    if (article) {
      newArticles.push(article);
      seenSet.add(entry.url);
      console.log(`Scraped: ${article.title} (${entry.date})`);
    }
  }

  // Prepend new articles (newest first) to existing articles
  const allArticles = [...newArticles, ...articles];

  // Trim to max articles
  const trimmed = allArticles.slice(0, feed.maxArticles);

  // Persist
  await env.KV.put(`feed:${feed.slug}:articles`, JSON.stringify(trimmed));
  await env.KV.put(`feed:${feed.slug}:seen`, JSON.stringify([...seenSet]));

  console.log(`Feed ${feed.slug} updated: ${trimmed.length} articles total`);
}
