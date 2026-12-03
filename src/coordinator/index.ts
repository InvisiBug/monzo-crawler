import { URLStore } from "@/urlStore/index";
import { ContentStore } from "@/contentStore/index";
import { Crawler } from "@/crawler/index";
import type { Config } from "@/config";

export class Coordinator {
  private urlStore: URLStore;
  private contentStore: ContentStore;
  private crawler: Crawler;
  private config: Config;

  private debugLogs = true;

  private noNewLinksLimit;
  private haltedDueToNoNewLinks = false;
  private noNewLinksCounter = 0;

  public constructor(crawlURL: string, config: Config) {
    this.urlStore = new URLStore(crawlURL, config);
    this.crawler = new Crawler(config);
    this.contentStore = new ContentStore();
    this.config = config;
    this.noNewLinksLimit = config.options.noNewLinkLimit;
  }

  public async run() {
    for (const url of this.urlStore.getUrls()) {
      console.log("\n\nChecking URL:", url);

      if (!this.crawler.getCrawlsAvailable()) {
        if (this.debugLogs) console.debug("Page limit reached. Stopping further crawls.");
        // console.log("🚀 ~ Coordinator ~ run ~ this.urlStore.getUrls():", this.urlStore.getUrls());
        break;
      }

      if (this.urlStore.getVisitedUrls().includes(url)) {
        if (this.debugLogs) console.debug("URL already visited. Skipping:", url);
        continue;
      }

      if (this.urlStore.getHaltedDueToNoNewLinks()) {
        if (this.debugLogs) console.debug("No new links added in a while so stop");
        break;
      }

      //* Prioritiser

      console.log("URL not visited. Crawling:");
      const { crawledUrl, urlsFound, hash } = await this.crawler.crawl(url);

      // console.log("🚀 ~ Coordinator ~ run ~ hash:", crawledUrl, hash);

      this.urlStore.addVisitedURL(crawledUrl);

      this.contentStore.addPageHash({ crawledUrl, hash });

      // for (const url of urlsFound) {
      //   this.urlStore.addUrl(url);
      // }

      const newLinksAdded = await this.urlStore.addUrls(urlsFound);

      if (!newLinksAdded) {
        console.log("no new links added this time");
        this.noNewLinksCounter++;
      }

      if (this.noNewLinksCounter >= this.noNewLinksLimit) {
        this.haltedDueToNoNewLinks = true;
      }

      if (this.haltedDueToNoNewLinks) {
        return;
      }

      console.log({
        pageURL: url,
        linksFound: urlsFound,
      });
    }

    // console.log(this.pageHashDB.getHashes());

    console.log("Crawlable URLs discovered:", this.urlStore.getUrls());
  }
}
