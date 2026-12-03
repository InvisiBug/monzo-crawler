import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import { fetchPage, extractUrlsFromHtml, normalizeUrl } from "../functions.js";

describe("fetchPage", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the body from the mocked HTTP response", async () => {
    const url = "https://crawlme.monzo.com/about.html";
    const mockedHtml = "<html><body>Mock page</body></html>";
    const mockedResponse = {
      data: mockedHtml,
    } as unknown as AxiosResponse<string>;

    const getSpy = jest.spyOn(axios, "get").mockResolvedValue(mockedResponse);

    await expect(fetchPage(url)).resolves.toBe(mockedHtml);

    expect(getSpy).toHaveBeenCalledWith(
      url,
      expect.objectContaining({
        responseType: "text",
        headers: {
          Accept: "text/html,application/xhtml+xml",
          "User-Agent": "monzo-crawler-test/1.0",
        },
      }),
    );
  });
});

describe("extractUrlsFromHtml", () => {
  const url = "https://someURL.com";

  it("returns a single normalised link found in the body", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page
        <a href="alink.html">Home</a>
      </body>
    </html>`;

    expect(extractUrlsFromHtml(mockedHtml, url)).toEqual(["https://someurl.com/alink.html"]);
  });

  it("returns all normalised links found in the body", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page
        <a href="alink.html">Home</a>
        <a href="anotherlink.html">Home</a>
      </body>
    </html>`;
    console.log(extractUrlsFromHtml(mockedHtml, url));

    expect(extractUrlsFromHtml(mockedHtml, url)).toEqual(["https://someurl.com/alink.html", "https://someurl.com/anotherlink.html"]);
  });

  it("returns nothing when a link isn't present", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page with no link
      </body>
    </html>`;

    expect(extractUrlsFromHtml(mockedHtml, url)).toEqual([]);
  });

  it("returns nothing when a link isn't http or https", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page with no link
        <a href="mailto://anotherlink.html">Home</a>
      </body>
    </html>`;

    expect(extractUrlsFromHtml(mockedHtml, url)).toEqual([]);
  });

  it.only("returns a link to an external site", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page with no link
        <a href="https://facebook.com">Home</a>
      </body>
    </html>`;

    expect(extractUrlsFromHtml(mockedHtml, url)).toEqual(["https://facebook.com/"]);
  });
});

describe("normalizeUrl", () => {
  const host = "https://somehost.com";

  it("returns a valid normalized link", () => {
    const foundLink = "alink.html";
    expect(normalizeUrl(foundLink, host)).toEqual("https://somehost.com/alink.html");
  });

  it("returns null when a link is outside the domain", () => {
    const foundLink = "mailto://alink.html";

    expect(normalizeUrl(foundLink, host)).toEqual(null);
  });
});
