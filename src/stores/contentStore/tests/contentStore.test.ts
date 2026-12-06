import { describe, expect, it } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { ContentStore } from "../index";

describe("ContentStore", () => {
  it("starts empty", () => {
    const db = new ContentStore(defaultConfig);

    expect(db.getHashes()).toEqual([]);
    expect(db.getCount()).toBe(0);
  });

  it("adds and retrieves a page hash", () => {
    const db = new ContentStore(defaultConfig);
    const crawledUrl = "https://crawlme.monzo.com/about.html";
    const hash = 928347;

    expect(db.addPageHash({ crawledUrl, hash })).toBe(true);
    expect(db.getHashes()).toEqual([{ crawledUrl, hash }]);
    expect(db.getCount()).toBe(1);
  });

  it("deduplicates entries by hash and preserves the first entry", () => {
    const db = new ContentStore(defaultConfig);
    const firstPage = { crawledUrl: "https://crawlme.monzo.com/first.html", hash: 928347 };
    const sameHash = { crawledUrl: "https://crawlme.monzo.com/second.html", hash: 928347 };

    expect(db.addPageHash(firstPage)).toBe(true);
    expect(db.addPageHash(sameHash)).toBe(false);
    expect(db.getHashes()).toEqual([firstPage]);
  });

  it.each([
    [123, 928347],
    ["https://crawlme.monzo.com/page.html", "928347"],
    ["https://crawlme.monzo.com/page.html", Number.NaN],
    ["https://crawlme.monzo.com/page.html", Number.POSITIVE_INFINITY],
  ])("rejects invalid page-hash input (%s, %s)", (crawledUrl, hash) => {
    const db = new ContentStore(defaultConfig);

    expect(db.addPageHash({ crawledUrl, hash } as never)).toBe(false);
    expect(db.getHashes()).toEqual([]);
  });

  it("reaches the no-new-addition limit after repeated duplicate hashes", () => {
    const config = {
      ...defaultConfig,
      options: {
        ...defaultConfig.options,
        storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, content: 2 },
      },
    };

    const db = new ContentStore(config);
    const page = { crawledUrl: "https://crawlme.monzo.com/page.html", hash: 123 };

    expect(db.addPageHash(page)).toBe(true);
    expect(db.noNewAdditionLimitReached()).toBe(false);

    expect(db.addPageHash(page)).toBe(false);
    expect(db.noNewAdditionLimitReached()).toBe(false);

    expect(db.addPageHash(page)).toBe(false);
    expect(db.noNewAdditionLimitReached()).toBe(true);
  });

  it("resets the no-new-addition counter when a new hash is added", () => {
    const config = {
      ...defaultConfig,
      options: {
        ...defaultConfig.options,
        storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, content: 2 },
      },
    };
    const db = new ContentStore(config);
    const firstPage = { crawledUrl: "https://crawlme.monzo.com/first.html", hash: 1 };

    expect(db.addPageHash(firstPage)).toBe(true);
    expect(db.addPageHash(firstPage)).toBe(false);
    expect(db.noNewAdditionLimitReached()).toBe(false);

    expect(db.addPageHash({ crawledUrl: "https://crawlme.monzo.com/second.html", hash: 2 })).toBe(true);
    expect(db.noNewAdditionLimitReached()).toBe(false);
  });
});
