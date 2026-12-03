import { urlSeen } from "./functions.js";

export class URLQueue {
  private validUrls: Array<string> = [];
  private visitedUrls: Array<string> = ["https://crawlme.monzo.com/products.html"];
  private hostname: string;

  public constructor(crawlURL: string) {
    this.validUrls.push(crawlURL);
    this.hostname = new URL(crawlURL).hostname;
  }

  public getUrls(): string[] {
    return this.validUrls;
  }

  public getVisitedUrls(): string[] {
    return this.visitedUrls;
  }

  public addVisitedURL(url: string): boolean {
    if (!this.visitedUrls.includes(url)) {
      this.visitedUrls.push(url);
      return true;
    }
    return false;
  }

  //? Checks to see if url is valid and not already added, then adds to the urlQueue
  public addUrl(url: string): boolean {
    return urlSeen(url, this.validUrls, this.hostname);
  }
}
