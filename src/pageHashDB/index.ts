export class PageHashDB {
  private pageHashes: PageHashEntry[] = [{ page: "https://crawlme.monzo.com/about.html", hash: 1960235259 }];

  public constructor() {}

  public getHashes(): PageHashEntry[] {
    return this.pageHashes;
  }

  //? Checks to see if url is valid and not already added, then adds to the array
  public addPageHash({ page, hash }: PageHashEntry): boolean {
    if (!this.pageHashes.some((entry) => entry.hash === hash)) {
      this.pageHashes.push({ page, hash });
      console.log("Page hash not found: Added");
      return true;
    }
    console.log("Page hash already exists. Skipping:");
    return false;
  }
}

type PageHashEntry = {
  page: string;
  hash: number;
};
