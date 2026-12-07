import { ContentStore } from "@/stores/contentStore";
import { LinkStore } from "@/stores/linkStore";
import { QuoteStore } from "@/stores/quotesStore";
import { Crawler } from "@/crawler";
import type { Config, CrawlLog, LinkRetries, IdleCrawlers, ActiveCrawlers } from "@/types";
import { fetchFailed, crawlerFinished, logIdleCrawlers } from "./functions";

const crawlerNames = ["Carl", "Donut", "Mordecai", "Mongo", "Katia", "Sir Rendlegore"];
// const crawlerNames = Array.from({ length: 500 }, (_, i) => String(i));

export class Scheduler {
  public readonly linkStore: LinkStore;
  // public readonly contentStore: ContentStore;

  public readonly contentStore: ContentStore;
  public readonly quoteStore: QuoteStore;

  private readonly config: Config;

  public activeCrawlers: ActiveCrawlers = new Set();
  public idleCrawlers: IdleCrawlers = new Set();
  private linkRetries: LinkRetries = new Map();

  private debugLogs = true;
  private appLogs = false;

  public crawlLog: CrawlLog[] = [];
  public pagesCrawled = 0;

  public constructor(crawlURL: string, config: Config) {
    this.linkStore = new LinkStore(crawlURL, config);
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
            this.linkStore,
            this.contentStore,
            this.quoteStore,
            this.linkRetries,
            () => {
              this.pagesCrawled++; // Was passing by value so passing a function to update pagesCrawled instead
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
    Takes a link from the pool (The pool then removes the link so it cant be given to another crawler)
    Checks to see if the link has been visited (Shouldn't happen) and returns the crawler to the idle pool if so

    Starts the crawler off and moves them to the active crawlers array to keep track of them
    When the crawler is finished, the crawlers page limit it checked and the crawler retired if the limit has been reached
    Returns the crawler to the idle pool if the limit hasn't been reached
  */
  public readonly crawlerScheduler = () => {
    const crawler = this.idleCrawlers.values().next().value as Crawler | undefined;
    if (!crawler) return;

    this.idleCrawlers.delete(crawler);

    if (this.debugLogs) console.log("➡️  from", `\x1b[36m${this.linkStore.getLinkPool().length}\x1b[0m links`);
    const link = this.linkStore.takeNextLink(); // Take a Link

    if (this.debugLogs) console.log("➡️  Assigning", link, "to crawler:", `\x1b[36m${crawler.name}\x1b[0m`);

    // Check to see if link is known, if so add crawler back into the pool
    // Not really needed as the store wont save a known link in the pool
    if (this.linkStore.hasVisitedLink(link)) {
      this.linkStore.releaseLink(link); //

      if (this.debugLogs) console.log(`📡 ${link} visited: skipping`);
      this.idleCrawlers.add(crawler);
      return;
    }

    const task = crawler
      .crawl(link)
      .then(async (failure) => {
        if (!failure) return;

        await fetchFailed(link, this.linkStore, failure, this.linkRetries, this.config, this.debugLogs);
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
