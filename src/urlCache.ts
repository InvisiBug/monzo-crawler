export class URLCache {
  private validUrls: Array<string> = [];
  private visitedUrls: Array<string> = [];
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

  public addVisitedURL(url: string): void {
    this.visitedUrls.push(url);
  }

  //? Checks to see if url is valid and not already added, then adds to the array
  public addUrl(url: string): boolean {
    try {
      if (this.isValidUrl(url) && !this.validUrls.includes(url)) {
        this.validUrls.push(url);
        return true;
      }
    } catch {
      console.error("Invalid URL, does not belong to the allowed domain:", url);
    }
    return false;
  }

  private isValidUrl(url: string): boolean {
    try {
      const parsedUrl = new URL(url);
      return parsedUrl.hostname === this.hostname;
    } catch {
      return false;
    }
  }

  public normalizeUrl(rawUrl: string, pageUrl: string): string | null {
    try {
      const url = new URL(rawUrl, pageUrl);
      if (url.protocol !== "http:" && url.protocol !== "https:") {
        return null;
      }

      url.hash = "";
      return url.href;
    } catch {
      return null;
    }
  }
}
