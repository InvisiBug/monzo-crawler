import type { Config, PageHashEntry } from "@/types";
import { GenericStore } from "@/stores/genericStore";

export class ContentStore extends GenericStore<PageHashEntry, number> {
  private log = false;

  public constructor(config: Config) {
    super((entry) => entry.hash, config.options.storeRetryLimits.content);
  }

  public getHashes(): PageHashEntry[] {
    return this.getEntries();
  }

  // Validates and stores a page hash, keyed by the hash value.
  public addPageHash({ crawledUrl, hash }: PageHashEntry): boolean {
    if (typeof crawledUrl !== "string" || typeof hash !== "number" || !Number.isFinite(hash)) {
      this.recordNoAddition();
      return false;
    }

    const added = this.addEntry({ crawledUrl, hash });
    if (added && this.log) console.log("Page hash not found: Added");

    return added;
  }
}
