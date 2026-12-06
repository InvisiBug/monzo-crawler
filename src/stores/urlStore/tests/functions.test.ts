import { describe, expect, it } from "@jest/globals";
import { isValidUrl } from "../functions";

describe("isValidUrl", () => {
  it("accepts an absolute URL with the expected hostname", () => {
    expect(isValidUrl("https://quotes.example.com/page/2", "quotes.example.com")).toBe(true);
  });

  it("rejects a URL with a different hostname", () => {
    expect(isValidUrl("https://other.example.com/page", "quotes.example.com")).toBe(false);
  });

  it("rejects malformed or relative URLs", () => {
    expect(isValidUrl("not a URL", "quotes.example.com")).toBe(false);
    expect(isValidUrl("/page/2", "quotes.example.com")).toBe(false);
  });

  it("compares normalized hostnames", () => {
    expect(isValidUrl("https://QUOTES.EXAMPLE.COM/page", "quotes.example.com")).toBe(true);
  });
});
