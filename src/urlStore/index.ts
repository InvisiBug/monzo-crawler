import { urlSeen } from "./functions.js";
import type { Config } from "@/config";

export class URLStore {
  private validUrls: Array<string> = [];
  private visitedUrls: Array<string> = [];
  private hostname: string;
  private noNewLinksCounter: number = 0;
  private haltedDueToNoNewLinks = false;
  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.validUrls.push(crawlURL);
    this.hostname = new URL(crawlURL).hostname;
    this.config = config;
  }

  public getUrls(): string[] {
    return this.validUrls;
  }

  public takeRandomUrl(): string {
    const [url] = this.validUrls.splice(Math.floor(Math.random() * this.validUrls.length), 1);
    return url!;
  }

  public getVisitedUrls(): string[] {
    return this.visitedUrls;
  }

  public getHaltedDueToNoNewLinks(): boolean {
    return this.haltedDueToNoNewLinks;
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
  public async addUrls(urls: string[]) {
    let linksAddedToPool = false;

    for (const url of urls) {
      const urlAdded = urlSeen(this.validUrls, url, this.hostname); // adds to the valid url list

      if (!linksAddedToPool && urlAdded) linksAddedToPool = true;
    }

    if (!linksAddedToPool) this.noNewLinksCounter++;
    else {
      this.noNewLinksCounter = 0;
    }

    if (this.noNewLinksCounter >= this.config.options.noNewLinkLimit) {
      this.haltedDueToNoNewLinks = true;
    }
  }

  public logStore = () => {
    console.log("\n\x1b[35mURL Store:\x1b[0m", {
      validURLs: this.validUrls,
      visitedURLs: this.visitedUrls,
    });
  };
}
