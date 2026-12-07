import { describe, expect, it, jest } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { LinkStore } from "../index";

const crawlUrl = "https://quotes.example.com/";

const makeConfig = (linkLimit = 5) => ({
  ...defaultConfig,
  options: {
    ...defaultConfig.options,
    storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, links: linkLimit },
  },
});

describe("LinkStore", () => {
  it("starts with the crawl link in its pending pool", () => {
    const store = new LinkStore(crawlUrl, makeConfig());

    expect(store.getLinkPool()).toEqual([crawlUrl]);
    expect(store.getPendingLinkCount()).toBe(1);
    expect(store.getVisitedLinks()).toEqual([]);
  });

  it("adds unique, valid links from the crawl host only", async () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    const sameHostLink = "https://quotes.example.com/page/2";

    await expect(store.addLinks([sameHostLink, sameHostLink, "https://other.example.com/page", "not a link"])).resolves.toBe(true);

    expect(store.getLinkPool()).toEqual([crawlUrl, sameHostLink]);
    expect(store.getPendingLinkCount()).toBe(2);
  });

  it("takes the next link and marks it in flight until released or visited", async () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    const nextLink = "https://quotes.example.com/page/2";
    await store.addLinks([nextLink]);

    expect(store.takeNextLink()).toBe(crawlUrl);
    expect(store.getLinkPool()).toEqual([nextLink]);
    expect(store.addRetryLink(crawlUrl)).toBe(false);

    store.releaseLink(crawlUrl);
    expect(store.addRetryLink(crawlUrl)).toBe(true);
    expect(store.takeNextLink()).toBe(crawlUrl); // Retry links take priority.

    await expect(store.addVisitedLink(crawlUrl)).resolves.toBe(true);
    expect(store.hasVisitedLink(crawlUrl)).toBe(true);
    expect(store.getVisitedLinkCount()).toBe(1);
  });

  it("returns false when a link is marked visited more than once", async () => {
    const store = new LinkStore(crawlUrl, makeConfig());

    await expect(store.addVisitedLink(crawlUrl)).resolves.toBe(true);
    await expect(store.addVisitedLink(crawlUrl)).resolves.toBe(false);
    expect(store.getVisitedLinks()).toEqual([crawlUrl]);
  });

  it("removes a link from the retry pool if it succeeds later", async () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    const retryLink = store.takeNextLink();
    store.releaseLink(retryLink);
    expect(store.addRetryLink(retryLink)).toBe(true);

    await expect(store.addVisitedLink(retryLink)).resolves.toBe(true);

    expect(store.getRetryPool()).toEqual([]);
    expect(store.getLinkPool()).toEqual([]);
    expect(store.getVisitedLinks()).toEqual([retryLink]);
  });

  it("tracks failed links and prevents them from being retried or rediscovered", async () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    const failedLink = store.takeNextLink();

    store.markLinkFailed(failedLink);

    expect(store.addRetryLink(failedLink)).toBe(false);
    await expect(store.addLinks([failedLink])).resolves.toBe(false);
    expect(store.getLinkPool()).toEqual([]);
  });

  it("takes a random link from the retry pool first", () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    store.takeNextLink();
    store.releaseLink(crawlUrl);
    expect(store.addRetryLink(crawlUrl)).toBe(true);

    const randomSpy = jest.spyOn(Math, "random").mockReturnValue(0);
    try {
      expect(store.takeRandomLink()).toBe(crawlUrl);
      expect(store.getRetryPool()).toEqual([]);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it("throws when taking a link from an empty pool", () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    store.takeNextLink();

    expect(() => store.takeNextLink()).toThrow("Cannot take a link from an empty queue");
    expect(() => store.takeRandomLink()).toThrow("Cannot take a link from an empty queue");
  });

  it("merges pending, retry, and visited links without duplicates", async () => {
    const store = new LinkStore(crawlUrl, makeConfig());
    await store.addLinks(["https://quotes.example.com/page/2"]);
    store.takeNextLink();
    await store.addVisitedLink(crawlUrl);

    expect(store.mergeLinkLists()).toEqual(["https://quotes.example.com/page/2", crawlUrl]);
  });

  it("reaches its no-new-addition limit after consecutive batches add nothing", async () => {
    const store = new LinkStore(crawlUrl, makeConfig(2));
    const knownLink = "https://quotes.example.com/";

    await expect(store.addLinks([knownLink])).resolves.toBe(false);
    expect(store.noNewAdditionLimitReached()).toBe(false);
    await expect(store.addLinks([knownLink])).resolves.toBe(false);
    expect(store.noNewAdditionLimitReached()).toBe(true);
  });

  it("resets its no-new-addition limit when a new link is added", async () => {
    const store = new LinkStore(crawlUrl, makeConfig(2));
    await store.addLinks([crawlUrl]);
    await store.addLinks([crawlUrl]);
    expect(store.noNewAdditionLimitReached()).toBe(true);

    await expect(store.addLinks(["https://quotes.example.com/new"])).resolves.toBe(true);
    expect(store.noNewAdditionLimitReached()).toBe(false);
  });
});
