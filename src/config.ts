export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://crawlme.monzo.com/index.html",
  // crawlURL: "https://books.toscrape.com/",
  options: {
    pageLimit: 10,
    delay: 0,
    noNewLinkLimit: 15,
    noNewLinkStop: false,
  },
};

export type Config = typeof config;
