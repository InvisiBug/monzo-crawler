import { describe, expect, it, jest } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { URLStore } from "../index";

const crawlUrl = "https://quotes.example.com/";

const makeConfig = (urlLimit = 5) => ({
  ...defaultConfig,
  options: {
    ...defaultConfig.options,
    storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, url: urlLimit },
  },
});

describe("URLStore", () => {
  it("starts with the crawl URL in its pending pool", () => {
    const store = new URLStore(crawlUrl, makeConfig());

    expect(store.getUrlPool()).toEqual([crawlUrl]);
    expect(store.getPendingUrlCount()).toBe(1);
    expect(store.getVisitedUrls()).toEqual([]);
  });

  it("adds unique, valid URLs from the crawl host only", async () => {
    const store = new URLStore(crawlUrl, makeConfig());
    const sameHostUrl = "https://quotes.example.com/page/2";

    await expect(store.addUrls([sameHostUrl, sameHostUrl, "https://other.example.com/page", "not a URL"])).resolves.toBe(true);

    expect(store.getUrlPool()).toEqual([crawlUrl, sameHostUrl]);
    expect(store.getPendingUrlCount()).toBe(2);
  });

  it("takes the next URL and marks it in flight until released or visited", async () => {
    const store = new URLStore(crawlUrl, makeConfig());
    const nextUrl = "https://quotes.example.com/page/2";
    await store.addUrls([nextUrl]);

    expect(store.takeNextUrl()).toBe(crawlUrl);
    expect(store.getUrlPool()).toEqual([nextUrl]);
    expect(store.addRetryUrl(crawlUrl)).toBe(false);

    store.releaseUrl(crawlUrl);
    expect(store.addRetryUrl(crawlUrl)).toBe(true);
    expect(store.takeNextUrl()).toBe(crawlUrl); // Retry URLs take priority.

    await expect(store.addVisitedURL(crawlUrl)).resolves.toBe(true);
    expect(store.hasVisitedUrl(crawlUrl)).toBe(true);
    expect(store.getVisitedUrlCount()).toBe(1);
  });

  it("returns false when a URL is marked visited more than once", async () => {
    const store = new URLStore(crawlUrl, makeConfig());

    await expect(store.addVisitedURL(crawlUrl)).resolves.toBe(true);
    await expect(store.addVisitedURL(crawlUrl)).resolves.toBe(false);
    expect(store.getVisitedUrls()).toEqual([crawlUrl]);
  });

  it("tracks failed URLs and prevents them from being retried or rediscovered", async () => {
    const store = new URLStore(crawlUrl, makeConfig());
    const failedUrl = store.takeNextUrl();

    store.markUrlFailed(failedUrl);

    expect(store.addRetryUrl(failedUrl)).toBe(false);
    await expect(store.addUrls([failedUrl])).resolves.toBe(false);
    expect(store.getUrlPool()).toEqual([]);
  });

  it("takes a random URL from the retry pool first", () => {
    const store = new URLStore(crawlUrl, makeConfig());
    store.takeNextUrl();
    store.releaseUrl(crawlUrl);
    expect(store.addRetryUrl(crawlUrl)).toBe(true);

    const randomSpy = jest.spyOn(Math, "random").mockReturnValue(0);
    try {
      expect(store.takeRandomUrl()).toBe(crawlUrl);
      expect(store.getRetryPool()).toEqual([]);
    } finally {
      randomSpy.mockRestore();
    }
  });

  it("throws when taking a URL from an empty pool", () => {
    const store = new URLStore(crawlUrl, makeConfig());
    store.takeNextUrl();

    expect(() => store.takeNextUrl()).toThrow("Cannot take a URL from an empty queue");
    expect(() => store.takeRandomUrl()).toThrow("Cannot take a URL from an empty queue");
  });

  it("merges pending, retry, and visited URLs without duplicates", async () => {
    const store = new URLStore(crawlUrl, makeConfig());
    await store.addUrls(["https://quotes.example.com/page/2"]);
    store.takeNextUrl();
    await store.addVisitedURL(crawlUrl);

    expect(store.mergeUrlLists()).toEqual(["https://quotes.example.com/page/2", crawlUrl]);
  });

  it("reaches its no-new-addition limit after consecutive batches add nothing", async () => {
    const store = new URLStore(crawlUrl, makeConfig(2));
    const knownUrl = "https://quotes.example.com/";

    await expect(store.addUrls([knownUrl])).resolves.toBe(false);
    expect(store.noNewAdditionLimitReached()).toBe(false);
    await expect(store.addUrls([knownUrl])).resolves.toBe(false);
    expect(store.noNewAdditionLimitReached()).toBe(true);
  });

  it("resets its no-new-addition limit when a new URL is added", async () => {
    const store = new URLStore(crawlUrl, makeConfig(2));
    await store.addUrls([crawlUrl]);
    await store.addUrls([crawlUrl]);
    expect(store.noNewAdditionLimitReached()).toBe(true);

    await expect(store.addUrls(["https://quotes.example.com/new"])).resolves.toBe(true);
    expect(store.noNewAdditionLimitReached()).toBe(false);
  });
});
