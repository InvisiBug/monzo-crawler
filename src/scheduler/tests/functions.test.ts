import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { ContentStore } from "@/stores/contentStore";
import { QuoteStore } from "@/stores/quotesStore";
import { LinkStore } from "@/stores/linkStore";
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
    const linkStore = new LinkStore(crawlUrl, config);
    const contentStore = new ContentStore(config);
    const quoteStore = new QuoteStore(config);
    const linkRetries = new Map([[crawlUrl, 1]]);
    const crawlLog: CrawlLog[] = [];
    const incrementPagesCrawled = jest.fn();
    expect(linkStore.takeNextLink()).toBe(crawlUrl);

    const data = {
      crawlerName: "Carl",
      crawledUrl: crawlUrl,
      linksFound: ["https://quotes.example.com/page/2"],
      hash: 1234,
      quotes: ["A quote.", " Another quote. "],
    };

    await crawlerFinished(data, linkStore, contentStore, quoteStore, linkRetries, incrementPagesCrawled, crawlLog, false);

    expect(linkRetries.has(crawlUrl)).toBe(false);
    expect(incrementPagesCrawled).toHaveBeenCalledTimes(1);
    expect(linkStore.hasVisitedLink(crawlUrl)).toBe(true);
    expect(linkStore.getLinkPool()).toEqual(["https://quotes.example.com/page/2"]);
    expect(contentStore.getHashes()).toEqual([{ crawledUrl: crawlUrl, hash: 1234 }]);
    expect(quoteStore.getEntries()).toEqual(["A quote.", "Another quote."]);
    expect(crawlLog).toEqual([{ ...data, linksAdded: true }]);
  });

  it("records when no newly discovered links were added", async () => {
    const config = makeConfig();
    const linkStore = new LinkStore(crawlUrl, config);
    const contentStore = new ContentStore(config);
    const quoteStore = new QuoteStore(config);
    const crawlLog: CrawlLog[] = [];
    const data = { crawlerName: "Carl", crawledUrl: crawlUrl, linksFound: [], hash: 1 };
    expect(linkStore.takeNextLink()).toBe(crawlUrl);

    await crawlerFinished(data, linkStore, contentStore, quoteStore, new Map(), () => {}, crawlLog, false);

    expect(crawlLog).toEqual([{ ...data, linksAdded: false }]);
    expect(linkStore.getVisitedLinks()).toEqual([crawlUrl]);
  });
});

describe("fetchFailed", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("releases and queues the link for retry while attempts remain", async () => {
    const config = makeConfig(3);
    const linkStore = new LinkStore(crawlUrl, config);
    const link = linkStore.takeNextLink();
    const retries = new Map<string, number>();
    jest.spyOn(console, "warn").mockImplementation(() => {});
    jest.spyOn(console, "log").mockImplementation(() => {});

    await fetchFailed(link, linkStore, { code: "ECONNRESET" }, retries, config, false);

    expect(retries.get(link)).toBe(1);
    expect(linkStore.getRetryPool()).toEqual([link]);
    expect(linkStore.getPendingLinkCount()).toBe(1);
    expect(linkStore.getVisitedLinks()).toEqual([]);
  });

  it("marks the link failed when the retry limit is reached", async () => {
    const config = makeConfig(2);
    const linkStore = new LinkStore(crawlUrl, config);
    const link = linkStore.takeNextLink();
    const retries = new Map([[link, 1]]);
    jest.spyOn(console, "warn").mockImplementation(() => {});

    await fetchFailed(link, linkStore, { code: "HTTP_ERROR", status: 500 }, retries, config, false);

    expect(retries.get(link)).toBe(2);
    expect(linkStore.getRetryPool()).toEqual([]);
    expect(linkStore.getPendingLinkCount()).toBe(0);
    expect(linkStore.addRetryLink(link)).toBe(false);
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
