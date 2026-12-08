import axios from "axios";
import { load } from "cheerio";
import http from "node:http";
import https from "node:https";

const keepAliveAgent = {
  httpAgent: new http.Agent({ keepAlive: true }),
  httpsAgent: new https.Agent({ keepAlive: true }),
};

const requestOptions = {
  ...keepAliveAgent,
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

export const extractLinksFromHtml = (html: string, linkToCrawl: string): string[] => {
  const links = new Set<string>();
  const dom = load(html);

  for (const element of dom("a[href]").toArray()) {
    const foundLink = dom(element).attr("href");

    if (!foundLink || foundLink.startsWith("#")) {
      continue;
    }

    const normalizedLink = normalizeLink(foundLink, linkToCrawl);
    if (normalizedLink !== null) {
      links.add(normalizedLink);
    }
  }

  return [...links];
};

export const extractQuotesFromHtml = (html: string): string[] => {
  const dom = load(html);
  dom("script, style, noscript").remove();

  const text = dom("body").text();

  return [...text.matchAll(/"([^"]+)"|“([^”]+)”/g)].map((match) => (match[1] ?? match[2] ?? "").trim()).filter((quote) => quote.length > 0);
};

export const normalizeLink = (foundLink: string, urlToCrawl: string): string | null => {
  try {
    const link = new URL(foundLink, urlToCrawl);

    if (link.protocol !== "http:" && link.protocol !== "https:") {
      return null;
    }

    return link.href;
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
