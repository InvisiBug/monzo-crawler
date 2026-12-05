import type { Config, Scheduler } from "@/types";
/*
    * checkEndConditions
    This is the function that decides whether to assign a url to a crawler
    If any of these conditions are met then new urls arent assigned
    Active crawlers will not be stopped
  */
export const checkEndConditions = (scheduler: Scheduler, config: Config, debugLogs: boolean) => {
  const numActiveCrawlers = scheduler.activeCrawlers.size;
  const numIdleCrawlers = scheduler.idleCrawlers.size;
  const numUrls = scheduler.urlStore.getUrlPool().length;
  const urlNoAdditionLimit = scheduler.urlStore.noNewAdditionLimitReached();
  const contentNoAdditionLimit = scheduler.contentStore.noNewAdditionLimitReached();
  const pagesCrawledLimit = scheduler.pagesCrawled + scheduler.activeCrawlers.size >= config.options.totalMaxPages;

  if (debugLogs)
    console.log("🚀 ~ Orchestrator ~ end:", {
      numActiveCrawlers,
      numIdleCrawlers,
      numUrls,
      urlNoAdditionLimit,
      contentNoAdditionLimit,
      pagesCrawledLimit,
    });

  return !(numIdleCrawlers && numUrls && !urlNoAdditionLimit && !contentNoAdditionLimit && !pagesCrawledLimit) as boolean;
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

  if (numIdleCrawlers <= 0) console.log("⚠️  No idle crawlers, wait for one to become available");
  if (numUrls <= 0) console.log("⚠️  No URLs left");
  if (noUrlUpdateLimit) console.log("⚠️  URL store no addition limit reached, not assigning any more crawlers");
  if (noContentUpdateLimit) console.log("⚠️  Content store no addition limit reached");
  if (pagesCrawledLimit) console.log("⚠️  Total page crawled limit reached");
};
