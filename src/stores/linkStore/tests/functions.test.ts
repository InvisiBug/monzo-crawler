import { describe, expect, it } from "@jest/globals";
import { isValidLink } from "../functions";

describe("isValidLink", () => {
  it("accepts an absolute link with the expected hostname", () => {
    expect(isValidLink("https://quotes.example.com/page/2", "quotes.example.com")).toBe(true);
  });

  it("rejects a link with a different hostname", () => {
    expect(isValidLink("https://other.example.com/page", "quotes.example.com")).toBe(false);
  });

  it("rejects malformed or relative links", () => {
    expect(isValidLink("not a link", "quotes.example.com")).toBe(false);
    expect(isValidLink("/page/2", "quotes.example.com")).toBe(false);
  });

  it("compares normalized hostnames", () => {
    expect(isValidLink("https://QUOTES.EXAMPLE.COM/page", "quotes.example.com")).toBe(true);
  });
});
