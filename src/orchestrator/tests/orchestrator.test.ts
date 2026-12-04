import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import { config as defaultConfig } from "@/config";
import { Orchestrator } from "../index";
import type { Config } from "@/types";

describe("Orchestrator", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("distributes crawl tasks across workers up to the global page limit", async () => {
    const crawlUrl = "https://crawlme.monzo.com/index.html";
    const config: Config = {
      ...defaultConfig,
      crawlURL: crawlUrl,
      options: { ...defaultConfig.options, crawlerAssignmentDelay: 0, totalSystemDepth: 3 },
    };

    const response = {
      data: '<html><a href="/about.html">About</a><a href="/products.html">Products</a></html>',
    } as unknown as AxiosResponse<string>;

    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(response);
    jest.spyOn(console, "log").mockImplementation(() => undefined);

    const orchestrator = new Orchestrator(crawlUrl, config);
    await orchestrator.run();

    expect(getSpy).toHaveBeenCalledTimes(3);
    expect(orchestrator.crawlLog).toHaveLength(3);
  });
});
