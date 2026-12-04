import type { Config } from "@/config";
import type { CrawlData } from "@/types";
import { Orchestrator } from "@/orchestrator/index";

export class Coordinator {
  private readonly orchestrator: Orchestrator;

  public constructor(crawlURL: string, config: Config, crawlerCount = 3) {
    this.orchestrator = new Orchestrator(crawlURL, config, crawlerCount);
  }

  public get crawlLog(): CrawlData[] {
    return this.orchestrator.crawlLog;
  }

  public async run(): Promise<void> {
    await this.orchestrator.run();
  }
}
