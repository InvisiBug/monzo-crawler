import { describe, expect, it } from "@jest/globals";
import { config as defaultConfig } from "@/config.js";
import { ContentStore } from "../index.js";

describe("ContentStore", () => {
  it("starts with the crawl URL", () => {
    const db = new ContentStore();

    expect(db.getHashes()).toEqual([]);
  });

  it("adds a same-host URL only once", () => {
    const db = new ContentStore();
    const crawledUrl = "https://crawlme.monzo.com/about.html";
    const hash = 928347;

    expect(db.addPageHash({ crawledUrl, hash })).toBe(true); // Added to db
    expect(db.addPageHash({ crawledUrl, hash })).toBe(false); // Didnt add to db, already exists
    expect(db.getHashes()).toEqual([{ crawledUrl, hash }]); // Check db
  });

  it("fails gracefully when adding a string hash", () => {
    const db = new ContentStore();
    const crawledUrl = "https://crawlme.monzo.com/about.html";
    const hash = "928347" as unknown as number; // Intentionally wrong type

    expect(db.addPageHash({ crawledUrl, hash })).toBe(false); // Didnt add to db, bad data
    console.log(db.getHashes());
  });

  it("rejects a non-string page", () => {
    const db = new ContentStore();
    const crawledUrl = 123 as unknown as string;
    const hash = 928347;

    expect(db.addPageHash({ crawledUrl, hash })).toBe(false);
    expect(db.getHashes()).toEqual([]);
  });

  it("reaches the no-new-addition limit after repeated duplicate hashes", () => {
    const config = {
      ...defaultConfig,
      options: { ...defaultConfig.options, noNewLinkLimit: 2 },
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
});
