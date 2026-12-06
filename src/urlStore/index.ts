import { urlSeen } from "./functions";
import type { Config, Pool } from "@/types";

export class URLStore {
  private inFlightUrls: Pool = new Set();
  private urlPool: Pool = new Set();
  private retryPool: Pool = new Set();
  private failedUrls: Pool = new Set();
  private visitedUrls: Pool = new Set();

  private hostname: string;
  private noNewAdditionCounter = 0;
  private haltedDueToNoNewAdditions = false;

  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.urlPool.add(crawlURL);
    this.hostname = new URL(crawlURL).hostname;
    this.config = config;
  }

  public getUrlPool(): string[] {
    return [...this.retryPool, ...this.urlPool];
  }

  // public getRetryPool(): string[] {
  //   return [...this.retryPool];
  // }

  public getVisitedUrls(): string[] {
    return [...this.visitedUrls];
  }

  // public hasRetryUrls(): boolean {
  //   return this.retryPool.size > 0;
  // }

  public hasVisitedUrl(url: string): boolean {
    return this.visitedUrls.has(url);
  }

  public mergeUrlLists(): string[] {
    return [...new Set([...this.retryPool, ...this.urlPool, ...this.visitedUrls])];
  }

  public getPendingUrlCount(): number {
    return this.urlPool.size + this.retryPool.size;
  }

  public getRetryUrlCount(): number {
    return this.retryPool.size;
  }

  public getVisitedUrlCount(): number {
    return this.visitedUrls.size;
  }

  public takeNextUrl(): string {
    const queue = this.retryPool.size > 0 ? this.retryPool : this.urlPool;
    const url = queue.values().next().value;

    if (url === undefined) {
      throw new Error("Cannot take a URL from an empty queue");
    }

    queue.delete(url);
    this.inFlightUrls.add(url);
    return url;
  }

  public takeRandomUrl(): string {
    const pool = this.retryPool.size > 0 ? this.retryPool : this.urlPool;
    const urls = [...(this.retryPool.size > 0 ? this.retryPool : this.urlPool)];
    const url = urls[Math.floor(Math.random() * urls.length)];

    if (url !== undefined) {
      pool.delete(url);
      this.inFlightUrls.add(url);
    }

    return url!;
  }

  public noNewAdditionLimitReached(): boolean {
    return this.haltedDueToNoNewAdditions;
  }

  public async addVisitedURL(url: string) {
    this.inFlightUrls.delete(url);

    if (this.visitedUrls.has(url)) return false;

    this.visitedUrls.add(url);
    return true;
  }

  public releaseUrl(url: string): void {
    this.inFlightUrls.delete(url);
  }

  public markUrlFailed(url: string): void {
    this.inFlightUrls.delete(url);
    this.failedUrls.add(url);
  }

  /**  */
  public addRetryUrl(url: string): boolean {
    if (this.visitedUrls.has(url) || this.inFlightUrls.has(url) || this.failedUrls.has(url) || this.urlPool.has(url) || this.retryPool.has(url)) {
      return false;
    }

    return urlSeen(this.retryPool, url, this.hostname);
  }

  /*
    Every time an addURLs is called and URLs haven't been added a counter gets incremented
    If the subsequent operation adds to the URLs then the counter is reset
    Giving the calls between last update to URLs.
    If the database was last updated a greater number of calls compared to the limit then set the stop flag
  */
  public async addUrls(urls: string[], dryRun = false): Promise<boolean> {
    if (dryRun) return false;

    try {
      let linksAddedToPool = false;

      for (const url of urls) {
        if (this.visitedUrls.has(url)) continue; // Known URL so so do nothing with it
        if (this.inFlightUrls.has(url)) continue; // A known url currently being crawled so do nothing with it
        if (this.failedUrls.has(url)) continue; // A known bad url so do nothing with it
        if (this.retryPool.has(url)) continue; // Already queued as a retry

        const urlAdded = urlSeen(this.urlPool, url, this.hostname); // Add the new url (Returns true if added)

        if (urlAdded) {
          linksAddedToPool = true;
        }
      }

      if (linksAddedToPool) {
        this.haltedDueToNoNewAdditions = false;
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
      retryPool: [...this.retryPool],
      urlPool: [...this.urlPool],
      visitedURLs: [...this.visitedUrls],
    });
  };
}
