export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://crawlme.monzo.com/index.html",
  // crawlURL: "https://books.toscrape.com/",
  options: {
    totalSystemDepth: 10, // How many total pages will the system look at
    crawlerDepth: 100, // How many pages each crawler will look at before stopping
    crawlerAssignmentDelay: 500, // Ho long to wait before assigning a page to a crawler
    noNewLinkLimit: 150, // How many times will the URL store tolerate no new links before stopping everything
  },
};

export type Config = typeof config;
