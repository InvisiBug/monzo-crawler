import { URLStore } from "@/urlStore/index";
import { ContentStore } from "@/contentStore/index";
import { Crawler } from "@/crawler/index";
import type { Config } from "@/config";
import type { CrawlData } from "@/types";

export class Coordinator {
  private urlStore: URLStore;
  private contentStore: ContentStore;
  private crawler: Crawler;
  private config: Config;

  public crawlLog: CrawlData[] = [];

  public constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL, config);
    this.crawler = new Crawler(config, this.crawlerFinished);
    this.contentStore = new ContentStore();
    this.config = config;
  }

  public async run() {
    await this.crawl();
  }

  private crawlerFinished = (crawlData: CrawlData) => {
    console.log("🚀 ~ Coordinator ~ crawlData:", crawlData);

    this.crawlLog.push(crawlData);

    this.updateURLStore(crawlData);
  };

  private updateURLStore = async (data: CrawlData) => {
    await this.urlStore.addUrls(data.urlsFound);
    await this.urlStore.addVisitedURL(data.crawledUrl);

    // this.urlStore.logStore();
  };

  private crawl = async () => {
    for (const url of this.urlStore.getUrls()) {
      if (this.crawler.getState() == "finished" || this.crawler.getState() == "error") continue;
      if (this.urlStore.getHaltedDueToNoNewLinks()) break;
      if (this.urlStore.getVisitedUrls().includes(url)) continue;
      await this.crawler.crawl(url);
    }

    // console.log("crawl Log", this.crawlLog);
    this.urlStore.logStore();
  };
}
