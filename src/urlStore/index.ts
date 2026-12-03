import { urlSeen } from "./functions.js";
import type { Config } from "@/config";

export class URLStore {
  private validUrls: Array<string> = [];
  private visitedUrls: Array<string> = [];
  private hostname: string;
  private noNewLinksCounter: number = 0;
  private noNewLinksLimit;
  private haltedDueToNoNewLinks = false;
  private config: Config;

  public constructor(crawlURL: string, config: Config) {
    this.validUrls.push(crawlURL);
    this.hostname = new URL(crawlURL).hostname;
    this.noNewLinksLimit = config.options.noNewLinkLimit;
    this.config = config;
  }

  public getUrls(): string[] {
    return this.validUrls;
  }

  public getVisitedUrls(): string[] {
    return this.visitedUrls;
  }

  public getHaltedDueToNoNewLinks(): boolean {
    return this.haltedDueToNoNewLinks;
  }

  public addVisitedURL(url: string): boolean {
    if (!this.visitedUrls.includes(url)) {
      this.visitedUrls.push(url);
      return true;
    }
    return false;
  }

  //? Checks to see if url is valid and not already added, then adds to the urlQueue
  // public addUrl(url: string): boolean {
  //   return urlSeen(url, this.validUrls, this.hostname);
  // }

  public addUrl(url: string): boolean {
    const urlAdded = urlSeen(url, this.validUrls, this.hostname);

    if (!urlAdded) {
      console.log("No new links");
      this.noNewLinksCounter++;
    }

    if (this.noNewLinksCounter >= this.noNewLinksLimit) {
      this.haltedDueToNoNewLinks = true;
    }

    return urlAdded;
  }

  // TODO: This halting is in the wrong place it currently halts based on number of links, i want it to halt based on pages visited with no new links
  public async addUrls(urls: string[]) {
    this.noNewLinksCounter = 0;
    let linksAddedToPool = false;

    for (const url of urls) {
      const urlAdded = urlSeen(url, this.validUrls, this.hostname);

      if (!urlAdded) {
        // console.log("No new links");
        this.noNewLinksCounter++;
      } else {
        linksAddedToPool = true;
        // console.log("Adding link");
      }

      if (this.config.options.noNewLinkStop && this.noNewLinksCounter >= this.noNewLinksLimit) {
        this.haltedDueToNoNewLinks = true;
      }
    }
    return linksAddedToPool;
  }
}
