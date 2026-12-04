export type CrawlerReport = CrawlData & {
  crawlerName: string;
};

export type CrawlData = {
  crawledUrl: string;
  urlsFound: string[];
  hash: number;
};
