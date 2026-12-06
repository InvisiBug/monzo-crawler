import { GenericStore } from "@/genericStore";

/** Stores unique, non-empty quotes extracted by crawlers. */
export class QuoteStore extends GenericStore<string, string> {
  public constructor() {
    super((quote) => quote);
  }

  public addQuotes(quotes: string[] | undefined): number {
    if (!quotes?.length) return 0;

    const normalizedQuotes = quotes
      .map((quote) => quote.trim())
      .filter((quote) => quote.length > 0);

    return this.addEntries(normalizedQuotes);
  }
}
