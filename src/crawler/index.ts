import { fetchPage, extractUrlsFromHtml, generatePageHash } from "./functions";
import type { Config, CrawlerFinished } from "@/types";

export class Crawler {
  private config: Config;
  private crawlsUndertaken = 0;
  private pageLimitReached = false;

  private debugLog = false;

  public name: string;

  public constructor(
    name: string,
    config: Config,
    private readonly crawlerFinished: CrawlerFinished,
  ) {
    this.config = config;
    this.name = name;
  }

  public getPageLimitReached(): boolean {
    return this.pageLimitReached;
  }

  public crawl = async (pageToCrawl: string): Promise<boolean> => {
    try {
      if (this.debugLog) console.debug(`🧔 Crawler ${this.name} Crawling page: ${pageToCrawl}`);
      // console.log(this.crawlsUndertaken);

      const webpage = await fetchPage(pageToCrawl);

      const urlsFoundOnPage = extractUrlsFromHtml(webpage, pageToCrawl);

      const pageHash = generatePageHash(webpage);

      this.crawlsUndertaken++;
      if (this.debugLog) console.log(`🧔 ~ Crawler \x1b[36m${this.name}\x1b[0m finished ~ crawlsUndertaken:`, this.crawlsUndertaken);

      //* Craw limit reached check
      if (this.crawlsUndertaken >= this.config.options.maxPagesPerCrawler) this.pageLimitReached = true;

      await this.crawlerFinished({
        crawlerName: this.name,
        crawledUrl: pageToCrawl,
        urlsFound: urlsFoundOnPage,
        hash: pageHash,
      });
      return true;
    } catch (e) {
      console.log(e);
      return false;
    }
  };
}
