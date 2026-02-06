import { describe, it, expect } from "vitest";
import { generateRss } from "../src/rss";
import type { FeedConfig, Article } from "../src/types";

const feed: FeedConfig = {
  slug: "test-feed",
  title: "Test Feed",
  description: "A test feed",
  listUrl: "https://example.com/news",
  baseUrl: "https://example.com",
  titleSelector: "h1",
  contentSelector: "main",
  maxArticles: 20,
};

const article: Article = {
  url: "https://example.com/post-1",
  title: "First Post",
  content: "<p>Hello world</p>",
  publishedAt: "2025-01-15T00:00:00Z",
  scrapedAt: "2025-01-15T12:00:00Z",
};

describe("generateRss", () => {
  it("produces valid RSS 2.0 XML", () => {
    const rss = generateRss(feed, [article]);
    expect(rss).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(rss).toContain('<rss version="2.0"');
    expect(rss).toContain("<channel>");
    expect(rss).toContain("<item>");
    expect(rss).toContain("<title>First Post</title>");
    expect(rss).toContain("<link>https://example.com/post-1</link>");
  });

  it("escapes special XML characters in titles", () => {
    const specialArticle: Article = {
      ...article,
      title: 'Cats & Dogs <"love"> each other',
    };
    const rss = generateRss(feed, [specialArticle]);
    expect(rss).toContain(
      "<title>Cats &amp; Dogs &lt;&quot;love&quot;&gt; each other</title>"
    );
  });

  it("includes atom:link self reference when selfUrl is provided", () => {
    const rss = generateRss(feed, [article], "https://example.com/feed/test-feed");
    expect(rss).toContain('atom:link href="https://example.com/feed/test-feed"');
    expect(rss).toContain('rel="self"');
    expect(rss).toContain('type="application/rss+xml"');
  });

  it("omits atom:link when no selfUrl is provided", () => {
    const rss = generateRss(feed, [article]);
    expect(rss).not.toContain("atom:link");
  });

  it("includes media:content and enclosure for articles with images", () => {
    const imageArticle: Article = {
      ...article,
      image: "https://example.com/image.jpg",
    };
    const rss = generateRss(feed, [imageArticle]);
    expect(rss).toContain('media:content url="https://example.com/image.jpg"');
    expect(rss).toContain('medium="image"');
    expect(rss).toContain('enclosure url="https://example.com/image.jpg"');
    expect(rss).toContain('type="image/jpeg"');
  });

  it("renders an empty channel when there are no articles", () => {
    const rss = generateRss(feed, []);
    expect(rss).toContain("<channel>");
    expect(rss).toContain("</channel>");
    expect(rss).not.toContain("<item>");
    expect(rss).toContain("<title>Test Feed</title>");
  });

  it("includes excerpt in description when present", () => {
    const excerptArticle: Article = {
      ...article,
      excerpt: "A brief summary",
    };
    const rss = generateRss(feed, [excerptArticle]);
    expect(rss).toContain("<em>A brief summary</em>");
  });

  it("includes pubDate for each item", () => {
    const rss = generateRss(feed, [article]);
    expect(rss).toContain("<pubDate>");
    expect(rss).toContain("Wed, 15 Jan 2025");
  });
});
