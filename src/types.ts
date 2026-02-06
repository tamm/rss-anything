export interface FeedConfig {
  slug: string;
  title: string;
  description: string;
  /** The listing/index page URL to monitor for new articles */
  listUrl: string;
  /** Base URL for resolving relative links */
  baseUrl: string;
  /** CSS selector for the article title (on the article page) */
  titleSelector: string;
  /** CSS selector for the article content (on the article page) */
  contentSelector: string;
  /** Max articles to keep in the feed */
  maxArticles: number;
}

export interface Article {
  url: string;
  title: string;
  excerpt?: string;
  content: string;
  image?: string;
  publishedAt: string;
  scrapedAt: string;
}

export interface Env {
  KV: KVNamespace;
  AI: Ai;
}
