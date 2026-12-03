import axios from "axios";
import { load } from "cheerio";
import { URLCache } from "./urlCache";
import type { Config } from "./config";

export class Crawler {
  private urlCache: URLCache;
  private config: Config;

  private crawlsUndertaken = 0;
  private crawlsAwailable = true;

  public constructor(urlCache: URLCache, config: Config) {
    this.urlCache = urlCache;
    this.config = config;
  }

  public getCrawlsAvailable(): boolean {
    return this.crawlsAwailable;
  }
  //? Crawl the webpage, grabs the urls and tries to add them to the urlCache
  //? Also, keeps track of the number of crawls
  // TODO: Double check to see if this is running x times or x-1 times
  public crawl = async (pageToCrawl: string) => {
    console.log(`Crawling page: ${pageToCrawl}`);
    console.log(this.crawlsUndertaken);

    const webpage = await this.fetchPage(pageToCrawl);

    const urlsFoundOnPage = this.extractUrlsFromHtml(webpage, pageToCrawl);

    console.log("🚀 ~ Crawler ~ urlsFoundOnPage:", urlsFoundOnPage);

    urlsFoundOnPage.forEach((urlsOnPage) => {
      this.urlCache.addUrl(urlsOnPage);
    });

    this.urlCache.addVisitedURL(pageToCrawl);

    this.crawlsUndertaken++;

    //* Craw limit reached check
    if (this.crawlsUndertaken >= this.config.options.pageLimit) {
      this.crawlsAwailable = false;
    }
  };

  private async fetchPage(url: string): Promise<string> {
    const response = await axios.get<string>(url, {
      ...requestOptions,
      responseType: "text",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "monzo-crawler-test/1.0",
      },
    });

    return response.data;
  }

  private extractUrlsFromHtml(html: string, urlToCrawl: string): string[] {
    const urls = new Set<string>();
    const dom = load(html);

    for (const element of dom("a[href]").toArray()) {
      const rawUrl = dom(element).attr("href");
      if (!rawUrl || rawUrl.startsWith("#")) {
        continue;
      }

      const normalizedUrl = this.normalizeUrl(rawUrl, urlToCrawl);
      if (normalizedUrl !== null) {
        urls.add(normalizedUrl);
      }
    }

    return [...urls];
  }

  private normalizeUrl(rawUrl: string, urlToCrawl: string): string | null {
    try {
      const url = new URL(rawUrl, urlToCrawl);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return null;
      }

      url.hash = "";
      return url.href;
    } catch {
      return null;
    }
  }
}

const requestOptions = {
  timeout: 10_000,
  validateStatus: (status: number): boolean => status < 400,
  maxRedirects: 0,
};
