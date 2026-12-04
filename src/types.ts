import { config } from "@/config";

export type CrawlerReport = CrawlData & {
  crawlerName: string;
};

export type CrawlData = {
  crawledUrl: string;
  urlsFound: string[];
  hash: number;
};

export type CrawlerFinished = (data: CrawlerReport) => void | Promise<void>;
export type Config = typeof config;

export type PageHashEntry = {
  crawledUrl: string;
  hash: number;
};
