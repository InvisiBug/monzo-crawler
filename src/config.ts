export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  // crawlURL: "https://books.toscrape.com/",
  crawlURL: "https://quotes.toscrape.com/",
  // crawlURL: "https://crawler-test.com/",
  options: {
    totalMaxPages: 2000, // How many total pages will the system look at
    maxPagesPerCrawler: 1000, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 0, // Ho long to wait before assigning a page to a crawler
    noNewLinkLimit: 1000, // How many times will the URL store tolerate no new links before stopping everything
    noNewContentLimit: 1000, // How many times will the URL store tolerate no new links before stopping everything
    maxUrlRetries: 3, // Total crawl attempts before a failing URL is removed from the pool permanently
  },
};
