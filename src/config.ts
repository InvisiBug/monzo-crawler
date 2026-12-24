export const config = {
  crawlURL: "https://crawlme.monzo.com/index.html",
  // crawlURL: "https://books.toscrape.com/",
  // crawlURL: "https://quotes.toscrape.com/",
  // crawlURL: "https://crawler-test.com/",
  options: {
    totalMaxPages: 300, // How many total pages will the system look at
    maxPagesPerCrawler: 100, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // How long to wait before assigning a page to a crawler 45000
    storeRetryLimits: {
      links: 19,
      content: 19,
      quotes: 19,
    },
    logs: {
      exitCondition: false,
      orchestrator: {
        debug: false, // Log idle crawlers and scheduler status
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
