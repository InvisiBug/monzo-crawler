import type { Config, Scheduler } from "@/types";
/*
    * canScheduleCrawler
    This is the function that decides whether to assign a url to a crawler
    If any of these conditions are met then new urls aren't assigned
    Active crawlers will not be stopped
  */
export const canScheduleCrawler = (scheduler: Scheduler, config: Config, debugLogs: boolean) => {
  const numActiveCrawlers = scheduler.activeCrawlers.size;
  const numIdleCrawlers = scheduler.idleCrawlers.size;
  const numUrls = scheduler.urlStore.getPendingUrlCount();
  const numRetryURLs = scheduler.urlStore.getRetryUrlCount();
  const urlNoAdditionLimit = scheduler.urlStore.noNewAdditionLimitReached();
  const contentNoAdditionLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const quotesNoAdditionLimit = scheduler.quoteStore.noNewAdditionLimitReached();
  const pagesCrawledLimit = scheduler.pagesCrawled + scheduler.activeCrawlers.size >= config.options.totalMaxPages;

  // Not used to determine exit conditions, here for logging
  const numVisitedUrls = scheduler.urlStore.getVisitedUrlCount();

  const assignNewCrawler =
    numIdleCrawlers > 0 &&
    numUrls > 0 &&
    ((!urlNoAdditionLimit && !contentNoAdditionLimit) || numRetryURLs > 0) && // Allows for scheduling of retry urls if the not addition limit is hit in either the url or content store
    !pagesCrawledLimit;

  if (debugLogs)
    console.log("🚀 ~ Orchestrator ~ end:", {
      numActiveCrawlers,
      numIdleCrawlers,
      numUrls,
      numRetryURLs,
      numVisitedUrls,
      urlNoAdditionLimit,
      contentNoAdditionLimit,
      quotesNoAdditionLimit,
      pagesCrawledLimit,
      continue: assignNewCrawler,
    });

  return assignNewCrawler;
};

/*
    Log for the exit conditions
  */
export const logExitConditions = (scheduler: Scheduler, config: Config) => {
  const numIdleCrawlers = scheduler.idleCrawlers.size;
  const numUrls = scheduler.urlStore.getPendingUrlCount();
  const noUrlUpdateLimit = scheduler.urlStore.noNewAdditionLimitReached();
  const noContentUpdateLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const quotesNoAdditionLimit = scheduler.quoteStore.noNewAdditionLimitReached();

  const pagesCrawledLimit = scheduler.pagesCrawled >= config.options.totalMaxPages;

  if (numIdleCrawlers <= 0) console.log("⚠️  No idle crawlers");
  if (numUrls <= 0) console.log("⚠️  No URLs left");
  if (noUrlUpdateLimit) console.log("⚠️  URL store no addition limit reached");
  if (noContentUpdateLimit) console.log("⚠️  Content store no addition limit reached");
  if (quotesNoAdditionLimit) console.log("⚠️  Quote store no addition limit reached");
  if (pagesCrawledLimit) console.log("⚠️  Total page crawled limit reached");
};
