import { mkdir, writeFile } from "node:fs/promises";
import type { Config } from "@/types";
import { Scheduler } from "@/scheduler";
import { canScheduleCrawler, logExitConditions } from "./functions";

export class Orchestrator {
  private name = "Royal Court of Princess Donut";
  private startTime = performance.now();

  private readonly config: Config;
  private scheduler: Scheduler;

  public constructor(crawlURL: string, config: Config) {
    this.config = config;
    this.scheduler = new Scheduler(crawlURL, config);
    config.options.logs.exitCondition;
  }

  /*
    * run
    The heart of the system
    This is what runs the crawlerScheduler and stops the system when there are no active crawlers left
  */
  public async run(): Promise<void> {
    while (true) {
      // Runs the scheduler while the end conditions haven't been met
      while (canScheduleCrawler(this.scheduler, this.config)) {
        this.scheduler.crawlerScheduler();
      }

      // Crawl over, no active crawlers left
      if (this.scheduler.activeCrawlers.size === 0) {
        if (this.config.options.logs.exitCondition) logExitConditions(this.scheduler, this.config);
        break;
      }

      await Promise.race(this.scheduler.activeCrawlers);
    }

    await mkdir("./logs", { recursive: true });
    await writeFile("./logs/crawl-log.json", JSON.stringify(this.scheduler.crawlLog, null, 2), "utf8");
    await writeFile("./logs/quotes.json", JSON.stringify(this.scheduler.quoteStore.getEntries(), null, 2), "utf8");
    await writeFile("./logs/links.json", JSON.stringify(this.scheduler.linkStore.getVisitedLinks(), null, 2), "utf8");
    // console.log(this.scheduler.quoteStore.getEntries());

    const endTime = performance.now();
    console.log(
      "Crawl took",
      ((endTime - this.startTime) / 1000).toFixed(2),
      "seconds, Pages crawled:",
      this.scheduler.linkStore.getVisitedLinkCount(),
    );
  }
}
