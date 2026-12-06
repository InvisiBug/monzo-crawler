import { describe, expect, it } from "@jest/globals";
import { GenericStore } from "../index";

type RecordEntry = { id: string; value: number };

describe("GenericStore", () => {
  it("starts empty and reports missing keys", () => {
    const store = new GenericStore<RecordEntry, string>((entry) => entry.id);

    expect(store.getEntries()).toEqual([]);
    expect(store.getCount()).toBe(0);
    expect(store.hasKey("missing")).toBe(false);
    expect(store.getEntry("missing")).toBeUndefined();
    expect(store.noNewAdditionLimitReached()).toBe(false);
  });

  it("adds and retrieves entries by their derived key", () => {
    const store = new GenericStore<RecordEntry, string>((entry) => entry.id);
    const entry = { id: "first", value: 10 };

    expect(store.addEntry(entry)).toBe(true);
    expect(store.getEntry("first")).toEqual(entry);
    expect(store.hasKey("first")).toBe(true);
    expect(store.getEntries()).toEqual([entry]);
    expect(store.getCount()).toBe(1);
  });

  it("does not replace an existing entry with the same key", () => {
    const store = new GenericStore<RecordEntry, string>((entry) => entry.id);
    const original = { id: "same", value: 1 };
    const duplicate = { id: "same", value: 2 };

    expect(store.addEntry(original)).toBe(true);
    expect(store.addEntry(duplicate)).toBe(false);
    expect(store.getEntry("same")).toEqual(original);
    expect(store.getCount()).toBe(1);
  });

  it("adds multiple entries and skips duplicate keys within a batch", () => {
    const store = new GenericStore<RecordEntry, string>((entry) => entry.id);

    const entriesToAdd = [
      { id: "first", value: 1 },
      { id: "first", value: 2 },
      { id: "second", value: 3 },
    ];

    const resultingEntries = [
      { id: "first", value: 1 },
      { id: "second", value: 3 },
    ];

    expect(store.addEntries(entriesToAdd)).toBe(2);
    expect(store.getEntries()).toEqual(resultingEntries);
  });

  it("removes and returns an entry, then returns undefined if removed again", () => {
    const store = new GenericStore<RecordEntry, string>((entry) => entry.id);
    const entry = { id: "removed", value: 5 };
    store.addEntry(entry);

    expect(store.removeEntry("removed")).toEqual(entry);
    expect(store.removeEntry("removed")).toBeUndefined();
    expect(store.hasKey("removed")).toBe(false);
    expect(store.getCount()).toBe(0);
  });

  it("reaches the no-addition limit after consecutive add calls that add nothing", () => {
    const store = new GenericStore<string, string>((entry) => entry, 2);

    expect(store.addEntry("one")).toBe(true);
    expect(store.noNewAdditionLimitReached()).toBe(false);
    expect(store.addEntry("one")).toBe(false);
    expect(store.noNewAdditionLimitReached()).toBe(false);
    expect(store.addEntries([])).toBe(0);
    expect(store.noNewAdditionLimitReached()).toBe(true);
  });

  it("starts counting no-addition calls only after the first entry is added", () => {
    const store = new GenericStore<string, string>((entry) => entry, 2);

    expect(store.addEntries([])).toBe(0);
    expect(store.addEntries([])).toBe(0);
    expect(store.noNewAdditionLimitReached()).toBe(false);

    expect(store.addEntry("first")).toBe(true);
    expect(store.addEntry("first")).toBe(false);
    expect(store.noNewAdditionLimitReached()).toBe(false);
    expect(store.addEntries([])).toBe(0);
    expect(store.noNewAdditionLimitReached()).toBe(true);
  });

  it("resets the no-addition limit when a new entry is added", () => {
    const store = new GenericStore<string, string>((entry) => entry, 2);

    store.addEntry("one");
    store.addEntry("one");
    expect(store.noNewAdditionLimitReached()).toBe(false);
    store.addEntries([]);
    expect(store.noNewAdditionLimitReached()).toBe(true);

    expect(store.addEntry("two")).toBe(true);
    expect(store.noNewAdditionLimitReached()).toBe(false);
  });

  it("does not reach a no-addition limit when no limit is configured", () => {
    const store = new GenericStore<string, string>((entry) => entry);

    store.addEntries([]);
    store.addEntries([]);

    expect(store.noNewAdditionLimitReached()).toBe(false);
  });
});
