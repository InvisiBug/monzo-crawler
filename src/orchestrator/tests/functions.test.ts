import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { Scheduler } from "@/scheduler";
import { canScheduleCrawler, logExitConditions } from "../functions";

const crawlUrl = "https://quotes.example.com/";
const makeConfig = (options: Partial<typeof defaultConfig.options> = {}) => ({
  ...defaultConfig,
  crawlURL: crawlUrl,
  options: { ...defaultConfig.options, ...options },
});

describe("canScheduleCrawler", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("allows assignment when an idle crawler and pending link are available", () => {
    const config = makeConfig();
    const scheduler = new Scheduler(crawlUrl, config);

    expect(canScheduleCrawler(scheduler, config, false)).toBe(true);
  });

  it("does not assign when there are no idle crawlers", () => {
    const config = makeConfig();
    const scheduler = new Scheduler(crawlUrl, config);
    scheduler.idleCrawlers.clear();

    expect(canScheduleCrawler(scheduler, config, false)).toBe(false);
  });

  it("does not assign when there are no pending links", () => {
    const config = makeConfig();
    const scheduler = new Scheduler(crawlUrl, config);
    scheduler.linkStore.takeNextLink();

    expect(canScheduleCrawler(scheduler, config, false)).toBe(false);
  });

  it("does not assign after the total page limit is reached, counting active crawlers", () => {
    const config = makeConfig({ totalMaxPages: 2 });
    const scheduler = new Scheduler(crawlUrl, config);
    scheduler.pagesCrawled = 1;
    scheduler.activeCrawlers.add(Promise.resolve());

    expect(canScheduleCrawler(scheduler, config, false)).toBe(false);
  });

  it("does not assign after the link no-addition limit is reached", () => {
    const config = makeConfig({ storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, links: 1 } });
    const scheduler = new Scheduler(crawlUrl, config);
    void scheduler.linkStore.addLinks([crawlUrl]);

    expect(scheduler.linkStore.noNewAdditionLimitReached()).toBe(true);
    expect(canScheduleCrawler(scheduler, config, false)).toBe(false);
  });

  it("does not assign after the quote-store no-addition limit is reached", () => {
    const config = makeConfig({ storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, quotes: 1 } });
    const scheduler = new Scheduler(crawlUrl, config);
    scheduler.quoteStore.addQuotes(["A quote."]);
    scheduler.quoteStore.addQuotes(["A quote."]);

    expect(scheduler.quoteStore.noNewAdditionLimitReached()).toBe(true);
    expect(canScheduleCrawler(scheduler, config, false)).toBe(false);
  });

  it("still schedules a retry when the quote-store no-addition limit is reached", () => {
    const config = makeConfig({ storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, quotes: 1 } });
    const scheduler = new Scheduler(crawlUrl, config);
    scheduler.quoteStore.addQuotes(["A quote."]);
    scheduler.quoteStore.addQuotes(["A quote."]);
    const retryUrl = scheduler.linkStore.takeNextLink();
    scheduler.linkStore.releaseLink(retryUrl);
    expect(scheduler.linkStore.addRetryLink(retryUrl)).toBe(true);

    expect(canScheduleCrawler(scheduler, config, false)).toBe(true);
  });

  it("schedules a pending retry when a no-addition limit has been reached", () => {
    const config = makeConfig({ storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, links: 1 } });
    const scheduler = new Scheduler(crawlUrl, config);
    void scheduler.linkStore.addLinks([crawlUrl]);
    const retryUrl = scheduler.linkStore.takeNextLink();
    scheduler.linkStore.releaseLink(retryUrl);
    expect(scheduler.linkStore.addRetryLink(retryUrl)).toBe(true);

    expect(canScheduleCrawler(scheduler, config, false)).toBe(true);
  });
});
