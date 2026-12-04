import { writeFile } from "node:fs/promises";
import { ContentStore } from "@/contentStore/index";
import { Crawler } from "@/crawler/index";
import type { CrawlerReport, Config } from "@/types";
import { URLStore } from "@/urlStore/index";

const crawlerNames = ["Carl", "Donut", "Mordecai", "Mongo", "Katia", "Sir Rendlegore"];

export class Orchestrator {
  private name = "Royal Court of Princess Donut";
  private readonly urlStore: URLStore;
  private readonly contentStore: ContentStore;
  private readonly crawlers: Crawler[] = [];
  private readonly config: Config;

  private activeTasks = new Set<Promise<void>>();
  private idleCrawlers: Crawler[] = [];

  private debugLogs = false;
  private appLogs = true;
  private exitConditionLogs = true;

  public crawlLog: (CrawlerReport & { linksAdded: boolean })[] = [];
  private pagesCrawled = 0;

  public constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL, config);
    this.contentStore = new ContentStore(config);
    this.config = config;

    // Instantiate crawlers based on list of names
    for (const name of crawlerNames) {
      this.crawlers.push(new Crawler(name, config, this.crawlerFinished));
    }

    // Add all crawlers to idle crawlers pool
    this.idleCrawlers = [...this.crawlers];
  }

  public async run(): Promise<void> {
    if (this.debugLogs) this.logIdleCrawlers();

    while (true) {
      if (this.exitConditionLogs) this.logExitConditions();

      while (
        //* End condition checks
        this.idleCrawlers.length > 0 &&
        this.urlStore.getValidUrls().length > 0 &&
        !this.urlStore.noNewAdditionLimitReached() &&
        !this.contentStore.noNewAdditionLimitReached() &&
        this.pagesCrawled + this.activeTasks.size < this.config.options.totalSystemDepth
      ) {
        if (this.debugLogs) this.logIdleCrawlers();
        await delay(this.config.options.crawlerAssignmentDelay); // pause for 1 second

        //* Crawler assignments
        const val = this.urlAssigner();
        if (val) continue;
      }

      if (this.activeTasks.size === 0) break;

      if (this.urlStore.getValidUrls().length === 0 && this.activeTasks.size === 0) {
        if (this.debugLogs) console.log("No URLs left to crawl");
        break;
      }

      await Promise.race(this.activeTasks);
    }

    // this.urlStore.logStore();

    await writeFile("crawl-log.json", JSON.stringify(this.crawlLog, null, 2), "utf8");
  }

  private readonly urlAssigner = () => {
    const crawler = this.idleCrawlers.shift()!; // Take a crawler (First on the list)

    const url = this.urlStore.takeNextUrl(); // Take a URL

    // Check to see if url is known, if so add crawler back into the pool
    if (this.urlStore.hasVisitedURL(url)) {
      if (this.debugLogs) console.log(`📡 ${url} visited: skipping`);
      this.idleCrawlers.push(crawler);
      return true;
      // continue;
    }

    if (this.debugLogs) console.log("➡️  Assigning", url, "to crawler:", `\x1b[36m${crawler.name}\x1b[0m`);

    const task = crawler.crawl(url).finally(() => {
      this.activeTasks.delete(task);

      // Add back to idle crawlers if the page limit hasnt been reached
      if (!crawler.getPageLimitReached()) {
        this.idleCrawlers.push(crawler);
      }
    });

    this.activeTasks.add(task);
    if (this.debugLogs) this.idleCrawlers.forEach((crawler) => console.log("🛏️ ", crawler.name));
  };

  private readonly crawlerFinished = async (crawlData: CrawlerReport): Promise<void> => {
    this.pagesCrawled++;

    if (this.appLogs) console.log("Crawl Finished", crawlData);
    const linksAdded = await this.urlStore.addUrls(crawlData.urlsFound, false);
    this.crawlLog.push({ ...crawlData, linksAdded });

    await this.urlStore.addVisitedURL(crawlData.crawledUrl);
    this.contentStore.addPageHash({ crawledUrl: crawlData.crawledUrl, hash: crawlData.hash });
  };

  private logExitConditions = () => {
    if (this.idleCrawlers.length <= 0 && this.exitConditionLogs) console.log("⚠️  No idle crawlers, wait for one to become available");
    if (this.urlStore.getValidUrls().length <= 0 && this.exitConditionLogs) console.log("⚠️  No URLs left");
    if (this.urlStore.noNewAdditionLimitReached() && this.exitConditionLogs) console.log("⚠️  URL store no addition limit reached");
    if (this.contentStore.noNewAdditionLimitReached() && this.exitConditionLogs) console.log("⚠️  Content store no addition limit reached");
    if (this.pagesCrawled >= this.config.options.totalSystemDepth) console.log("⚠️  Total page crawled limit reached");
  };

  private logIdleCrawlers = () => {
    console.log("Idle Crawlers");
    this.idleCrawlers.forEach((crawler) => {
      console.log("🛏️ ", crawler.name);
    });
  };
}

const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
