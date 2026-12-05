import { describe, expect, it } from "@jest/globals";
import { URLStore } from "../index";
import type { Config } from "@/types";

describe("URLStore", () => {
  const startingUrl = "https://crawlme.monzo.com/index.html";
  const discoveredUrl = "https://crawlme.monzo.com/about.html";

  const config: Config = {
    crawlURL: startingUrl,
    options: {
      totalMaxPages: 10,
      maxPagesPerCrawler: 100,
      crawlerAssignmentDelay: 500,
      noNewLinkLimit: 150,
      maxCrawlAttemptsPerUrl: 3,
    },
  };

  it("loads the starting URL", () => {
    const queue = new URLStore(startingUrl, config);

    expect(queue.getUrlPool()).toEqual([startingUrl]);
  });

  it("adds adds a new url", async () => {
    const queue = new URLStore(startingUrl, config);

    queue.addUrls([discoveredUrl]);

    expect(queue.getUrlPool()).toStrictEqual([startingUrl, discoveredUrl]);
  });

  it("adds a new url only once", async () => {
    const queue = new URLStore(startingUrl, config);

    queue.addUrls([discoveredUrl, discoveredUrl]);

    expect(queue.getUrlPool()).toStrictEqual([startingUrl, discoveredUrl]);
  });

  it("rejects URLs from another host", () => {
    const queue = new URLStore(startingUrl, config);

    queue.addUrls(["https://example.com/page.html", "https://facebook.com", "https://instagram.com"]);

    expect(queue.getUrlPool()).toStrictEqual([startingUrl]);
  });

  it("rejects URLs from another host but allows a url from the correct host through", () => {
    const queue = new URLStore(startingUrl, config);

    queue.addUrls(["https://example.com/page.html", "https://facebook.com", "https://instagram.com", discoveredUrl]);

    expect(queue.getUrlPool()).toStrictEqual([startingUrl, discoveredUrl]);
  });

  it("sets the halted state after enough `add` calls add no new URLs", async () => {
    const testConfig: Config = {
      ...config,
      options: { ...config.options, noNewLinkLimit: 2 },
    };

    const queue = new URLStore(startingUrl, testConfig);

    expect(queue.noNewAdditionLimitReached()).toBeFalsy();

    await queue.addUrls([startingUrl]);
    expect(queue.noNewAdditionLimitReached()).toBeFalsy();

    await queue.addUrls([startingUrl]);

    expect(queue.noNewAdditionLimitReached()).toBeTruthy();
  });

  it("adds an unknown visited url", () => {
    const queue = new URLStore(startingUrl, config);

    queue.addVisitedURL("https://crawlme.monzo.com/help.html");

    expect(queue.getVisitedUrls()).toStrictEqual(["https://crawlme.monzo.com/help.html"]);
  });

  it("doesnt add a known visited URL", () => {
    const queue = new URLStore(startingUrl, config);

    queue.addVisitedURL("https://crawlme.monzo.com/help.html");
    queue.addVisitedURL("https://crawlme.monzo.com/help.html");

    expect(queue.getVisitedUrls()).toStrictEqual(["https://crawlme.monzo.com/help.html"]);
  });

  it("returns and removes the next URL from the list", () => {
    const queue = new URLStore(startingUrl, config);

    const firstDiscoveredUrl = "https://crawlme.monzo.com/1.html";
    const secondDiscoveredUrl = "https://crawlme.monzo.com/2.html";

    queue.addUrls([firstDiscoveredUrl, secondDiscoveredUrl]);

    expect(queue.takeNextUrl()).toBe(startingUrl);
    expect(queue.getUrlPool()).toStrictEqual([firstDiscoveredUrl, secondDiscoveredUrl]);

    expect(queue.takeNextUrl()).toBe(firstDiscoveredUrl);
    expect(queue.getUrlPool()).toStrictEqual([secondDiscoveredUrl]);
  });
});
