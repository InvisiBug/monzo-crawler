import type { Config } from "@/types";
import { GenericStore } from "@/stores/genericStore";
import { isValidLink } from "@/stores/linkStore/functions";

export class LinkStore extends GenericStore<string, string> {
  private readonly retryPool: GenericStore<string, string>;
  private readonly visitedLinks: GenericStore<string, string>;
  private readonly inFlightLinks: GenericStore<string, string>;
  private readonly failedLinks: GenericStore<string, string>;

  private readonly hostname: string;

  public constructor(crawlURL: string, config: Config) {
    super((link) => link, config.options.storeRetryLimits.links);

    this.hostname = new URL(crawlURL).hostname; // Set the domain hostname, used for boundary checks

    this.retryPool = new GenericStore((link) => link);
    this.visitedLinks = new GenericStore((link) => link);
    this.inFlightLinks = new GenericStore((link) => link);
    this.failedLinks = new GenericStore((link) => link);

    this.addEntry(crawlURL);
  }

  public getLinkPool(): string[] {
    return [...this.retryPool.getEntries(), ...this.getEntries()];
  }

  public getRetryPool(): string[] {
    return this.retryPool.getEntries();
  }

  public getVisitedLinks(): string[] {
    return this.visitedLinks.getEntries();
  }

  public hasVisitedLink(link: string): boolean {
    return this.visitedLinks.hasKey(link);
  }

  public mergeLinkLists(): string[] {
    return [...new Set([...this.retryPool.getEntries(), ...this.getEntries(), ...this.visitedLinks.getEntries()])];
  }

  public getPendingLinkCount(): number {
    return this.getCount() + this.retryPool.getCount();
  }

  public getRetryLinkCount(): number {
    return this.retryPool.getCount();
  }

  public getVisitedLinkCount(): number {
    return this.visitedLinks.getCount();
  }

  // Done
  public takeNextLink(): string {
    const queue = this.retryPool.getCount() > 0 ? this.retryPool : this;
    const link = queue.getEntries()[0];

    if (link === undefined) {
      throw new Error("Cannot take a link from an empty queue");
    }

    queue.removeEntry(link);
    this.inFlightLinks.addEntry(link);
    return link;
  }

  public takeRandomLink(): string {
    const queue = this.retryPool.getCount() > 0 ? this.retryPool : this;
    const links = queue.getEntries();

    if (links.length === 0) {
      throw new Error("Cannot take a link from an empty queue");
    }

    const link = links[Math.floor(Math.random() * links.length)]!;
    queue.removeEntry(link);
    this.inFlightLinks.addEntry(link);
    return link;
  }

  public async addVisitedLink(link: string): Promise<boolean> {
    this.inFlightLinks.removeEntry(link);
    this.retryPool.removeEntry(link);

    if (this.visitedLinks.hasKey(link)) return false;

    this.visitedLinks.addEntry(link);
    return true;
  }

  public releaseLink(link: string): void {
    this.inFlightLinks.removeEntry(link);
  }

  public markLinkFailed(link: string): void {
    this.inFlightLinks.removeEntry(link);
    this.failedLinks.addEntry(link);
  }

  public addRetryLink(link: string): boolean {
    if (
      !isValidLink(link, this.hostname) ||
      this.visitedLinks.hasKey(link) ||
      this.inFlightLinks.hasKey(link) ||
      this.failedLinks.hasKey(link) ||
      this.hasKey(link) ||
      this.retryPool.hasKey(link)
    ) {
      return false;
    }

    return this.retryPool.addEntry(link);
  }

  // Done
  public async addLinks(links: string[], dryRun = false): Promise<boolean> {
    if (dryRun) return false;

    // Link checks, known and is valid
    try {
      const eligibleLinks = links.filter(
        (link) =>
          isValidLink(link, this.hostname) &&
          !this.visitedLinks.hasKey(link) &&
          !this.inFlightLinks.hasKey(link) &&
          !this.failedLinks.hasKey(link) &&
          !this.retryPool.hasKey(link),
      );

      return this.addEntries(eligibleLinks) > 0;
    } catch {
      this.recordNoAddition();
      return false;
    }
  }

  public logStore = (): void => {
    console.log("\n\x1b[35mLink Store:\x1b[0m", {
      retryPool: this.retryPool.getEntries(),
      linkPool: this.getEntries(),
      visitedLinks: this.visitedLinks.getEntries(),
    });
  };
}
