import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import type { Config } from "@/config.js";
import { Crawler } from "../index.js";
import { generatePageHash } from "../functions.js";

describe("Crawler", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the page, discovered URLs, and page hash", async () => {
    const crawledUrl = "https://crawlme.monzo.com/index.html";
    const html = `
    <html>
      <a href="/about.html">About</a>
    </html>`;

    const config: Config = {
      crawlURL: crawledUrl,
      options: { pageLimit: 2, delay: 0 },
    };

    const response = { data: html } as unknown as AxiosResponse<string>;
    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(response);

    const crawler = new Crawler(config);

    await expect(crawler.crawl(crawledUrl)).resolves.toEqual({
      crawledUrl,
      urlsFound: ["https://crawlme.monzo.com/about.html"],
      hash: generatePageHash(html),
    });

    expect(getSpy).toHaveBeenCalledWith(crawledUrl, expect.objectContaining({ responseType: "text" }));
  });

  it("marks crawling unavailable after reaching the page limit", async () => {
    const pageToCrawl = "https://crawlme.monzo.com/index.html";

    const config: Config = {
      crawlURL: pageToCrawl,
      options: { pageLimit: 1, delay: 0 },
    };

    const response = { data: "<html></html>" } as unknown as AxiosResponse<string>;

    jest.spyOn(axios, "get").mockResolvedValue(response);

    const crawler = new Crawler(config);
    expect(crawler.getCrawlsAvailable()).toBe(true);

    await crawler.crawl(pageToCrawl);
    expect(crawler.getCrawlsAvailable()).toBe(false);
  });
});
