import { URLCache } from "./urlCache";
import { Crawler } from "./crawler";
import type { Config } from "./config";
export class Coordinator {
  private urlCache: URLCache;
  private crawler: Crawler;
  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.urlCache = new URLCache(crawlURL);
    this.crawler = new Crawler(this.urlCache, config);
    this.config = config;
  }

  public async run() {
    for (const url of this.urlCache.getUrls()) {
      console.log("\n\nChecking URL:", url);

      if (!this.crawler.getCrawlsAvailable()) {
        console.log("Crawl limit reached. Stopping further crawls.");
        // console.log("🚀 ~ Coordinator ~ run ~ this.urlCache.getUrls():", this.urlCache.getUrls());
        break;
      }

      if (this.urlCache.getVisitedUrls().includes(url)) {
        console.log("URL already visited. Skipping:", url);
        continue;
      }


      await this.crawler.crawl(url);
    }

    // console.log("URLS discovered:", this.urlCache.getUrls());
  }
}
