export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://crawlme.monzo.com/index.html",
  options: {
    pageLimit: 100,
    delay: 0,
    noNewLinkLimit: 50,
    noNewLinkStop: false,
  },
};

export type Config = typeof config;
