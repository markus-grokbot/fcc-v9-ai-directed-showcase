/** Track step time against an injectable millisecond clock. */
export class PadTimer {
  constructor(clock = () => Date.now()) { this.clock = clock; this.running = null; this.startedAt = null; this.entries = [] }
  /** Start a named job step, stopping any active step first. */
  start(job, step) { if (this.running) this.stop(); this.running = { job, step }; this.startedAt = this.clock() }
  /** Stop the active step and record its elapsed time, or return null. */
  stop() { if (!this.running) return null; const entry = { ...this.running, elapsedMs: Math.max(0, this.clock() - this.startedAt) }; this.entries.push(entry); this.running = null; this.startedAt = null; return { ...entry } }
  /** Return logged milliseconds for one job. */
  total(job) { return this.entries.filter((entry) => entry.job === job).reduce((sum, entry) => sum + entry.elapsedMs, 0) }
  /** Return a defensive copy of the log. */
  log() { return this.entries.map((entry) => ({ ...entry })) }
  /** Clear the running step and all entries. */
  reset() { this.running = null; this.startedAt = null; this.entries = [] }
}
