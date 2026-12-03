import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import type { Config } from "../../config.js";
import { Coordinator } from "../index.js";

describe("Coordinator", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("crawls discovered pages up to the configured page limit", async () => {
    const crawlUrl = "https://crawlme.monzo.com/index.html";
    const discoveredUrl = "https://crawlme.monzo.com/about.html";

    const config: Config = {
      crawlURL: crawlUrl,
      options: { pageLimit: 2, delay: 0 },
    };

    const response = {
      data: '<html><a href="/about.html">About</a></html>',
    } as unknown as AxiosResponse<string>;

    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(response);
    jest.spyOn(console, "log").mockImplementation(() => undefined);

    const coordinator = new Coordinator(crawlUrl, config);
    await coordinator.run();

    expect(getSpy.mock.calls.map(([url]) => url)).toEqual([crawlUrl, discoveredUrl]);
  });

  it("skips a URL that is already visited", async () => {
    const visitedUrl = "https://crawlme.monzo.com/products.html";

    const config: Config = {
      crawlURL: visitedUrl,
      options: { pageLimit: 2, delay: 0 },
    };

    const getSpy = jest.spyOn(axios, "get");
    jest.spyOn(console, "log").mockImplementation(() => undefined);

    const coordinator = new Coordinator(visitedUrl, config);
    await coordinator.run();

    expect(getSpy).not.toHaveBeenCalled();
  });
});
