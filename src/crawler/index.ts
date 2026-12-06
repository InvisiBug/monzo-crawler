import { fetchPage, extractLinksFromHtml, generatePageHash, extractQuotesFromHtml } from "./functions";
import type { Config, CrawlerFinished, CrawlFailure } from "@/types";

export class Crawler {
  private config: Config;
  private crawlsUndertaken = 0;
  private pageLimitReached = false;

  private debugLog;
  private assessmentLogs;

  public name: string;

  public constructor(
    name: string,
    config: Config,
    private readonly crawlerFinished: CrawlerFinished,
  ) {
    this.config = config;
    this.name = name;

    this.debugLog = config.options.logs.crawler.debug;
    this.assessmentLogs = config.options.logs.crawler.assessment;
  }

  public getPageLimitReached(): boolean {
    return this.pageLimitReached;
  }

  public crawl = async (pageToCrawl: string): Promise<CrawlFailure | undefined> => {
    try {
      if (this.debugLog) console.debug(`🧔 Crawler \x1b[36m${this.name}\x1b[0m Crawling page: ${pageToCrawl}`);
      // console.log(this.crawlsUndertaken);

      const webpage = await fetchPage(pageToCrawl);

      const linksFoundOnPage = extractLinksFromHtml(webpage, pageToCrawl);

      const pageHash = generatePageHash(webpage);

      const quote = extractQuotesFromHtml(webpage);
      // console.log("🚀 ~ Crawler ~ quote:", quote);

      this.crawlsUndertaken++;
      if (this.debugLog) console.log(`🧔 ~ Crawler \x1b[36m${this.name}\x1b[0m finished ~ crawlsUndertaken:`, this.crawlsUndertaken);

      //* Craw limit reached check
      if (this.crawlsUndertaken >= this.config.options.maxPagesPerCrawler) this.pageLimitReached = true;

      if (this.assessmentLogs) console.log({ urlVisited: pageToCrawl, linksFound: linksFoundOnPage });

      await this.crawlerFinished({
        crawlerName: this.name,
        crawledUrl: pageToCrawl,
        linksFound: linksFoundOnPage,
        hash: pageHash,
        quotes: quote,
      });
    } catch (e) {
      // console.log(e);

      const error = e as {
        code?: unknown;
        response?: { status?: unknown };
      };
      const code = typeof error.code === "string" ? error.code : "UNKNOWN_ERROR";
      const status = typeof error.response?.status === "number" ? error.response.status : undefined;

      return status === undefined ? { code } : { code, status };
    }
  };
}
