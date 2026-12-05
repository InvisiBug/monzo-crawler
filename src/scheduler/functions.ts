import type { CrawlFailure, Config, URLStore, CrawlerReport, ContentStore, Crawler, URLRetries, CrawlLog } from "@/types";
/*
    * fetchFailed
    Adds the bad url and the number of attempts to the urlRetries array
    If the number of retries is below the limit, add the url back to the pool
    otherwise drop the url
  */
export const fetchFailed = async (
  url: string,
  urlStore: URLStore,
  failure: CrawlFailure,
  urlRetries: URLRetries,
  config: Config,
  debugLogs: boolean,
) => {
  const attempts = (urlRetries.get(url) ?? 0) + 1;
  urlRetries.set(url, attempts);

  // If attempt limit hasn't been reached add the url back into the pool otherwise drop the url
  if (attempts < config.options.maxUrlRetries) {
    // await delay(5000); // wait 5 seconds before retrying
    await urlStore.addUrls([url]);

    if (debugLogs) {
      console.log(`Retrying ${url} after ${failure.code} (attempt ${attempts + 1}/${config.options.maxUrlRetries})`);
    }
  } else {
    if (debugLogs) console.warn(`Dropping ${url} after ${attempts} failed crawl attempts (${failure.code})`);
  }

  console.warn(`Server error ${failure.status} received while crawling ${url}`);
};

/*
    * crawlerFinished (Callback function)
    When the crawler is finished this callback function is called which;
    Increments the pages crawled counter
    Adds the url just crawled to the visited store
    Adds the links found to the URL store
    Adds the content to the content store in the form of a hash

    Also logs, but that's not important
  */
export const crawlerFinished = async (
  crawlData: CrawlerReport,
  urlStore: URLStore,
  contentStore: ContentStore,
  urlRetries: URLRetries,
  incrementPagesCrawled: () => void,
  crawlLog: CrawlLog[],
  appLogs: boolean,
): Promise<void> => {
  urlRetries.delete(crawlData.crawledUrl);
  incrementPagesCrawled();

  await urlStore.addVisitedURL(crawlData.crawledUrl); // Add to visited first to prevent the original URL being added to the pool

  if (appLogs) console.log("Crawl Finished", crawlData);
  const linksAdded = await urlStore.addUrls(crawlData.urlsFound, false);
  crawlLog.push({ ...crawlData, linksAdded });

  contentStore.addPageHash({ crawledUrl: crawlData.crawledUrl, hash: crawlData.hash });
};

export const logIdleCrawlers = (idleCrawlers: Set<Crawler>) => {
  console.log("Idle Crawlers");
  idleCrawlers.forEach((crawler) => {
    console.log("🛏️ ", crawler.name);
  });
};
