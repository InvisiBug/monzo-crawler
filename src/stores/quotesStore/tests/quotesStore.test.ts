import { describe, expect, it } from "@jest/globals";
import { config as defaultConfig } from "@/config";
import { QuoteStore } from "../index";

describe("QuoteStore", () => {
  it("starts empty", () => {
    const store = new QuoteStore(defaultConfig);

    expect(store.getEntries()).toEqual([]);
    expect(store.getCount()).toBe(0);
  });

  it("adds quotes and trims surrounding whitespace", () => {
    const store = new QuoteStore(defaultConfig);

    expect(store.addQuotes(["  A quote.  ", "Another quote."])).toBe(2);
    expect(store.getEntries()).toEqual(["A quote.", "Another quote."]);
    expect(store.getCount()).toBe(2);
  });

  it("stores each quote only once, including duplicates in one batch", () => {
    const store = new QuoteStore(defaultConfig);

    expect(store.addQuotes(["A quote.", "A quote.", " A quote. "])).toBe(1);
    expect(store.addQuotes(["A quote."])).toBe(0);
    expect(store.getEntries()).toEqual(["A quote."]);
  });

  it("ignores empty and purely whitespace quotes", () => {
    const store = new QuoteStore(defaultConfig);

    expect(store.addQuotes(["", "   ", "\n\t"])).toBe(0);
    expect(store.getEntries()).toEqual([]);
  });

  it("accepts missing or empty quote lists without storing anything", () => {
    const store = new QuoteStore(defaultConfig);

    expect(store.addQuotes(undefined)).toBe(0);
    expect(store.addQuotes([])).toBe(0);
    expect(store.getEntries()).toEqual([]);
  });

  it("reaches the configured no-new-addition limit after consecutive batches add no quotes", () => {
    const config = {
      ...defaultConfig,
      options: {
        ...defaultConfig.options,
        storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, quotes: 2 },
      },
    };
    const store = new QuoteStore(config);

    expect(store.addQuotes(["A quote."])).toBe(1);
    expect(store.noNewAdditionLimitReached()).toBe(false);

    expect(store.addQuotes(["A quote."])).toBe(0);
    expect(store.noNewAdditionLimitReached()).toBe(false);

    expect(store.addQuotes(undefined)).toBe(0);
    expect(store.noNewAdditionLimitReached()).toBe(true);
  });

  it("resets the no-new-addition counter when a new quote is added", () => {
    const config = {
      ...defaultConfig,
      options: {
        ...defaultConfig.options,
        storeRetryLimits: { ...defaultConfig.options.storeRetryLimits, quotes: 2 },
      },
    };
    const store = new QuoteStore(config);

    store.addQuotes(["A quote."]);
    store.addQuotes(["A quote."]);
    expect(store.noNewAdditionLimitReached()).toBe(false);

    store.addQuotes(["A new quote."]);
    expect(store.noNewAdditionLimitReached()).toBe(false);
    store.addQuotes(["A new quote."]);
    expect(store.noNewAdditionLimitReached()).toBe(false);
  });
});
