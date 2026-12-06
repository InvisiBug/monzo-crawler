import type { Config, Scheduler } from "@/types";
/*
    * checkEndConditions
    This is the function that decides whether to assign a url to a crawler
    If any of these conditions are met then new urls aren't assigned
    Active crawlers will not be stopped
  */
export const checkEndConditions = (scheduler: Scheduler, config: Config, debugLogs: boolean) => {
  const numActiveCrawlers = scheduler.activeCrawlers.size;
  const numIdleCrawlers = scheduler.idleCrawlers.size;
  const numUrls = scheduler.urlStore.getUrlPool().length;
  const numRetryURLs = scheduler.urlStore.getRetryPool().length;
  const urlNoAdditionLimit = scheduler.urlStore.noNewAdditionLimitReached();
  const contentNoAdditionLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const pagesCrawledLimit = scheduler.pagesCrawled + scheduler.activeCrawlers.size >= config.options.totalMaxPages;

  const assignNewCrawler = (numIdleCrawlers &&
    numUrls &&
    ((!urlNoAdditionLimit && !contentNoAdditionLimit) || numRetryURLs) && // Allows for scheduling of retry urls if the not addition limit is hit in either the url or content store
    !contentNoAdditionLimit &&
    !pagesCrawledLimit) as boolean;

  if (debugLogs)
    console.log("🚀 ~ Orchestrator ~ end:", {
      numActiveCrawlers,
      numIdleCrawlers,
      numUrls,
      numRetryURLs,
      urlNoAdditionLimit,
      contentNoAdditionLimit,
      pagesCrawledLimit,
      continue: assignNewCrawler,
    });

  return !assignNewCrawler;
};

/*
    Log for the exit conditions
  */
export const logExitConditions = (scheduler: Scheduler, config: Config) => {
  const numIdleCrawlers = scheduler.idleCrawlers.size;
  const numUrls = scheduler.urlStore.getUrlPool().length;
  const noUrlUpdateLimit = scheduler.urlStore.noNewAdditionLimitReached();
  const noContentUpdateLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const pagesCrawledLimit = scheduler.pagesCrawled >= config.options.totalMaxPages;

  if (numIdleCrawlers <= 0) console.log("⚠️  No idle crawlers");
  if (numUrls <= 0) console.log("⚠️  No URLs left");
  if (noUrlUpdateLimit) console.log("⚠️  URL store no addition limit reached");
  if (noContentUpdateLimit) console.log("⚠️  Content store no addition limit reached");
  if (pagesCrawledLimit) console.log("⚠️  Total page crawled limit reached");
};
