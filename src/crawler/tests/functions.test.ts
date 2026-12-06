import { afterEach, describe, expect, it, jest } from "@jest/globals";
import axios, { type AxiosResponse } from "axios";
import { fetchPage, extractLinksFromHtml, extractQuotesFromHtml, generatePageHash, normalizeLink } from "../functions.js";

describe("fetchPage", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the body from the mocked HTTP response", async () => {
    const url = "https://crawlme.monzo.com/about.html";
    const mockedHtml = `
    <html>
      <body>Mock page</body>
    </html>`;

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

  it("propagates a request error", async () => {
    const error = new Error("Network unavailable");
    jest.spyOn(axios, "get").mockRejectedValue(error);

    await expect(fetchPage("https://crawlme.monzo.com/")).rejects.toBe(error);
  });
});

describe("extractLinksFromHtml", () => {
  const url = "https://someURL.com";

  it("returns a single normalised link found in the body", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page
        <a href="alink.html">Home</a>
      </body>
    </html>`;

    expect(extractLinksFromHtml(mockedHtml, url)).toEqual(["https://someurl.com/alink.html"]);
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

    expect(extractLinksFromHtml(mockedHtml, url)).toEqual(["https://someurl.com/alink.html", "https://someurl.com/anotherlink.html"]);
  });

  it("returns nothing when a link isn't present", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page with no link
      </body>
    </html>`;

    expect(extractLinksFromHtml(mockedHtml, url)).toEqual([]);
  });

  it("returns nothing when a link isn't http or https", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page with no link
        <a href="mailto://anotherlink.html">Home</a>
      </body>
    </html>`;

    expect(extractLinksFromHtml(mockedHtml, url)).toEqual([]);
  });

  it("returns a link to an external site", () => {
    const mockedHtml = `
    <html>
      <body>
        Mock page with no link
        <a href="https://facebook.com">Home</a>
      </body>
    </html>`;

    expect(extractLinksFromHtml(mockedHtml, url)).toEqual(["https://facebook.com/"]);
  });

  it("resolves root-relative links and removes fragments", () => {
    const html = `
      <a href="/category/books">Books</a>
      <a href="/category/books#page-2">Same page with fragment</a>
      <a href="#top">Page fragment</a>
    `;

    expect(extractLinksFromHtml(html, "https://someurl.com/catalogue/")).toEqual([
      "https://someurl.com/category/books",
      "https://someurl.com/category/books#page-2",
    ]);
  });

  it("deduplicates identical normalized URLs while preserving their order", () => {
    const html = `
      <a href="/page">First</a>
      <a href="https://someurl.com/page">Duplicate</a>
      <a href="/other">Other</a>
    `;

    expect(extractLinksFromHtml(html, url)).toEqual(["https://someurl.com/page", "https://someurl.com/other"]);
  });

  it("ignores empty href values and unsupported protocols", () => {
    const html = `
      <a href="">Empty</a>
      <a href="javascript:alert(1)">Script</a>
      <a href="mailto:test@example.com">Email</a>
      <a href="tel:+123456789">Phone</a>
    `;

    expect(extractLinksFromHtml(html, url)).toEqual([]);
  });
});

describe("normalizeLink", () => {
  const host = "https://somehost.com";

  it("returns a valid normalized link", () => {
    const foundLink = "alink.html";
    expect(normalizeLink(foundLink, host)).toEqual("https://somehost.com/alink.html");
  });

  it("returns null for unsupported protocols", () => {
    expect(normalizeLink("mailto:test@example.com", host)).toBeNull();
    expect(normalizeLink("javascript:alert(1)", host)).toBeNull();
  });

  it("returns null when the base URL is invalid", () => {
    expect(normalizeLink("/page", "not a URL")).toBeNull();
  });

  it("normalizes absolute URLs and preserves query strings and fragments", () => {
    expect(normalizeLink("https://another.example/page?q=1#top", host)).toBe("https://another.example/page?q=1#top");
  });
});

describe("extractQuotesFromHtml", () => {
  it("extracts straight and curly quoted text", () => {
    const html = `<body>
      <p>"A straight quote." and “A curly quote.”</p>
    </body>`;

    expect(extractQuotesFromHtml(html)).toEqual(["A straight quote.", "A curly quote."]);
  });

  it("trims quotes and ignores empty matches", () => {
    const html = `<body><p>"  Keep this.  " “   ” ""</p></body>`;

    expect(extractQuotesFromHtml(html)).toEqual(["Keep this."]);
  });

  it("does not extract quoted text from script, style, or noscript elements", () => {
    const html = `<body>
      <p>“Visible quote.”</p>
      <script>"Script quote."</script>
      <style>"Style quote."</style>
      <noscript>“Fallback quote.”</noscript>
    </body>`;

    expect(extractQuotesFromHtml(html)).toEqual(["Visible quote."]);
  });

  it("returns an empty list when no quote is found", () => {
    expect(extractQuotesFromHtml("<body>No quoted text</body>")).toEqual([]);
  });
});

describe("generatePageHash", () => {
  it("returns the same hash for the same page", () => {
    expect(generatePageHash("<html>page</html>")).toBe(generatePageHash("<html>page</html>"));
  });

  it("returns a different hash for different page contents", () => {
    expect(generatePageHash("first page")).not.toBe(generatePageHash("second page"));
  });

  it("returns zero for an empty page", () => {
    expect(generatePageHash("")).toBe(0);
  });

  it("keeps the result within the signed 32-bit integer range", () => {
    const hash = generatePageHash("a".repeat(1000));

    expect(Number.isInteger(hash)).toBe(true);
    expect(hash).toBeGreaterThanOrEqual(-2_147_483_648);
    expect(hash).toBeLessThanOrEqual(2_147_483_647);
  });
});
