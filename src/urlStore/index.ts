import { urlSeen } from "./functions";
import type { Config } from "@/types";

export class URLStore {
  private urlPool: string[] = [];
  private visitedUrls: string[] = ["https://crawler-test.com/mobile/separate_desktop"];
  private hostname: string;
  private noNewAdditionCounter = 0;
  private haltedDueToNoNewAdditions = false;
  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.urlPool.push(crawlURL);
    this.hostname = new URL(crawlURL).hostname;
    this.config = config;
  }

  public getUrlPool(): string[] {
    return this.urlPool;
  }

  public getVisitedUrls(): string[] {
    return this.visitedUrls;
  }

  public hasVisitedURL(url: string): boolean {
    return this.visitedUrls.includes(url);
  }

  public mergeUrlLists(): string[] {
    return [...new Set([...this.urlPool, ...this.visitedUrls])];
  }

  public takeNextUrl(): string {
    const url = this.urlPool.shift();
    if (url === undefined) {
      throw new Error("Cannot take a URL from an empty queue");
    }
    return url;
  }

  public takeRandomUrl(): string {
    const [url] = this.urlPool.splice(Math.floor(Math.random() * this.urlPool.length), 1);
    return url!;
  }

  public noNewAdditionLimitReached(): boolean {
    return this.haltedDueToNoNewAdditions;
  }

  public async addVisitedURL(url: string) {
    if (!this.visitedUrls.includes(url)) {
      this.visitedUrls.push(url);
      return true;
    }

    return false;
  }

  /*
    Every time an addURLs is called and URLs havent been added a counter gets incremented
    If the subsequent operation adds to the URLs then the counter is reset
    Giving the calls between last update to URLs.
    If the database was last updated a greater number of calls compared to the limit then set the stop flag
  */
  public async addUrls(urls: string[], dryRun = false): Promise<boolean> {
    if (dryRun) return false;

    try {
      let linksAddedToPool = false;

      for (const url of urls) {
        // if (this.visitedUrls.includes(url)) continue; // Known URL so "continue"

        const urlAdded = urlSeen(this.urlPool, url, this.hostname); // Add the new url (Returns true if added)

        if (urlAdded) {
          linksAddedToPool = true;
        }
      }

      if (linksAddedToPool) {
        this.noNewAdditionCounter = 0;
      } else {
        this.recordNoAddition();
      }

      return linksAddedToPool;
    } catch {
      this.recordNoAddition();
      return false;
    }
  }

  // If no addition, add to counter
  // If counter is at max, set halted state
  private recordNoAddition(): void {
    this.noNewAdditionCounter++;

    if (this.noNewAdditionCounter >= this.config.options.noNewLinkLimit) {
      this.haltedDueToNoNewAdditions = true;
    }
  }

  public logStore = () => {
    console.log("\n\x1b[35mURL Store:\x1b[0m", {
      urlPool: this.urlPool,
      visitedURLs: this.visitedUrls,
    });
  };
}
