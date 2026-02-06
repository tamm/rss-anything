import type { FeedConfig, Article, Env } from "./types";
import { USER_AGENT, AI_TEXT_LIMIT, AI_MAX_TOKENS, AI_MODEL, FETCH_TIMEOUT } from "./defaults";

/** Decode common HTML entities in text. */
function decodeEntities(str: string): string {
  return str
    .replace(/&#x27;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(parseInt(code, 10)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

interface ListingEntry {
  url: string;
  title: string;
  date: string;
}

/**
 * Fetch the listing page, extract all text + links, and use AI to
 * identify the article entries with their titles, URLs, and dates.
 */
export async function extractArticleLinks(
  feed: FeedConfig,
  env: Env
): Promise<ListingEntry[]> {
  const response = await fetch(feed.listUrl, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT),
  });

  if (!response.ok) {
    console.error(
      `Failed to fetch ${feed.listUrl}: ${response.status} ${response.statusText}`
    );
    return [];
  }

  // Collect all text content and href attributes from the page
  const textParts: string[] = [];
  const hrefs: string[] = [];

  const rewriter = new HTMLRewriter()
    .on("a[href]", {
      element(el) {
        const href = el.getAttribute("href");
        if (href) hrefs.push(href);
      },
    })
    .on("body *", {
      text(text) {
        if (text.text.trim()) {
          textParts.push(text.text.trim());
        }
      },
    });

  await rewriter.transform(response).text();

  const pageText = textParts.join(" ").slice(0, AI_TEXT_LIMIT);
  // Resolve all hrefs to absolute URLs and deduplicate
  const uniqueHrefs = [...new Set(
    hrefs.map((h) => (h.startsWith("http") ? h : `${feed.baseUrl}${h}`))
  )];

  console.log(`Page text length: ${pageText.length}, news hrefs: ${uniqueHrefs.length}`);

  const prompt = `You are a data extraction assistant. Below is text content from a news listing page, followed by a list of article URLs found on the page.

Extract the chronological list of news articles. For each article, provide:
- title: the article title
- url: the full URL (from the URL list below)
- date: the publication date in YYYY-MM-DD format

Return ONLY a JSON array, no other text. Order by date descending (newest first).
Only include articles that appear in the main chronological news listing, NOT featured/highlighted articles from other sections.

PAGE TEXT:
${pageText}

ARTICLE URLS FOUND:
${uniqueHrefs.join("\n")}

JSON:`;

  const aiResponse = await env.AI.run(AI_MODEL as any, {
    messages: [{ role: "user", content: prompt }],
    max_tokens: AI_MAX_TOKENS,
  }) as { response?: string };

  const raw = aiResponse.response || "";
  console.log(`AI response length: ${raw.length}`);

  try {
    // Extract JSON array from response (AI might wrap it in markdown)
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (!jsonMatch) {
      console.error("No JSON array found in AI response:", raw.slice(0, 200));
      return [];
    }
    const entries: ListingEntry[] = JSON.parse(jsonMatch[0]);
    console.log(`AI extracted ${entries.length} articles`);
    return entries.filter((e) => e.url && e.title && e.date);
  } catch (err) {
    console.error("Failed to parse AI response:", err, raw.slice(0, 300));
    return [];
  }
}

/**
 * Fetch an article page and extract its title and content.
 */
export async function scrapeArticle(
  url: string,
  feed: FeedConfig,
  publishedAt?: string
): Promise<Article | null> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT },
    signal: AbortSignal.timeout(FETCH_TIMEOUT),
  });

  if (!response.ok) {
    console.error(`Failed to fetch article ${url}: ${response.status}`);
    return null;
  }

  let title = "";
  let ogTitle = "";
  let ogDescription = "";
  let image = "";
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  const sel = feed.contentSelector;
  const rewriter = new HTMLRewriter()
    .on('meta[property="og:image"]', {
      element(el) {
        const content = el.getAttribute("content");
        if (content && !image) image = content;
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        const content = el.getAttribute("content");
        if (content && !ogTitle) ogTitle = content;
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        const content = el.getAttribute("content");
        if (content && !ogDescription) ogDescription = content;
      },
    })
    .on(feed.titleSelector, {
      text(text) {
        title += text.text;
      },
    })
    .on(`${sel} p, ${sel} h2, ${sel} h3, ${sel} li`, {
      element() {
        // Start a new block for each block-level element
        if (currentBlock.length > 0) {
          blocks.push(currentBlock);
        }
        currentBlock = [];
      },
      text(text) {
        if (text.text.trim()) {
          currentBlock.push(text.text);
        }
      },
    });

  await rewriter.transform(response).text();
  if (currentBlock.length > 0) blocks.push(currentBlock);

  const finalTitle = title.trim() || ogTitle;
  if (!finalTitle) {
    console.error(`No title found for ${url}`);
    return null;
  }

  const content = blocks
    .map((parts) => `<p>${parts.join("")}</p>`)
    .join("\n");

  console.log(`Extracted title="${finalTitle}" blocks=${blocks.length}`);

  return {
    url,
    title: decodeEntities(finalTitle),
    ...(ogDescription && { excerpt: decodeEntities(ogDescription) }),
    content: decodeEntities(content),
    ...(image && { image }),
    publishedAt: publishedAt || new Date().toISOString(),
    scrapedAt: new Date().toISOString(),
  };
}
