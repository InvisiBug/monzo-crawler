export const config = {
  // crawlURL: "https://crawlme.monzo.com/index.html",
  crawlURL: "https://crawlme.monzo.com/index.html",
  options: {
    pageLimit: 1,
    delay: 0,
  },
};

export type Config = typeof config;
