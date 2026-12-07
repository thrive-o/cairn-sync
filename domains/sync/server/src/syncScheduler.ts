export interface SchedulerOptions {
  runCycle: () => Promise<void>;
  pollIntervalMs: number;
  debounceMs: number;
}

export class SyncScheduler {
  private running = false;
  private rerunRequested = false;
  private pollTimer?: ReturnType<typeof setInterval>;
  private debounceTimer?: ReturnType<typeof setTimeout>;

  constructor(private readonly options: SchedulerOptions) {}

  start(): void {
    this.pollTimer = setInterval(() => void this.requestNow(), this.options.pollIntervalMs);
    void this.requestNow();
  }

  stop(): void {
    clearInterval(this.pollTimer);
    clearTimeout(this.debounceTimer);
  }

  notifyLocalChange(): void {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => void this.requestNow(), this.options.debounceMs);
  }

  async requestNow(): Promise<void> {
    if (this.running) {
      this.rerunRequested = true;
      return;
    }
    this.running = true;
    try {
      await this.runUntilIdle();
    } finally {
      this.running = false;
    }
  }

  private async runUntilIdle(): Promise<void> {
    do {
      this.rerunRequested = false;
      await this.options.runCycle().catch(() => undefined);
    } while (this.rerunRequested);
  }
}
