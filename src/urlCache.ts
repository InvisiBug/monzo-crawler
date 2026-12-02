export class URLCache {
  private validUrls: string[];

  public constructor(crawlURL: string) {
    this.validUrls = [crawlURL];
    console.log("Hello from URLCache");
  }
}
