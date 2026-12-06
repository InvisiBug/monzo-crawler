import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import { Crawler } from "../index.js";
import { generatePageHash } from "../functions.js";
import type { Config, CrawlerFinished } from "@/types";
import { config as defaultConfig } from "@/config";

describe("Crawler", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  const name = "crawler";

  const config: Config = {
    ...defaultConfig,
    crawlURL: "https://crawlme.monzo.com/index.html",
    options: {
      ...defaultConfig.options,
      maxPagesPerCrawler: 2,
    },
  };

  const crawlerFinished = jest.fn() as CrawlerFinished;

  it("returns the page, discovered URLs, and page hash", async () => {
    const html = `
    <html>
      <a href="/about.html">About</a>
      <p>“A crawler quote.”</p>
    </html>`;

    const response = { data: html } as unknown as AxiosResponse<string>;
    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(response);
    jest.spyOn(console, "log").mockImplementation(() => {});

    const crawler = new Crawler(name, config, crawlerFinished);

    await crawler.crawl(config.crawlURL);

    expect(crawlerFinished).toHaveBeenCalledWith({
      crawlerName: name,
      crawledUrl: config.crawlURL,
      linksFound: ["https://crawlme.monzo.com/about.html"],
      hash: generatePageHash(html),
      quotes: ["A crawler quote."],
    });

    expect(getSpy).toHaveBeenCalledWith(config.crawlURL, expect.objectContaining({ responseType: "text" }));
  });

  it("marks crawling unavailable after reaching the page limit", async () => {
    const pageToCrawl = "https://crawlme.monzo.com/index.html";

    const response = { data: "<html></html>" } as unknown as AxiosResponse<string>;

    jest.spyOn(axios, "get").mockResolvedValue(response);
    jest.spyOn(console, "log").mockImplementation(() => {});

    const crawler = new Crawler(name, config, crawlerFinished);
    expect(crawler.getPageLimitReached()).toBe(false);

    await crawler.crawl(pageToCrawl);
    await crawler.crawl(pageToCrawl);
    expect(crawler.getPageLimitReached()).toBe(true);
  });

  it("does not reach the page limit when a crawl fails", async () => {
    const failure = Object.assign(new Error("Connection reset"), { code: "ECONNRESET" });

    jest.spyOn(axios, "get").mockRejectedValue(failure);
    jest.spyOn(console, "log").mockImplementation(() => {});

    const callback = jest.fn() as CrawlerFinished;
    const crawler = new Crawler(name, config, callback);

    await expect(crawler.crawl(config.crawlURL)).resolves.toEqual({ code: "ECONNRESET" });
    expect(crawler.getPageLimitReached()).toBe(false);
    expect(callback).not.toHaveBeenCalled();
  });

  it("returns the HTTP status alongside a request error code", async () => {
    const failure = Object.assign(new Error("Service unavailable"), {
      code: "ERR_BAD_RESPONSE",
      response: { status: 503 },
    });

    jest.spyOn(axios, "get").mockRejectedValue(failure);
    jest.spyOn(console, "log").mockImplementation(() => {});

    const crawler = new Crawler(name, config, jest.fn() as CrawlerFinished);

    await expect(crawler.crawl(config.crawlURL)).resolves.toEqual({
      code: "ERR_BAD_RESPONSE",
      status: 503,
    });
  });

  it("uses UNKNOWN_ERROR when the thrown value has no string error code", async () => {
    jest.spyOn(axios, "get").mockRejectedValue({ code: 123 });
    jest.spyOn(console, "log").mockImplementation(() => {});

    const crawler = new Crawler(name, config, jest.fn() as CrawlerFinished);

    await expect(crawler.crawl(config.crawlURL)).resolves.toEqual({ code: "UNKNOWN_ERROR" });
  });
});
