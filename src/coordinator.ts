import { URLCache } from "./urlCache";
export class Coordinator {
  private urlCache: URLCache;

  public constructor(crawlURL: string) {
    console.log("Hello from coordinator");
    this.urlCache = new URLCache(crawlURL);
  }
}
