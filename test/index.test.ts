import { describe, it, expect } from "vitest";
import { env, SELF } from "cloudflare:test";

describe("HTTP routing", () => {
  it("returns landing page HTML on GET /", async () => {
    const response = await SELF.fetch("https://example.com/");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("text/html");
    const html = await response.text();
    expect(html).toContain("<h1>rss-anything</h1>");
    expect(html).toContain("Available feeds");
  });

  it("returns JSON feed list on GET /feeds", async () => {
    const response = await SELF.fetch("https://example.com/feeds");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/json");
    const feeds = await response.json();
    expect(Array.isArray(feeds)).toBe(true);
    expect(feeds.length).toBeGreaterThan(0);
    expect(feeds[0]).toHaveProperty("slug");
    expect(feeds[0]).toHaveProperty("title");
    expect(feeds[0]).toHaveProperty("url");
  });

  it("returns RSS XML for a known feed slug", async () => {
    const response = await SELF.fetch("https://example.com/feed/anthropic-news");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/rss+xml");
    const xml = await response.text();
    expect(xml).toContain('<?xml version="1.0"');
    expect(xml).toContain("<rss");
    expect(xml).toContain("Anthropic News");
  });

  it("returns 404 for unknown feed slug", async () => {
    const response = await SELF.fetch("https://example.com/feed/nonexistent");
    expect(response.status).toBe(404);
  });

  it("returns 404 for unknown paths", async () => {
    const response = await SELF.fetch("https://example.com/unknown");
    expect(response.status).toBe(404);
  });

  it("includes cache-control header on feed responses", async () => {
    const response = await SELF.fetch("https://example.com/feed/anthropic-news");
    const cacheControl = response.headers.get("cache-control");
    expect(cacheControl).toContain("public");
    expect(cacheControl).toContain("max-age=");
  });
});
