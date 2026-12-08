export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://books.toscrape.com/",
  // crawlURL: "https://quotes.toscrape.com/",
  // crawlURL: "https://crawler-test.com/",
  options: {
    totalMaxPages: 3, // How many total pages will the system look at
    maxPagesPerCrawler: 1000, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // How long to wait before assigning a page to a crawler
    storeRetryLimits: {
      links: 19,
      content: 19,
      quotes: 19,
    },
    logs: {
      exitCondition: true,
      orchestrator: {
        debug: true, // Log idle crawlers and scheduler status
      },
      scheduler: {
        debug: true, // Logs assignments as the happen
      },
      crawler: {
        debug: true, // Logs crawler info (crawl undertaken and page crawled)
        assessment: false,
      },
    },
    maxUrlRetries: 3, // Total crawl attempts before a failing URL is removed from the pool permanently
  },
};
