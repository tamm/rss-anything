import type { FeedConfig } from "./types";

export const feeds: FeedConfig[] = [
  {
    slug: "anthropic-news",
    title: "Anthropic News",
    description: "Latest news and announcements from Anthropic",
    listUrl: "https://www.anthropic.com/news",
    baseUrl: "https://www.anthropic.com",
    titleSelector: "h1",
    contentSelector: "main",
    maxArticles: 20,
  },
];
