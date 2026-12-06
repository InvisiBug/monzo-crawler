export class GenericStore<T, K> {
  private entries = new Map<K, T>();
  private noNewAdditionCounter = 0;
  private haltedDueToNoNewAdditions = false;
  private hasUpdatedThisRun = false;

  public constructor(
    private readonly getKey: (entry: T) => K,
    private readonly noNewAdditionLimit?: number,
  ) {}

  public getEntries(): T[] {
    return [...this.entries.values()];
  }

  public getCount(): number {
    return this.entries.size;
  }

  public hasKey(key: K): boolean {
    return this.entries.has(key);
  }

  public getEntry(key: K): T | undefined {
    return this.entries.get(key);
  }

  public removeEntry(key: K): T | undefined {
    const entry = this.entries.get(key);
    this.entries.delete(key);
    return entry;
  }

  public noNewAdditionLimitReached(): boolean {
    return this.haltedDueToNoNewAdditions;
  }

  public addEntry(entry: T): boolean {
    return this.addEntries([entry]) > 0;
  }

  /*
    Base "add" function for all stores, checks happen her to make sure new entries are unique
  */
  public addEntries(entries: Iterable<T>): number {
    let addedCount = 0;

    for (const entry of entries) {
      const key = this.getKey(entry);
      if (this.entries.has(key)) continue;

      this.entries.set(key, entry);
      addedCount++;
    }

    if (addedCount === 0) {
      this.recordNoAddition();
    } else {
      this.hasUpdatedThisRun = true;
      this.noNewAdditionCounter = 0;
      this.haltedDueToNoNewAdditions = false;
    }

    return addedCount;
  }

  protected recordNoAddition(): void {
    // Don't halt a store that has never received any entries in this run.
    if (!this.hasUpdatedThisRun) return;

    this.noNewAdditionCounter++;
    if (this.noNewAdditionLimit !== undefined && this.noNewAdditionCounter >= this.noNewAdditionLimit) {
      this.haltedDueToNoNewAdditions = true;
    }
  }
}
