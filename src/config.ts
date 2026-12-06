export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://books.toscrape.com/",
  // crawlURL: "https://quotes.toscrape.com/",
  // crawlURL: "https://crawler-test.com/",
  options: {
    totalMaxPages: 2000, // How many total pages will the system look at
    maxPagesPerCrawler: 1000, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // Ho long to wait before assigning a page to a crawler
    storeRetryLimits: {
      url: 1000,
      content: 500,
      quotes: 500,
    },
    logs: {
      exitCondition: true,
      orchestrator: {
        debug: true, // Log idle crawlers and scheduler status
      },
      scheduler: {
        debug: false, // Logs assignments as the happen
      },
      crawler: {
        debug: false, // Logs crawler info (crawl undertaken and page crawled)
        assessment: true,
      },
    },
    maxUrlRetries: 3, // Total crawl attempts before a failing URL is removed from the pool permanently
  },
};
