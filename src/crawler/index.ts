import type { Config } from "@/config";
import { fetchPage, extractUrlsFromHtml, generatePageHash } from "./functions";

export class Crawler {
  private config: Config;
  private crawlsUndertaken = 0;
  private crawlsAwailable = true;

  public constructor(config: Config) {
    this.config = config;
  }

  public getCrawlsAvailable(): boolean {
    return this.crawlsAwailable;
  }

  //? Crawl the webpage, grabs the urls and tries to add them to the urlQueue
  //? Also, keeps track of the number of crawls
  // TODO: Double check to see if this is running x times or x-1 times
  public crawl = async (pageToCrawl: string) => {
    // console.log(`Crawling page: ${pageToCrawl}`);
    // console.log(this.crawlsUndertaken);

    const webpage = await fetchPage(pageToCrawl);

    const urlsFoundOnPage = extractUrlsFromHtml(webpage, pageToCrawl);

    const pageHash = generatePageHash(webpage);

    this.crawlsUndertaken++;

    //* Craw limit reached check
    if (this.crawlsUndertaken >= this.config.options.pageLimit) {
      this.crawlsAwailable = false;
    }

    return {
      crawledUrl: pageToCrawl,
      urlsFound: urlsFoundOnPage,
      hash: pageHash,
    };
  };
}
