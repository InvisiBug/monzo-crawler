import { GenericStore } from "@/stores/genericStore";
import type { Config } from "@/types";

/** Stores unique, non-empty quotes extracted by crawlers. */
export class QuoteStore extends GenericStore<string, string> {
  public constructor(config: Config) {
    super((quote) => quote, config.options.storeRetryLimits.quotes);
  }

  public addQuotes(quotes: string[] | undefined): number {
    // Remove whitespace and drop any quote that was entirely whitespace
    const normalizedQuotes = (quotes ?? []).map((quote) => quote.trim()).filter((quote) => quote.length > 0);

    return this.addEntries(normalizedQuotes);
  }
}
