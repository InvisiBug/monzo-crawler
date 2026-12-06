import axios from "axios";
import { load } from "cheerio";

const requestOptions = {
  timeout: 10_000,
  validateStatus: (status: number): boolean => status < 400,
  maxRedirects: 0,
};

export const fetchPage = async (url: string): Promise<string> => {
  const response = await axios.get<string>(url, {
    ...requestOptions,
    responseType: "text",
    headers: {
      Accept: "text/html,application/xhtml+xml",
      "User-Agent": "monzo-crawler-test/1.0",
    },
  });

  return response.data;
};

export const extractUrlsFromHtml = (html: string, urlToCrawl: string): string[] => {
  const urls = new Set<string>();
  const dom = load(html);

  for (const element of dom("a[href]").toArray()) {
    const foundLink = dom(element).attr("href");

    if (!foundLink || foundLink.startsWith("#")) {
      continue;
    }

    const normalizedUrl = normalizeUrl(foundLink, urlToCrawl);
    if (normalizedUrl !== null) {
      urls.add(normalizedUrl);
    }
  }

  return [...urls];
};

export const extractQuotesFromHtml = (html: string): string[] => {
  const dom = load(html);
  dom("script, style, noscript").remove();

  const text = dom("body").text();

  return [...text.matchAll(/"([^"]+)"|“([^”]+)”/g)]
    .map((match) => (match[1] ?? match[2] ?? "").trim())
    .filter((quote) => quote.length > 0);
};

export const normalizeUrl = (foundLink: string, urlToCrawl: string): string | null => {
  try {
    const url = new URL(foundLink, urlToCrawl);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    return url.href;
  } catch {
    return null;
  }
};

export const generatePageHash = (page: string) => {
  let hash = 0;
  for (const char of page) {
    hash = (hash << 5) - hash + char.charCodeAt(0);
    hash |= 0; // Constrain to 32bit integer
  }
  return hash;
};
