import { Crawler } from "@/crawler/index";
import { ContentStore } from "@/contentStore/index";
import { URLStore } from "@/urlStore/index";
import type { CrawlerReport, Config, CrawlerFinished } from "@/types";

const crawlerNames = ["Carl", "Donut", "Mordecai", "Mongo", "Katia", "Sir Rendlegore"];

export abstract class OrchestratorFunctions {
  protected idleCrawlers: Crawler[] = [];
  protected activeTasks = new Set<Promise<void>>();
  protected urlStore: URLStore;
  protected contentStore: ContentStore;
  protected config: Config;
  protected pagesCrawled = 0;
  protected readonly crawlers: Crawler[] = [];

  protected debugLogs = false;
  protected exitConditionLogs = true;
  public crawlLog: (CrawlerReport & { linksAdded: boolean })[] = [];

  protected constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL, config);
    this.contentStore = new ContentStore(config);
    this.config = config;
  }

  protected initializeCrawlers(onCrawlerFinished: CrawlerFinished): void {
    for (const name of crawlerNames) {
      this.crawlers.push(new Crawler(name, this.config, onCrawlerFinished));
    }

    this.idleCrawlers = [...this.crawlers];
  }

  protected checkEndConditions(): boolean {
    const numIdleCrawlers = this.idleCrawlers.length;
    const numUrls = this.urlStore.geturlPool().length;

    return (
      numIdleCrawlers > 0 &&
      numUrls > 0 &&
      !this.urlStore.noNewAdditionLimitReached() &&
      !this.contentStore.noNewAdditionLimitReached() &&
      this.pagesCrawled + this.activeTasks.size < this.config.options.totalMaxPages
    );
  }

  protected urlAssigner() {
    const crawler = this.idleCrawlers.shift()!;
    const url = this.urlStore.takeNextUrl();

    if (this.urlStore.hasVisitedURL(url)) {
      if (this.debugLogs) console.log(`📡 ${url} visited: skipping`);
      this.idleCrawlers.push(crawler);
      return true;
    }

    if (this.debugLogs) console.log("➡️  Assigning", url, "to crawler:", `\x1b[36m${crawler.name}\x1b[0m`);

    const task = crawler.crawl(url).finally(() => {
      this.activeTasks.delete(task);
      if (!crawler.getPageLimitReached()) this.idleCrawlers.push(crawler);
    });

    this.activeTasks.add(task);
    if (this.debugLogs) this.idleCrawlers.forEach((idleCrawler) => console.log("🛏️ ", idleCrawler.name));
  }

  protected logExitConditions(): void {
    if (this.idleCrawlers.length <= 0 && this.exitConditionLogs) console.log("⚠️  No idle crawlers, wait for one to become available");
    if (this.urlStore.geturlPool().length <= 0 && this.exitConditionLogs) console.log("⚠️  No URLs left");
    if (this.urlStore.noNewAdditionLimitReached() && this.exitConditionLogs) console.log("⚠️  URL store no addition limit reached");
    if (this.contentStore.noNewAdditionLimitReached() && this.exitConditionLogs) console.log("⚠️  Content store no addition limit reached");
    if (this.pagesCrawled >= this.config.options.totalMaxPages) console.log("⚠️  Total page crawled limit reached");
  }

  protected logIdleCrawlers(): void {
    console.log("Idle Crawlers");
    this.idleCrawlers.forEach((crawler) => console.log("🛏️ ", crawler.name));
  }
}
