import { URLStore } from "@/urlStore/index";
import { ContentStore } from "@/contentStore/index";
import { Crawler } from "@/crawler/index";
import type { Config } from "@/config";

export class Coordinator {
  private urlStore: URLStore;
  private contentStore: ContentStore;
  private crawler: Crawler;
  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL);
    this.crawler = new Crawler(config);
    this.contentStore = new ContentStore();
    this.config = config;
  }

  public async run() {
    for (const url of this.urlStore.getUrls()) {
      console.log("\n\nChecking URL:", url);

      if (!this.crawler.getCrawlsAvailable()) {
        console.log("Crawl limit reached. Stopping further crawls.");
        console.log("🚀 ~ Coordinator ~ run ~ this.urlStore.getUrls():", this.urlStore.getUrls());
        break;
      }

      if (this.urlStore.getVisitedUrls().includes(url)) {
        console.log("URL already visited. Skipping:", url);
        continue;
      }

      //* Prioritiser

      console.log("URL not visited. Crawling:");
      const { page, urls, hash } = await this.crawler.crawl(url);

      console.log("🚀 ~ Coordinator ~ run ~ hash:", hash);

      this.urlStore.addVisitedURL(page);

      this.contentStore.addPageHash({ page, hash });

      for (const url of urls) {
        this.urlStore.addUrl(url);
      }
    }

    // console.log(this.pageHashDB.getHashes());

    // console.log("URLS discovered:", this.urlQueue.getUrls());
  }
}
