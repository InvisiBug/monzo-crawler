import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { mkdir, writeFile } from "node:fs/promises";
import { config as defaultConfig } from "@/config";
import { Orchestrator } from "../index";

jest.mock("node:fs/promises", () => ({
  mkdir: jest.fn(),
  writeFile: jest.fn(),
}));

describe("Orchestrator", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it("ends when the page limit prevents scheduling and writes the crawl log", async () => {
    const config = {
      ...defaultConfig,
      options: { ...defaultConfig.options, totalMaxPages: 0 },
    };
    const orchestrator = new Orchestrator(config.crawlURL, config);
    jest.spyOn(console, "log").mockImplementation(() => {});

    await expect(orchestrator.run()).resolves.toBeUndefined();

    expect(mkdir).toHaveBeenCalledWith("./logs", { recursive: true });
    expect(writeFile).toHaveBeenNthCalledWith(1, "./logs/crawl-log.json", "[]", "utf8");
    expect(writeFile).toHaveBeenNthCalledWith(2, "./logs/quotes.json", "[]", "utf8");
    expect(writeFile).toHaveBeenNthCalledWith(3, "./logs/links.json", "[]", "utf8");
  });
});
