import type { Config, PageHashEntry } from "@/types";

export class ContentStore {
  private pageHashes: PageHashEntry[] = [];
  private noNewAdditionCounter = 0;
  private haltedDueToNoNewAdditions = false;
  private log = false;

  public constructor(private readonly config?: Config) {}

  public getHashes(): PageHashEntry[] {
    return this.pageHashes;
  }

  public noNewAdditionLimitReached(): boolean {
    return this.haltedDueToNoNewAdditions;
  }

  //? Checks to see if url is valid and not already added, then adds to the array
  public addPageHash({ crawledUrl, hash }: PageHashEntry): boolean {
    try {
      if (typeof crawledUrl !== "string") {
        throw new TypeError("bad page data: skipping");
      }

      if (typeof hash !== "number" || !Number.isFinite(hash)) {
        throw new TypeError("bad hash data: skipping");
      }

      if (!this.pageHashes.some((entry) => entry.hash === hash)) {
        this.pageHashes.push({ crawledUrl, hash });
        this.noNewAdditionCounter = 0;
        this.haltedDueToNoNewAdditions = false;

        if (this.log) console.log("Page hash not found: Added");
        return true;
      }
    } catch {
      this.recordNoAddition();
      return false;
    }

    this.recordNoAddition();
    return false;
  }

  private recordNoAddition(): void {
    this.noNewAdditionCounter++;

    const limit = this.config?.options.noNewContentLimit;
    if (limit !== undefined && this.noNewAdditionCounter >= limit) {
      this.haltedDueToNoNewAdditions = true;
    }
  }
}
