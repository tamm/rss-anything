import type { FeedConfig, Article } from "./types";

/** Escape special XML characters. */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Generate an RSS 2.0 XML string from feed config and articles. */
export function generateRss(feed: FeedConfig, articles: Article[], selfUrl?: string): string {
  const items = articles
    .map(
      (article) => {
        // Inline image at top of description (NewsBlur, any HTML-rendering reader)
        const heroImg = article.image
          ? `<img src="${article.image}" alt="" class="webfeedsFeaturedVisual" style="max-width:100%;height:auto" />\n`
          : "";
        const excerpt = article.excerpt
          ? `<p><em>${article.excerpt}</em></p>\n`
          : "";
        // media:content for Feedly/FreshRSS + enclosure for legacy/automation
        const mediaTags = article.image
          ? `\n      <media:content url="${escapeXml(article.image)}" medium="image" />` +
            `\n      <enclosure url="${escapeXml(article.image)}" type="image/jpeg" length="0" />`
          : "";
        return `    <item>
      <title>${escapeXml(article.title)}</title>
      <link>${escapeXml(article.url)}</link>
      <guid isPermaLink="false">${escapeXml(article.url)}?v=2</guid>
      <pubDate>${new Date(article.publishedAt).toUTCString()}</pubDate>${mediaTags}
      <description><![CDATA[${heroImg}${excerpt}${article.content}]]></description>
    </item>`;
      }
    )
    .join("\n");

  const atomLink = selfUrl
    ? `\n    <atom:link href="${escapeXml(selfUrl)}" rel="self" type="application/rss+xml" />`
    : "";

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">
  <channel>
    <title>${escapeXml(feed.title)}</title>
    <link>${escapeXml(feed.listUrl)}</link>
    <description>${escapeXml(feed.description)}</description>${atomLink}
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <generator>rss-anything</generator>
${items}
  </channel>
</rss>`;
}
