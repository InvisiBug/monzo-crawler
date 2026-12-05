import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import { Crawler } from "../index.js";
import { generatePageHash } from "../functions.js";
import type { Config, CrawlerFinished } from "@/types";

describe("Crawler", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  const name = "crawler";

  const config: Config = {
    crawlURL: "https://crawlme.monzo.com/index.html",
    options: {
      totalMaxPages: 10,
      maxPagesPerCrawler: 2,
      crawlerAssignmentDelay: 500,
      noNewLinkLimit: 150,
      maxCrawlAttemptsPerUrl: 3,
    },
  };

  const crawlerFinished = jest.fn() as CrawlerFinished;

  it("returns the page, discovered URLs, and page hash", async () => {
    const html = `
    <html>
      <a href="/about.html">About</a>
    </html>`;

    const response = { data: html } as unknown as AxiosResponse<string>;
    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(response);

    const crawler = new Crawler(name, config, crawlerFinished);

    await crawler.crawl(config.crawlURL);

    expect(crawlerFinished).toHaveBeenCalledWith({
      crawlerName: name,
      crawledUrl: config.crawlURL,
      urlsFound: ["https://crawlme.monzo.com/about.html"],
      hash: generatePageHash(html),
    });

    expect(getSpy).toHaveBeenCalledWith(config.crawlURL, expect.objectContaining({ responseType: "text" }));
  });

  it("marks crawling unavailable after reaching the page limit", async () => {
    const pageToCrawl = "https://crawlme.monzo.com/index.html";

    const response = { data: "<html></html>" } as unknown as AxiosResponse<string>;

    jest.spyOn(axios, "get").mockResolvedValue(response);

    const crawler = new Crawler(name, config, crawlerFinished);
    expect(crawler.getPageLimitReached()).toBe(false);

    await crawler.crawl(pageToCrawl);
    await crawler.crawl(pageToCrawl);
    expect(crawler.getPageLimitReached()).toBe(true);
  });
});
