import { describe, it, expect } from "vitest";
import {
  USER_AGENT,
  AI_TEXT_LIMIT,
  AI_MAX_TOKENS,
  AI_MODEL,
  FEED_CACHE_MAX_AGE,
  MOUNT_PREFIX,
  FETCH_TIMEOUT,
} from "../src/defaults";

describe("defaults", () => {
  it("USER_AGENT is a non-empty string", () => {
    expect(USER_AGENT).toBeTruthy();
    expect(typeof USER_AGENT).toBe("string");
  });

  it("AI_TEXT_LIMIT is a positive number", () => {
    expect(AI_TEXT_LIMIT).toBeGreaterThan(0);
  });

  it("AI_MAX_TOKENS is a positive number", () => {
    expect(AI_MAX_TOKENS).toBeGreaterThan(0);
  });

  it("AI_MODEL is a non-empty string", () => {
    expect(AI_MODEL).toBeTruthy();
    expect(typeof AI_MODEL).toBe("string");
  });

  it("FEED_CACHE_MAX_AGE is a positive number of seconds", () => {
    expect(FEED_CACHE_MAX_AGE).toBeGreaterThan(0);
  });

  it("MOUNT_PREFIX starts with /", () => {
    expect(MOUNT_PREFIX.startsWith("/")).toBe(true);
  });

  it("FETCH_TIMEOUT is a reasonable duration in ms", () => {
    expect(FETCH_TIMEOUT).toBeGreaterThanOrEqual(5000);
    expect(FETCH_TIMEOUT).toBeLessThanOrEqual(60000);
  });
});
