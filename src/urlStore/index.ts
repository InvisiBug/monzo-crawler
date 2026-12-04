import { urlSeen } from "./functions.js";
import type { Config } from "@/config";

export class URLStore {
  private validUrls: string[] = [];
  private visitedUrls: string[] = [];
  private hostname: string;
  private noNewAdditionCounter = 0;
  private haltedDueToNoNewAdditions = false;
  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.validUrls.push(crawlURL);
    this.hostname = new URL(crawlURL).hostname;
    this.config = config;
  }

  public getValidUrls(): string[] {
    return this.validUrls;
  }

  public getVisitedUrls(): string[] {
    return this.visitedUrls;
  }

  public hasVisitedURL(url: string): boolean {
    return this.visitedUrls.includes(url);
  }

  public takeNextUrl(): string {
    const url = this.validUrls.shift();
    if (url === undefined) {
      throw new Error("Cannot take a URL from an empty queue");
    }
    return url;
  }

  public takeRandomUrl(): string {
    const [url] = this.validUrls.splice(Math.floor(Math.random() * this.validUrls.length), 1);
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
        if (this.visitedUrls.includes(url)) continue; // Known URL so "continue"

        const urlAdded = urlSeen(this.validUrls, url, this.hostname); // Add the new url (Returns true if added)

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
      validURLs: this.validUrls,
      visitedURLs: this.visitedUrls,
    });
  };
}
