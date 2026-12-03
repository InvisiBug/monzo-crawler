import { URLQueue } from "../urlQueue/index.js";
import { PageHashDB } from "../pageHashDB/index.js";
import { Crawler } from "../crawler/index.js";
import type { Config } from "../config.js";

export class Coordinator {
  private urlQueue: URLQueue;
  private crawler: Crawler;
  private config: Config;
  private pageHashDB: PageHashDB;

  public constructor(crawlURL: string, config: Config) {
    this.urlQueue = new URLQueue(crawlURL);
    this.crawler = new Crawler(config);
    this.pageHashDB = new PageHashDB();
    this.config = config;
  }

  public async run() {
    for (const url of this.urlQueue.getUrls()) {
      console.log("\n\nChecking URL:", url);

      if (!this.crawler.getCrawlsAvailable()) {
        console.log("Crawl limit reached. Stopping further crawls.");
        console.log("🚀 ~ Coordinator ~ run ~ this.urlQueue.getUrls():", this.urlQueue.getUrls());
        break;
      }

      if (this.urlQueue.getVisitedUrls().includes(url)) {
        console.log("URL already visited. Skipping:", url);
        continue;
      }

      //* Prioritiser

      console.log("URL not visited. Crawling:");
      const { page, urls, hash } = await this.crawler.crawl(url);

      console.log("🚀 ~ Coordinator ~ run ~ hash:", hash);

      this.urlQueue.addVisitedURL(page);

      this.pageHashDB.addPageHash({ page, hash });

      for (const url of urls) {
        this.urlQueue.addUrl(url);
      }
    }

    // console.log(this.pageHashDB.getHashes());

    // console.log("URLS discovered:", this.urlQueue.getUrls());
  }
}
