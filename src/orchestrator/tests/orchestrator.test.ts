import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import { config as defaultConfig } from "@/config.js";
import { Orchestrator } from "../index.js";

describe("Orchestrator", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("distributes crawl tasks across workers up to the global page limit", async () => {
    const crawlUrl = "https://crawlme.monzo.com/index.html";
    const config = {
      ...defaultConfig,
      crawlURL: crawlUrl,
      options: { ...defaultConfig.options, pageLimit: 3 },
    };
    const response = {
      data: '<html><a href="/about.html">About</a><a href="/products.html">Products</a></html>',
    } as unknown as AxiosResponse<string>;

    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(response);
    jest.spyOn(console, "log").mockImplementation(() => undefined);

    const orchestrator = new Orchestrator(crawlUrl, config, 2);
    await orchestrator.run();

    expect(getSpy).toHaveBeenCalledTimes(3);
    expect(orchestrator.crawlLog).toHaveLength(3);
  });

  it("requires at least one crawler", () => {
    expect(() => new Orchestrator(defaultConfig.crawlURL, defaultConfig, 0)).toThrow(
      "crawlerCount must be a positive integer",
    );
  });
});
