export const config = {
  crawlURL: "https://crawlme.monzo.com/index.html",
  options: {
    totalMaxPages: 2000, // How many total pages will the system look at
    maxPagesPerCrawler: 200, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // How long to wait before assigning a page to a crawler
    storeRetryLimits: {
      links: 19,
      content: 19,
      quotes: 19,
    },
    logs: {
      exitCondition: true,
      assessment: true,
    },
    maxUrlRetries: 3, // Total crawl attempts before a failing URL is removed from the pool permanently
  },
};
