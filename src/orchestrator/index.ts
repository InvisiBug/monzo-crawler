import { writeFile } from "node:fs/promises";
import { ContentStore } from "@/contentStore/index";
import { Crawler } from "@/crawler/index";
import type { CrawlerReport, Config } from "@/types";
import { URLStore } from "@/urlStore/index";

const crawlerNames = ["Carl", "Donut", "Mordecai", "Mongo", "Katia", "Sir Rendlegore"];
// const crawlerNames = Array.from({ length: 700 }, (_, i) => String(i));

export class Orchestrator {
  private name = "Royal Court of Princess Donut";
  private readonly urlStore: URLStore;
  private readonly contentStore: ContentStore;
  private startTime = performance.now();

  private readonly config: Config;

  private activeCrawlers = new Set<Promise<void>>();
  private idleCrawlers: Crawler[] = [];
  private crawlAttempts = new Map<string, number>();

  private debugLogs = false;
  private appLogs = true;
  private exitConditionLogs = false;

  public crawlLog: (CrawlerReport & { linksAdded: boolean })[] = [];
  private pagesCrawled = 0;

  public constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL, config);
    this.contentStore = new ContentStore(config);
    this.config = config;

    for (const name of crawlerNames) {
      this.idleCrawlers.push(new Crawler(name, config, this.crawlerFinished)); // Instantiate crawlers based on list of names
    }
  }

  /*
    * run
    The heart of the system
    This is what runs the crawlerScheduler and stops the system when there are no active crawlers left
  */
  public async run(): Promise<void> {
    while (true) {
      if (this.exitConditionLogs) this.logExitConditions();

      // Assign crawlers URLs while the end conditions havent been met
      while (!this.checkEndConditions()) {
        if (this.debugLogs) this.logIdleCrawlers();
        await delay(this.config.options.crawlerAssignmentDelay); // TODO: (tidy-up) Remove pause for 1 second

        if (this.crawlerScheduler()) continue; // Skips url if already known
      }

      if (this.activeCrawlers.size === 0) {
        if (this.debugLogs) console.log("🏰 No active crawlers, collapse the dungeon 🏰");
        break; // End the program loop when there are no more workers active
      }

      await Promise.race(this.activeCrawlers);
    }

    // this.urlStore.logStore();

    await writeFile("crawl-log.json", JSON.stringify(this.crawlLog, null, 2), "utf8");
    // console.log(this.urlStore.mergeUrlLists());

    const endTime = performance.now();
    console.log((endTime - this.startTime) / 1000, "seconds");
  }

  /*
    * crawlerScheduler
    Where the magic happens

    Grabs a crawler
    Takes a url from the pool (The pool then removes the url so it cant be given to another crawler)
    Checks to see if the url has been visited (Shouldnt happen) and returns the crawler to the idle pool if so

    Starts the crawler off and moves them to the active crawlers array to keep track of them
    When the crawler is finished, the crawlers page limit it checkd and the crawler retired if the limit has been reached
    Returns the crawler to the idle pool if the limit hasnt been reached
  */
  private readonly crawlerScheduler = () => {
    const crawler = this.idleCrawlers.shift()!; // Take a crawler (First on the list)

    const url = this.urlStore.takeNextUrl(); // Take a URL

    // if (this.debugLogs) console.log(`Selected ${url} from ${this.urlStore.geturlPool()}`);
    if (this.debugLogs) console.log(`Visited URLs: ${this.urlStore.getVisitedUrls().length}`);

    if (this.debugLogs) console.log("➡️  Assigning", url, "to crawler:", `\x1b[36m${crawler.name}\x1b[0m`);

    // Check to see if url is known, if so add crawler back into the pool
    if (this.urlStore.hasVisitedURL(url)) {
      if (this.debugLogs) console.log(`📡 ${url} visited: skipping`);
      this.idleCrawlers.push(crawler);
      return true;
      // continue;
    }

    const task = crawler
      .crawl(url)
      .then(async (succeeded) => {
        if (!succeeded) {
          const attempts = (this.crawlAttempts.get(url) ?? 0) + 1;
          this.crawlAttempts.set(url, attempts);

          // If attempt limit hasnt been reached add the url back into the pool otherwise drop the url
          if (attempts < this.config.options.maxCrawlAttemptsPerUrl) {
            await this.urlStore.addUrls([url]);
            if (this.debugLogs) console.log(`Retrying ${url} (attempt ${attempts + 1}/${this.config.options.maxCrawlAttemptsPerUrl})`);
          } else {
            if (this.debugLogs) console.warn(`Dropping ${url} after ${attempts} failed crawl attempts`);
          }
        } else {
          this.crawlAttempts.delete(url);
        }
      })
      .finally(() => {
        this.activeCrawlers.delete(task);

        // Add back to idle crawlers if the page limit hasnt been reached
        if (!crawler.getPageLimitReached()) {
          this.idleCrawlers.push(crawler);

          return;
        }

        if (this.debugLogs) console.log(`🧔 Crawler ${crawler.name} Pagelimit reached`);
      });

    this.activeCrawlers.add(task);
  };

  /*
    * crawlerFinished (Callback function)
    When the crawler is finished this callback function is called which;
    Increments the pages crawled counter
    Adds the url just crawled to the visited store
    Adds the links found to the URL store
    Adds the content to the content store in the form of a hash

    Also logs, but thats not important
  */
  private readonly crawlerFinished = async (crawlData: CrawlerReport): Promise<void> => {
    this.pagesCrawled++;

    await this.urlStore.addVisitedURL(crawlData.crawledUrl); // Add to visited first to prevent the original URL being added to the pool

    if (this.appLogs) console.log("Crawl Finished", crawlData);
    const linksAdded = await this.urlStore.addUrls(crawlData.urlsFound, false);
    this.crawlLog.push({ ...crawlData, linksAdded });

    this.contentStore.addPageHash({ crawledUrl: crawlData.crawledUrl, hash: crawlData.hash });
  };

  /*
    * checkEndConditions
    This is the function that decides whether to assign a url to a crawler
    If any of these conditions are met then new urls arent assigned
    Active crawlers will not be stopped
  */
  private checkEndConditions = () => {
    const numIdleCrawlers = this.idleCrawlers.length;
    const numUrls = this.urlStore.getUrlPool().length;
    const urlNoAdditionLimit = this.urlStore.noNewAdditionLimitReached();
    const contentNoAdditionLimit = this.contentStore.noNewAdditionLimitReached();
    const pagesCrawledLimit = this.pagesCrawled + this.activeCrawlers.size >= this.config.options.totalMaxPages;

    if (this.debugLogs)
      console.log("🚀 ~ Orchestrator ~ end:", {
        numIdleCrawlers,
        numUrls,
        urlNoAdditionLimit,
        contentNoAdditionLimit,
        pagesCrawledLimit,
      });

    return !(numIdleCrawlers && numUrls && !urlNoAdditionLimit && !contentNoAdditionLimit && !pagesCrawledLimit) as boolean;
  };

  /*
    Log for the exit conditions
  */
  private logExitConditions = () => {
    const numIdleCrawlers = this.idleCrawlers.length;
    const numUrls = this.urlStore.getUrlPool().length;
    const noUrlUpdateLimit = this.urlStore.noNewAdditionLimitReached();
    const noContentUpdateLimit = this.contentStore.noNewAdditionLimitReached();
    const pagesCrawledLimit = this.pagesCrawled >= this.config.options.totalMaxPages;

    if (numIdleCrawlers <= 0) console.log("⚠️  No idle crawlers, wait for one to become available");
    if (numUrls <= 0) console.log("⚠️  No URLs left");
    if (noUrlUpdateLimit) console.log("⚠️  URL store no addition limit reached, not assigning any more crawlers");
    if (noContentUpdateLimit) console.log("⚠️  Content store no addition limit reached");
    if (pagesCrawledLimit) console.log("⚠️  Total page crawled limit reached");
  };

  /*
    Log the idle crawlers
  */
  private logIdleCrawlers = () => {
    console.log("Idle Crawlers");
    this.idleCrawlers.forEach((crawler) => {
      console.log("🛏️ ", crawler.name);
    });
  };
}

// Simple delay used for testing
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
