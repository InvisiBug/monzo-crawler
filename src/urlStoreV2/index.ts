import type { Config } from "@/types";
import { GenericStore } from "@/genericStore";
import { isValidUrl } from "@/urlStore/functions";
import type { Pool } from "@/types";

export class URLStore extends GenericStore<string, string> {
  private readonly retryPool: GenericStore<string, string>;
  private readonly visitedUrls: GenericStore<string, string>;
  private readonly inFlightUrls: GenericStore<string, string>;
  private readonly failedUrls: GenericStore<string, string>;
  private readonly hostname: string;

  public constructor(crawlURL: string, config: Config) {
    super((url) => url, config.options.storeRetryLimits.url);

    this.hostname = new URL(crawlURL).hostname;
    this.retryPool = new GenericStore((url) => url);
    this.visitedUrls = new GenericStore((url) => url);
    this.inFlightUrls = new GenericStore((url) => url);
    this.failedUrls = new GenericStore((url) => url);

    this.addEntry(crawlURL);
  }

  public getUrlPool(): string[] {
    return [...this.retryPool.getEntries(), ...this.getEntries()];
  }

  public getRetryPool(): string[] {
    return this.retryPool.getEntries();
  }

  public getVisitedUrls(): string[] {
    return this.visitedUrls.getEntries();
  }

  public hasVisitedUrl(url: string): boolean {
    return this.visitedUrls.hasKey(url);
  }

  public mergeUrlLists(): string[] {
    return [...new Set([...this.retryPool.getEntries(), ...this.getEntries(), ...this.visitedUrls.getEntries()])];
  }

  public getPendingUrlCount(): number {
    return this.getCount() + this.retryPool.getCount();
  }

  public getRetryUrlCount(): number {
    return this.retryPool.getCount();
  }

  public getVisitedUrlCount(): number {
    return this.visitedUrls.getCount();
  }

  public takeNextUrl(): string {
    const queue = this.retryPool.getCount() > 0 ? this.retryPool : this;
    const url = queue.getEntries()[0];

    if (url === undefined) {
      throw new Error("Cannot take a URL from an empty queue");
    }

    queue.removeEntry(url);
    this.inFlightUrls.addEntry(url);
    return url;
  }

  public takeRandomUrl(): string {
    const queue = this.retryPool.getCount() > 0 ? this.retryPool : this;
    const urls = queue.getEntries();

    if (urls.length === 0) {
      throw new Error("Cannot take a URL from an empty queue");
    }

    const url = urls[Math.floor(Math.random() * urls.length)]!;
    queue.removeEntry(url);
    this.inFlightUrls.addEntry(url);
    return url;
  }

  public async addVisitedURL(url: string): Promise<boolean> {
    this.inFlightUrls.removeEntry(url);

    if (this.visitedUrls.hasKey(url)) return false;

    this.visitedUrls.addEntry(url);
    return true;
  }

  public releaseUrl(url: string): void {
    this.inFlightUrls.removeEntry(url);
  }

  public markUrlFailed(url: string): void {
    this.inFlightUrls.removeEntry(url);
    this.failedUrls.addEntry(url);
  }

  public addRetryUrl(url: string): boolean {
    if (
      !isValidUrl(url, this.hostname) ||
      this.visitedUrls.hasKey(url) ||
      this.inFlightUrls.hasKey(url) ||
      this.failedUrls.hasKey(url) ||
      this.hasKey(url) ||
      this.retryPool.hasKey(url)
    ) {
      return false;
    }

    return this.retryPool.addEntry(url);
  }

  public async addUrls(urls: string[], dryRun = false): Promise<boolean> {
    if (dryRun) return false;

    // URL checks, known and is valid
    try {
      const eligibleUrls = urls.filter(
        (url) =>
          isValidUrl(url, this.hostname) &&
          !this.visitedUrls.hasKey(url) &&
          !this.inFlightUrls.hasKey(url) &&
          !this.failedUrls.hasKey(url) &&
          !this.retryPool.hasKey(url),
      );

      return this.addEntries(eligibleUrls) > 0;
    } catch {
      this.recordNoAddition();
      return false;
    }
  }

  public logStore = (): void => {
    console.log("\n\x1b[35mURL Store:\x1b[0m", {
      retryPool: this.retryPool.getEntries(),
      urlPool: this.getEntries(),
      visitedURLs: this.visitedUrls.getEntries(),
    });
  };
}
