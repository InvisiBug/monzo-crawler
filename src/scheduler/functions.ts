import type { CrawlFailure, Config, URLStore, CrawlerReport, Crawler, URLRetries, CrawlLog } from "@/types";
import type { ContentStore } from "@/contentStoreV2";
import type { QuoteStore } from "@/quoteStoreV2";
/**
 * * crawlerFinished (Callback function)
 * Handles a successfully completed crawl: clears its retry count, increments
 * the page counter, marks the URL as visited, queues discovered links, records
 * the crawl report, and stores the page hash. Logs the report when enabled.
 */
export const crawlerFinished = async (
  crawlData: CrawlerReport,
  urlStore: URLStore,
  contentStore: ContentStore,
  quoteStore: QuoteStore,
  urlRetries: URLRetries,
  incrementPagesCrawled: () => void,
  crawlLog: CrawlLog[],
  appLogs: boolean,
): Promise<void> => {
  const { crawledUrl, hash, urlsFound, quotes } = crawlData;

  urlRetries.delete(crawledUrl); // Remove this url from the retries list
  incrementPagesCrawled(); // Increment total page counter

  await urlStore.addVisitedURL(crawledUrl); // Add to visited first to prevent the original URL being added to the pool

  if (appLogs) console.log("Crawl Finished", crawlData);

  const linksAdded = await urlStore.addUrls(urlsFound, false); // Add links to the url store
  crawlLog.push({ ...crawlData, linksAdded });

  contentStore.addPageHash({ crawledUrl: crawledUrl, hash: hash }); // Add page to content store
  quoteStore.addQuotes(quotes);
};

/**
 *  * fetchFailed
 *  Adds the bad url and the number of attempts to the urlRetries array
 *  If the number of retries is below the limit, add the url back to the pool
 *  otherwise drop the url
 */
export const fetchFailed = async (
  url: string,
  urlStore: URLStore,
  failure: CrawlFailure,
  urlRetries: URLRetries,
  config: Config,
  debugLogs: boolean,
) => {
  urlStore.releaseUrl(url);

  const attempts = (urlRetries.get(url) ?? 0) + 1;
  urlRetries.set(url, attempts);

  // If attempt limit hasn't been reached add the url back into the pool otherwise drop the url
  if (attempts < config.options.maxUrlRetries) {
    // await delay(5000); // wait 5 seconds before retrying
    urlStore.addRetryUrl(url);

    if (debugLogs) {
      console.log(`Retrying ${url} after ${failure.code} (attempt ${attempts + 1}/${config.options.maxUrlRetries})`);
    }
  } else {
    urlStore.markUrlFailed(url); // Track the bad url
    if (debugLogs) console.warn(`Dropping ${url} after ${attempts} failed crawl attempts (${failure.code})`);
  }

  console.warn(`Server error ${failure.status} received while crawling ${url}`);
};

export const logIdleCrawlers = (idleCrawlers: Set<Crawler>) => {
  console.log("Idle Crawlers");
  idleCrawlers.forEach((crawler) => {
    console.log("🛏️ ", crawler.name);
  });
};
