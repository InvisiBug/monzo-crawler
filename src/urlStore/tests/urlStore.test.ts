import { describe, expect, it } from "@jest/globals";
import { URLStore } from "../index";
import type { Config } from "@/config.js";

describe("URLStore", () => {
  const startingUrl = "https://crawlme.monzo.com/index.html";

  const config: Config = {
    crawlURL: startingUrl,
    options: {
      pageLimit: 10,
      delay: 0,
      noNewLinkLimit: 2,
      noNewLinkStop: false,
    },
  };

  it("loads the starting URL", () => {
    const queue = new URLStore(startingUrl, config);

    expect(queue.getUrls()).toEqual([startingUrl]);
  });

  it("adds a same-host URL only once", async () => {
    const queue = new URLStore(startingUrl, config);
    const discoveredUrl = "https://crawlme.monzo.com/about.html";

    queue.addUrls([discoveredUrl]);
    queue.addUrls([discoveredUrl]);

    expect(queue.getUrls()).toStrictEqual([startingUrl, discoveredUrl]);
  });

  it("rejects URLs from another host", () => {
    const queue = new URLStore(startingUrl, config);

    queue.addUrls(["https://example.com/page.html"]);
    queue.addUrls(["https://facebook.com"]);
    queue.addUrls(["https://instagram.com"]);

    expect(queue.getUrls()).toStrictEqual([startingUrl]);
  });

  it("sets the halted state when enough known urls are added", () => {
    const queue = new URLStore(startingUrl, config);

    expect(queue.noNewAdditionLimitReached()).toBeFalsy();

    queue.addUrls([startingUrl]);
    queue.addUrls([startingUrl]);
    queue.addUrls([startingUrl]);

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
    expect(queue.getUrls()).toStrictEqual([firstDiscoveredUrl, secondDiscoveredUrl]);

    expect(queue.takeNextUrl()).toBe(firstDiscoveredUrl);
    expect(queue.getUrls()).toStrictEqual([secondDiscoveredUrl]);
  });
});
