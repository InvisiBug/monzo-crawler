import axios from "axios";
import { load } from "cheerio";
import { URLCache } from "./urlCache";
import type { Config } from "./config";

export class Crawler {
  private urlToCrawl: string = "";
  private urlCache: URLCache;
  private config: Config;

  private crawlsUndertaken = 0;
  private crawlsAwailable = true;

  public constructor(urlCache: URLCache, config: Config) {
    this.urlCache = urlCache;
    this.config = config;
  }

  public updateURL = (url: string) => {
    this.urlToCrawl = url;
  };

  public getCrawlsAvailable(): boolean {
    return this.crawlsAwailable;
  }
  //? Crawl the webpage, grabs the urls and tries to add them to the urlCache
  //? Also, keeps track of the number of crawl
  // TODO: Double check to see if this is running x times or x-1 times
  public crawl = async () => {
    console.log(`\n Crawling page: ${this.urlToCrawl}`);

    const webpage = await this.fetchPage(this.urlToCrawl);
    const urlsFoundOnPage = this.extractUrlsFromHtml(webpage, this.urlToCrawl);
    console.log("🚀 ~ Crawler ~ urlsFoundOnPage:", urlsFoundOnPage);

    urlsFoundOnPage.forEach((url) => {
      this.urlCache.addUrl(url);
    });

    console.log("Discovered URLs", this.urlCache.getUrls());
    this.urlCache.addVisitedURL(this.urlToCrawl);

    //* Craw limit reached check
    if (this.crawlsUndertaken >= this.config.options.pageLimit) {
      this.crawlsAwailable = false;
    }

    this.crawlsUndertaken++;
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
};
