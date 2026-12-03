import { describe, expect, it } from "@jest/globals";
import { ContentStore } from "../index.js";

describe("ContentStore", () => {
  it("starts with the crawl URL", () => {
    const db = new ContentStore();

    expect(db.getHashes()).toEqual([]);
  });

  it("adds a same-host URL only once", () => {
    const db = new ContentStore();
    const page = "https://crawlme.monzo.com/about.html";
    const hash = 928347;

    expect(db.addPageHash({ page, hash })).toBe(true); // Added to db
    expect(db.addPageHash({ page, hash })).toBe(false); // Didnt add to db, already exists
    expect(db.getHashes()).toEqual([{ page, hash }]); // Check db
  });

  it("fails gracefully when adding a string hash", () => {
    const db = new ContentStore();
    const page = "https://crawlme.monzo.com/about.html";
    const hash = "928347" as unknown as number; // Intentionally wrong type

    expect(db.addPageHash({ page, hash })).toBe(false); // Didnt add to db, bad data
    console.log(db.getHashes());
  });

  it("rejects a non-string page", () => {
    const db = new ContentStore();
    const page = 123 as unknown as string;
    const hash = 928347;

    expect(db.addPageHash({ page, hash })).toBe(false);
    expect(db.getHashes()).toEqual([]);
  });
});
