import { describe, expect, it } from "@jest/globals";
import { URLStore } from "../index.js";

describe("URLStore", () => {
  const crawlUrl = "https://crawlme.monzo.com/index.html";

  it("starts with the crawl URL", () => {
    const queue = new URLStore(crawlUrl);

    expect(queue.getUrls()).toEqual([crawlUrl]);
  });

  it("adds a same-host URL only once", () => {
    const queue = new URLStore(crawlUrl);
    const discoveredUrl = "https://crawlme.monzo.com/about.html";

    expect(queue.addUrl(discoveredUrl)).toBe(true);
    expect(queue.addUrl(discoveredUrl)).toBe(false);
    expect(queue.getUrls()).toContain(discoveredUrl);
  });

  it("rejects URLs from another host", () => {
    const queue = new URLStore(crawlUrl);

    expect(queue.addUrl("https://example.com/page.html")).toBe(false);
    expect(queue.addUrl("https://facebook.com")).toBe(false);
    expect(queue.addUrl("https://instagram.com")).toBe(false);
    expect(queue.getUrls()).toEqual([crawlUrl]);
  });
});
