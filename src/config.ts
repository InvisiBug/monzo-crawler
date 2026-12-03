export const config = {
  crawlURL: "https://crawlme.monzo.com/index.html",
  options: {
    pageLimit: 3,
    delay: 0,
  },
};

export type Config = typeof config;
