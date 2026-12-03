export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://crawlme.monzo.com/index.html",
  options: {
    pageLimit: 100,
    delay: 0,
  },
};

export type Config = typeof config;
