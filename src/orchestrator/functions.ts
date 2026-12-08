import type { Config, Scheduler } from "@/types";
/*
    * canScheduleCrawler
    This is the function that decides whether to assign a link to a crawler
    If any of these conditions are met then new links aren't assigned
    Active crawlers will not be stopped
  */
export const canScheduleCrawler = (scheduler: Scheduler, config: Config, debugLogs: boolean) => {
  const numActiveCrawlers = scheduler.activeCrawlers.size;
  const numIdleCrawlers = scheduler.idleCrawlers.size;
  const numLinks = scheduler.linkStore.getPendingLinkCount();
  const numRetryURLs = scheduler.linkStore.getRetryLinkCount();
  const linksNoAdditionLimit = scheduler.linkStore.noNewAdditionLimitReached();
  const contentNoAdditionLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const quotesNoAdditionLimit = scheduler.quoteStore.noNewAdditionLimitReached();
  const pagesCrawledLimit = scheduler.pagesCrawled + scheduler.activeCrawlers.size >= config.options.totalMaxPages;

  // Not used to determine exit conditions, here for logging
  const numVisitedLinks = scheduler.linkStore.getVisitedLinkCount();

  const assignNewCrawler =
    numIdleCrawlers > 0 &&
    numLinks > 0 &&
    ((!linksNoAdditionLimit && !contentNoAdditionLimit && !quotesNoAdditionLimit) || numRetryURLs > 0) && // Allow retries after any store's no-addition limit is hit.
    !pagesCrawledLimit;

  if (debugLogs)
    console.log("🚀 ~ Orchestrator ~ end:", {
      numActiveCrawlers,
      numIdleCrawlers,
      numLinks,
      numRetryURLs,
      numVisitedLinks,
      linksNoAdditionLimit,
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
  const numLinks = scheduler.linkStore.getPendingLinkCount();
  const noLinkUpdateLimit = scheduler.linkStore.noNewAdditionLimitReached();
  const noContentUpdateLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const quotesNoAdditionLimit = scheduler.quoteStore.noNewAdditionLimitReached();

  const pagesCrawledLimit = scheduler.pagesCrawled >= config.options.totalMaxPages;

  if (numIdleCrawlers <= 0) console.log("⚠️  No idle crawlers");
  if (numLinks <= 0) console.log("⚠️  No links left");
  if (noLinkUpdateLimit) console.log("⚠️  Links store no addition limit reached");
  if (noContentUpdateLimit) console.log("⚠️  Content store no addition limit reached");
  if (quotesNoAdditionLimit) console.log("⚠️  Quote store no addition limit reached");
  if (pagesCrawledLimit) console.log("⚠️  Total page crawled limit reached");
};
