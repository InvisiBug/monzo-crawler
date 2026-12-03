import { describe, expect, it } from "@jest/globals";
import { urlSeen, isValidUrl } from "../functions";

describe("urlSeen", () => {
  const hostname = "crawlme.monzo.com";

  it("returns false if the url isn't valid", () => {
    const url = "https://someurl.com";

    const validURLs = ["https://crawlme.monzo.com/about.html"];

    expect(urlSeen(url, validURLs, hostname)).toBeFalsy();
  });

  it("returns true if the url is valid and hasn't been visited", () => {
    const url = "https://crawlme.monzo.com/index.html";

    const validURLs = ["https://crawlme.monzo.com/about.html"];

    expect(urlSeen(url, validURLs, hostname)).toBeTruthy();
  });

  it("returns false if the url is valid and has been visited", () => {
    const url = "https://crawlme.monzo.com/index.html";

    const validURLs = ["https://crawlme.monzo.com/index.html"];

    expect(urlSeen(url, validURLs, hostname)).toBeFalsy();
  });
});

describe.only("isValidUrl", () => {
  const hostname = "crawlme.monzo.com";

  it("returns true if the link is within the domain of this site", () => {
    const url = "https://crawlme.monzo.com/index.html";

    expect(isValidUrl(url, hostname)).toBeTruthy();
  });

  it("returns false if the link is not within the domain of this site", () => {
    const url = "https://facebook.com";

    expect(isValidUrl(url, hostname)).toBeFalsy();
  });

  it("returns false if the link is malformed", () => {
    const url = "a bad link .com";

    expect(isValidUrl(url, hostname)).toBeFalsy();
  });
});
