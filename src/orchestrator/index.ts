import { writeFile } from "node:fs/promises";
import type { Config } from "@/types";
import { Scheduler } from "@/scheduler";
import { canScheduleCrawler, logExitConditions } from "./functions";

export class Orchestrator {
  private name = "Royal Court of Princess Donut";
  private startTime = performance.now();

  private readonly config: Config;
  private scheduler: Scheduler;

  private debugLogs = true;
  private exitConditionLogs = true;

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
      // Runs the scheduler while the end conditions haven't been met
      while (canScheduleCrawler(this.scheduler, this.config, this.debugLogs)) {
        if (this.debugLogs) this.scheduler.logIdleCrawlers();
        await delay(this.config.options.crawlerAssignmentDelay); // TODO: (tidy-up) Remove pause for 1 second

        this.scheduler.crawlerScheduler();
      }

      // Crawl over, no active crawlers left
      if (this.scheduler.activeCrawlers.size === 0) {
        if (this.exitConditionLogs) logExitConditions(this.scheduler, this.config);
        if (this.exitConditionLogs) console.log("🏰 No active crawlers, collapse the dungeon 🏰");
        break;
      }

      await Promise.race(this.scheduler.activeCrawlers);
    }

    await writeFile("crawl-log.json", JSON.stringify(this.scheduler.crawlLog, null, 2), "utf8");
    console.log(this.scheduler.quoteStore.getEntries());

    const endTime = performance.now();
    console.log("Crawl took", (endTime - this.startTime) / 1000, "seconds");
  }
}

// Simple delay used for testing
const delay = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
