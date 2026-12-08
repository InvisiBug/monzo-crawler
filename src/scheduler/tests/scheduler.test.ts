import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import type { Crawler } from "@/crawler";
import { Scheduler } from "../index";

const crawlUrl = "https://quotes.example.com/";
const config = { ...defaultConfig, crawlURL: crawlUrl };

describe("Scheduler", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("does nothing when there are no idle crawlers", () => {
    const scheduler = new Scheduler(crawlUrl, config);
    scheduler.idleCrawlers.clear();

    expect(() => scheduler.crawlerScheduler()).not.toThrow();
    expect(scheduler.linkStore.getLinkPool()).toEqual([crawlUrl]);
    expect(scheduler.activeCrawlers.size).toBe(0);
  });

  it("assigns a link to an idle crawler and returns it to idle after completion", async () => {
    const scheduler = new Scheduler(crawlUrl, config);
    const logSpy = jest.spyOn(console, "log").mockImplementation(() => {});

    const crawler = {
      name: "Test crawler",
      crawl: jest.fn<Crawler["crawl"]>().mockResolvedValue(undefined),
      getPageLimitReached: jest.fn<Crawler["getPageLimitReached"]>().mockReturnValue(false),
    } as unknown as Crawler;

    scheduler.idleCrawlers.clear();
    scheduler.idleCrawlers.add(crawler);

    scheduler.crawlerScheduler();
    expect(crawler.crawl).toHaveBeenCalledWith(crawlUrl);
    expect(scheduler.idleCrawlers.has(crawler)).toBe(false);
    expect(scheduler.activeCrawlers.size).toBe(1);

    await Promise.all([...scheduler.activeCrawlers]);

    expect(scheduler.activeCrawlers.size).toBe(0);
    expect(scheduler.idleCrawlers.has(crawler)).toBe(true);
    logSpy.mockRestore();
  });

  it("does not return a crawler to idle after it reaches its page limit", async () => {
    const scheduler = new Scheduler(crawlUrl, config);

    jest.spyOn(console, "log").mockImplementation(() => {});

    const crawler = {
      name: "Finished crawler",
      crawl: jest.fn<Crawler["crawl"]>().mockResolvedValue(undefined),
      getPageLimitReached: jest.fn<Crawler["getPageLimitReached"]>().mockReturnValue(true),
    } as unknown as Crawler;

    scheduler.idleCrawlers.clear();
    scheduler.idleCrawlers.add(crawler);

    scheduler.crawlerScheduler();
    await Promise.all([...scheduler.activeCrawlers]);

    expect(scheduler.activeCrawlers.size).toBe(0);
    expect(scheduler.idleCrawlers.has(crawler)).toBe(false);
  });
});
