import type { CrawlFailure, Config, LinkStore, CrawlerReport, Crawler, LinkRetries, CrawlLog } from "@/types";
import type { ContentStore } from "@/stores/contentStore";
import type { QuoteStore } from "@/stores/quotesStore";
/**
 * * crawlerFinished (Callback function)
 * Handles a successfully completed crawl: clears its retry count, increments
 * the page counter, marks the URL as visited, queues discovered links, records
 * the crawl report, and stores the page hash. Logs the report when enabled.
 */
export const crawlerFinished = async (
  crawlData: CrawlerReport,
  linkStore: LinkStore,
  contentStore: ContentStore,
  quoteStore: QuoteStore,
  linkRetries: LinkRetries,
  incrementPagesCrawled: () => void,
  crawlLog: CrawlLog[],
  appLogs: boolean,
): Promise<void> => {
  const { crawledUrl, hash, linksFound, quotes } = crawlData;

  linkRetries.delete(crawledUrl); // Remove this link from the retries list
  incrementPagesCrawled(); // Increment total page counter

  await linkStore.addVisitedLink(crawledUrl); // Add to visited first to prevent the original URL being added to the pool

  if (appLogs) console.log("Crawl Finished", crawlData);

  const linksAdded = await linkStore.addLinks(linksFound, false); // Add links to the link store
  crawlLog.push({ ...crawlData, linksAdded });

  contentStore.addPageHash({ crawledUrl, hash }); // Add page to content store
  quoteStore.addQuotes(quotes);
};

/**
 *  * fetchFailed
 *  Adds the bad link and the number of attempts to the linkRetries array
 *  If the number of retries is below the limit, add the link back to the pool
 *  otherwise drop the link
 */
export const fetchFailed = async (
  link: string,
  linkStore: LinkStore,
  failure: CrawlFailure,
  linkRetries: LinkRetries,
  config: Config,
  debugLogs: boolean,
) => {
  linkStore.releaseLink(link);

  const attempts = (linkRetries.get(link) ?? 0) + 1;
  linkRetries.set(link, attempts);

  // If attempt limit hasn't been reached add the link back into the pool otherwise drop the link
  if (attempts < config.options.maxUrlRetries) {
    // await delay(5000); // wait 5 seconds before retrying
    linkStore.addRetryLink(link);

    if (debugLogs) {
      console.log(`Retrying ${link} after ${failure.code} (attempt ${attempts + 1}/${config.options.maxUrlRetries})`);
    }
  } else {
    linkStore.markLinkFailed(link); // Track the bad link
    if (debugLogs) console.warn(`Dropping ${link} after ${attempts} failed crawl attempts (${failure.code})`);
  }

  console.warn(`Server error ${failure.status} received while crawling ${link}`);
};

export const logIdleCrawlers = (idleCrawlers: Set<Crawler>) => {
  console.log("Idle Crawlers");
  idleCrawlers.forEach((crawler) => {
    console.log("🛏️ ", crawler.name);
  });
};
