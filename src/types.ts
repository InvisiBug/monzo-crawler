import { config } from "@/config";
import { Scheduler as scheduler } from "@/scheduler";
import { Crawler as crawler } from "@/crawler";
import { ContentStore as contentStore } from "@/stores/contentStore";
import { LinkStore as linkStore } from "@/stores/linkStore";
import { QuoteStore as quoteStore } from "@/stores/quotesStore";

export type Scheduler = scheduler;
export type Crawler = crawler;
export type ContentStore = contentStore;
export type LinkStore = linkStore;
export type QuoteStore = quoteStore;

export type CrawlerReport = CrawlData & {
  crawlerName: string;
};

export type Pool = Set<string>;

export type CrawlLog = CrawlerReport & { linksAdded: boolean };

export type LinkRetries = Map<string, number>;
export type IdleCrawlers = Set<Crawler>;
export type ActiveCrawlers = Set<Promise<void>>;

export type CrawlData = {
  crawledUrl: string;
  linksFound: string[];
  hash: number;
  quotes?: string[];
};

export type CrawlerFinished = (data: CrawlerReport) => void | Promise<void>;
export type Config = typeof config;

export type PageHashEntry = {
  crawledUrl: string;
  hash: number;
};

export type CrawlFailure = {
  code: string;
  status?: number;
};
