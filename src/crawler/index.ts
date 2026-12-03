import type { Config } from "@/config";
import { fetchPage, extractUrlsFromHtml, generatePageHash } from "./functions";
import type { CrawlData } from "@/types";

type CrawlerFinished = (data: CrawlData) => void;

export class Crawler {
  private config: Config;
  private crawlsUndertaken = 0;
  private crawlsAwailable = true;
  private debugLog = false;
  public state: State = "idle";

  public constructor(
    config: Config,
    private readonly crawlerFinished: CrawlerFinished,
  ) {
    this.config = config;
  }

  public getCrawlsAvailable(): boolean {
    return this.crawlsAwailable;
  }

  public getState(): string {
    return this.state;
  }

  //? Crawl the webpage, grabs the urls and returns them
  //? Also, keeps track of the number of crawls
  // TODO: Double check to see if this is running x times or x-1 times
  public crawl = async (pageToCrawl: string) => {
    try {
      // if (this.state === "running") {
      //   if (this.crawlsUndertaken >= this.config.options.pageLimit) {
      //     this.state = "finished";
      //   }
      // }

      this.state = "running";
      if (this.debugLog) console.debug(`Crawling page: ${pageToCrawl}`);
      // console.log(this.crawlsUndertaken);

      const webpage = await fetchPage(pageToCrawl);

      const urlsFoundOnPage = extractUrlsFromHtml(webpage, pageToCrawl);

      const pageHash = generatePageHash(webpage);

      this.crawlsUndertaken++;
      if (this.debugLog) console.log("🚀 ~ Crawler ~ crawlsUndertaken:", this.crawlsUndertaken, this.config.options.pageLimit);

      //* Craw limit reached check
      if (this.crawlsUndertaken >= this.config.options.pageLimit) {
        this.crawlsAwailable = false;
        this.state = "finished";
      }

      this.crawlerFinished({
        crawledUrl: pageToCrawl,
        urlsFound: urlsFoundOnPage,
        hash: pageHash,
      });

      this.state = "idle";
    } catch (e) {
      this.state = "error";
      console.log(e);
    }
  };
}

type State = "idle" | "running" | "finished" | "error";
