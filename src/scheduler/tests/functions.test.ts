import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { ContentStore } from "@/stores/contentStore";
import { QuoteStore } from "@/stores/quotesStore";
import { URLStore } from "@/stores/urlStore";
import type { CrawlLog } from "@/types";
import { crawlerFinished, fetchFailed, logIdleCrawlers } from "../functions";

const crawlUrl = "https://quotes.example.com/";
const makeConfig = (maxUrlRetries = 3) => ({
  ...defaultConfig,
  options: { ...defaultConfig.options, maxUrlRetries },
});

describe("crawlerFinished", () => {
  it("records a successful crawl and its discovered content", async () => {
    const config = makeConfig();
    const urlStore = new URLStore(crawlUrl, config);
    const contentStore = new ContentStore(config);
    const quoteStore = new QuoteStore(config);
    const urlRetries = new Map([[crawlUrl, 1]]);
    const crawlLog: CrawlLog[] = [];
    const incrementPagesCrawled = jest.fn();
    expect(urlStore.takeNextUrl()).toBe(crawlUrl);

    const data = {
      crawlerName: "Carl",
      crawledUrl: crawlUrl,
      urlsFound: ["https://quotes.example.com/page/2"],
      hash: 1234,
      quotes: ["A quote.", " Another quote. "],
    };

    await crawlerFinished(data, urlStore, contentStore, quoteStore, urlRetries, incrementPagesCrawled, crawlLog, false);

    expect(urlRetries.has(crawlUrl)).toBe(false);
    expect(incrementPagesCrawled).toHaveBeenCalledTimes(1);
    expect(urlStore.hasVisitedUrl(crawlUrl)).toBe(true);
    expect(urlStore.getUrlPool()).toEqual(["https://quotes.example.com/page/2"]);
    expect(contentStore.getHashes()).toEqual([{ crawledUrl: crawlUrl, hash: 1234 }]);
    expect(quoteStore.getEntries()).toEqual(["A quote.", "Another quote."]);
    expect(crawlLog).toEqual([{ ...data, linksAdded: true }]);
  });

  it("records when no newly discovered URLs were added", async () => {
    const config = makeConfig();
    const urlStore = new URLStore(crawlUrl, config);
    const contentStore = new ContentStore(config);
    const quoteStore = new QuoteStore(config);
    const crawlLog: CrawlLog[] = [];
    const data = { crawlerName: "Carl", crawledUrl: crawlUrl, urlsFound: [], hash: 1 };
    expect(urlStore.takeNextUrl()).toBe(crawlUrl);

    await crawlerFinished(data, urlStore, contentStore, quoteStore, new Map(), () => {}, crawlLog, false);

    expect(crawlLog).toEqual([{ ...data, linksAdded: false }]);
    expect(urlStore.getVisitedUrls()).toEqual([crawlUrl]);
  });
});

describe("fetchFailed", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("releases and queues the URL for retry while attempts remain", async () => {
    const config = makeConfig(3);
    const urlStore = new URLStore(crawlUrl, config);
    const url = urlStore.takeNextUrl();
    const retries = new Map<string, number>();
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "log").mockImplementation(() => {});

    await fetchFailed(url, urlStore, { code: "ECONNRESET" }, retries, config, false);

    expect(retries.get(url)).toBe(1);
    expect(urlStore.getRetryPool()).toEqual([url]);
    expect(urlStore.getPendingUrlCount()).toBe(1);
    expect(urlStore.getVisitedUrls()).toEqual([]);
  });

  it("marks the URL failed when the retry limit is reached", async () => {
    const config = makeConfig(2);
    const urlStore = new URLStore(crawlUrl, config);
    const url = urlStore.takeNextUrl();
    const retries = new Map([[url, 1]]);
    jest.spyOn(console, "warn").mockImplementation(() => {});

    await fetchFailed(url, urlStore, { code: "HTTP_ERROR", status: 500 }, retries, config, false);

    expect(retries.get(url)).toBe(2);
    expect(urlStore.getRetryPool()).toEqual([]);
    expect(urlStore.getPendingUrlCount()).toBe(0);
    expect(urlStore.addRetryUrl(url)).toBe(false);
  });
});

describe("logIdleCrawlers", () => {
  it("logs the crawler names in the idle set", () => {
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});
    const idleCrawlers = new Set([{ name: "Carl" }, { name: "Donut" }]);

    logIdleCrawlers(idleCrawlers as never);

    expect(logSpy).toHaveBeenCalledWith("Idle Crawlers");
    expect(logSpy).toHaveBeenCalledWith("🛏️ ", "Carl");
    expect(logSpy).toHaveBeenCalledWith("🛏️ ", "Donut");
    logSpy.mockRestore();
  });
});
