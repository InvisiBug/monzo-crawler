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
      if (!this.crawler.getCrawlsAvailable()) {
        console.log("Crawl limit reached. Stopping further crawls.");
        console.log("🚀 ~ Coordinator ~ run ~ this.urlCache.getUrls():", this.urlCache.getUrls());
        break;
      }

      if (this.urlCache.getVisitedUrls().includes(url)) {
        continue;
      }

      console.log("🚀 ~ Coordinator ~ run ~ url:", url);
      this.crawler.updateURL(url);
      await this.crawler.crawl();
    }

    // console.log("URLS discovered:", this.urlCache.getUrls());
  }
}
