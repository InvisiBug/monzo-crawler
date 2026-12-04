import type { Config } from "@/config";
import { fetchPage, extractUrlsFromHtml, generatePageHash } from "./functions";
import type { CrawlData, CrawlerReport } from "@/types";

type CrawlerFinished = (data: CrawlerReport) => void | Promise<void>;

export class Crawler {
  private config: Config;
  private crawlsUndertaken = 0;
  private pageLimitReached = false;

  private debugLog = true;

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

  //? Crawl the webpage, grabs the urls and returns them
  //? Also, keeps track of the number of crawls
  // TODO: Double check to see if this is running x times or x-1 times
  public crawl = async (pageToCrawl: string) => {
    try {
      if (this.debugLog) console.debug(`🧔 Crawler ${this.name} Crawling page: ${pageToCrawl}`);
      // console.log(this.crawlsUndertaken);

      const webpage = await fetchPage(pageToCrawl);

      const urlsFoundOnPage = extractUrlsFromHtml(webpage, pageToCrawl);

      const pageHash = generatePageHash(webpage);

      this.crawlsUndertaken++;
      if (this.debugLog) console.log(`🧔 ~ Crawler \x1b[36m${this.name}\x1b[0m finished ~ crawlsUndertaken:`, this.crawlsUndertaken);

      //* Craw limit reached check
      if (this.crawlsUndertaken >= this.config.options.crawlerDepth) this.pageLimitReached = true;

      await this.crawlerFinished({
        crawlerName: this.name,
        crawledUrl: pageToCrawl,
        urlsFound: urlsFoundOnPage,
        hash: pageHash,
      });
    } catch (e) {
      console.log(e);
    }
  };
}
