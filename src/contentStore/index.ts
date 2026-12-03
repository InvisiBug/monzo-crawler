export class ContentStore {
  private pageHashes: PageHashEntry[] = [];

  public constructor() {}

  public getHashes(): PageHashEntry[] {
    return this.pageHashes;
  }

  //? Checks to see if url is valid and not already added, then adds to the array
  public addPageHash({ page, hash }: PageHashEntry): boolean {
    try {
      if (typeof page !== "string") {
        throw new TypeError("bad page data: skipping");
      }

      if (typeof hash !== "number" || !Number.isFinite(hash)) {
        throw new TypeError("bad hash data: skipping");
      }

      if (!this.pageHashes.some((entry) => entry.hash === hash)) {
        this.pageHashes.push({ page, hash });
        console.log("Page hash not found: Added");
        return true;
      }
    } catch {
      return false;
    }

    return false;
  }
}

type PageHashEntry = {
  page: string;
  hash: number;
};
