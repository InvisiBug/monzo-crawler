import { ContentStore } from "@/stores/contentStore";
import { URLStore } from "@/stores/urlStore";
import { QuoteStore } from "@/stores/quotesStore";
import { Crawler } from "@/crawler";
import type { Config, CrawlLog, URLRetries, IdleCrawlers, ActiveCrawlers } from "@/types";
import { fetchFailed, crawlerFinished, logIdleCrawlers } from "./functions";

const crawlerNames = ["Carl", "Donut", "Mordecai", "Mongo", "Katia", "Sir Rendlegore"];
// const crawlerNames = Array.from({ length: 500 }, (_, i) => String(i));

export class Scheduler {
  public readonly urlStore: URLStore;
  // public readonly contentStore: ContentStore;

  public readonly contentStore: ContentStore;
  public readonly quoteStore: QuoteStore;

  private readonly config: Config;

  public activeCrawlers: ActiveCrawlers = new Set();
  public idleCrawlers: IdleCrawlers = new Set();
  private urlRetries: URLRetries = new Map();

  private debugLogs = true;
  private appLogs = false;

  public crawlLog: CrawlLog[] = [];
  public pagesCrawled = 0;

  public constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL, config);
    this.contentStore = new ContentStore(config);
    this.quoteStore = new QuoteStore(config);
    this.config = config;
    this.debugLogs = config.options.logs.scheduler.debug;

    // Instantiate crawlers based on list of names
    for (const name of crawlerNames) {
      this.idleCrawlers.add(
        new Crawler(name, config, (crawlData) =>
          crawlerFinished(
            crawlData,
            this.urlStore,
            this.contentStore,
            this.quoteStore,
            this.urlRetries,
            () => {
              this.pagesCrawled++;
            },
            this.crawlLog,
            this.appLogs,
          ),
        ),
      );
    }
  }

  /*
    * crawlerScheduler
    Where the magic happens

    Grabs a crawler
    Takes a url from the pool (The pool then removes the url so it cant be given to another crawler)
    Checks to see if the url has been visited (Shouldn't happen) and returns the crawler to the idle pool if so

    Starts the crawler off and moves them to the active crawlers array to keep track of them
    When the crawler is finished, the crawlers page limit it checked and the crawler retired if the limit has been reached
    Returns the crawler to the idle pool if the limit hasn't been reached
  */
  public readonly crawlerScheduler = () => {
    const crawler = this.idleCrawlers.values().next().value as Crawler | undefined;
    if (!crawler) return;

    this.idleCrawlers.delete(crawler);

    if (this.debugLogs) console.log("➡️  from", `\x1b[36m${this.urlStore.getUrlPool().length}\x1b[0m urls`);
    const url = this.urlStore.takeNextUrl(); // Take a URL

    if (this.debugLogs) console.log("➡️  Assigning", url, "to crawler:", `\x1b[36m${crawler.name}\x1b[0m`);

    // Check to see if url is known, if so add crawler back into the pool
    // Not really needed as the store wont save a url in the url pool
    if (this.urlStore.hasVisitedUrl(url)) {
      this.urlStore.releaseUrl(url); //

      if (this.debugLogs) console.log(`📡 ${url} visited: skipping`);
      this.idleCrawlers.add(crawler);
      return;
    }

    const task = crawler
      .crawl(url)
      .then(async (failure) => {
        if (!failure) return;

        await fetchFailed(url, this.urlStore, failure, this.urlRetries, this.config, this.debugLogs);
      })
      .finally(() => {
        // Cleanup of the crawlers when finished, different to "crawlerFinished()" as no data is passed through
        this.activeCrawlers.delete(task);

        // Add back to idle crawlers if the page limit hasn't been reached
        if (!crawler.getPageLimitReached()) {
          this.idleCrawlers.add(crawler);
          return;
        }

        if (this.debugLogs) console.log(`🧔 Crawler ${crawler.name} Pagelimit reached`);
        return;
      });

    this.activeCrawlers.add(task);
  };

  public logIdleCrawlers = () => {
    logIdleCrawlers(this.idleCrawlers);
  };
}
