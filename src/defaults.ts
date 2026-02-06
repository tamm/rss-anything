/** User-Agent string sent with all outgoing fetch requests. */
export const USER_AGENT = "rss-anything/1.0";

/** Maximum characters of page text sent to the AI model. */
export const AI_TEXT_LIMIT = 4000;

/** Maximum tokens the AI model may generate. */
export const AI_MAX_TOKENS = 2000;

/** Workers AI model used for article extraction. */
export const AI_MODEL = "@cf/meta/llama-3.1-8b-instruct";

/** Cache-Control max-age (seconds) for RSS feed responses. */
export const FEED_CACHE_MAX_AGE = 900;

/** URL path prefix for feeds (e.g. "/rss" when served behind a custom domain). */
export const MOUNT_PREFIX = "/rss";

/** Timeout (ms) for outgoing fetch requests. */
export const FETCH_TIMEOUT = 15_000;
