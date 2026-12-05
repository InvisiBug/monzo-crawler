import { writeFile } from "node:fs/promises";
import type { CrawlerReport, Config } from "@/types";
import { Scheduler } from "@/scheduler";
import { checkEndConditions, logExitConditions } from "./functions";

export class Orchestrator {
  private name = "Royal Court of Princess Donut";
  private startTime = performance.now();

  private readonly config: Config;
  private scheduler: Scheduler;

  private debugLogs = true;
  private exitConditionLogs = false;

  public crawlLog: (CrawlerReport & { linksAdded: boolean })[] = [];

  public constructor(crawlURL: string, config: Config) {
    this.config = config;
    this.scheduler = new Scheduler(crawlURL, config);
  }

  /*
    * run
    The heart of the system
    This is what runs the crawlerScheduler and stops the system when there are no active crawlers left
  */
  public async run(): Promise<void> {
    while (true) {
      if (this.exitConditionLogs) logExitConditions(this.scheduler, this.config);

      // Assign crawlers URLs while the end conditions havent been met
      while (!checkEndConditions(this.scheduler, this.config, this.debugLogs)) {
        if (this.debugLogs) this.scheduler.logIdleCrawlers();
        await delay(this.config.options.crawlerAssignmentDelay); // TODO: (tidy-up) Remove pause for 1 second

        this.scheduler.crawlerScheduler();
      }

      if (this.scheduler.activeCrawlers.size === 0) {
        if (this.debugLogs) console.log("🏰 No active crawlers, collapse the dungeon 🏰");
        break; // End the program loop when there are no more workers active
      }

      await Promise.race(this.scheduler.activeCrawlers);
    }

    await writeFile("crawl-log.json", JSON.stringify(this.crawlLog, null, 2), "utf8");
    // console.log(this.urlStore.mergeUrlLists());

    const endTime = performance.now();
    console.log("Crawl took", (endTime - this.startTime) / 1000, "seconds");
  }
}

// Simple delay used for testing
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
