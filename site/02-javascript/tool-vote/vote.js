/** A one-vote-per-voter poll with tied leaders. */
export class Poll {
  constructor(options) { this.options = [...options]; this.votes = new Map(); this.voters = new Set() }
  /** Record one vote, rejecting unknown options and repeat voters. */
  cast(voter, option) { if (!this.options.includes(option)) throw new RangeError('Unknown option'); if (this.voters.has(voter)) throw new Error('Voter has already voted'); this.voters.add(voter); this.votes.set(option, (this.votes.get(option) || 0) + 1) }
  /** Return each option and its current vote count. */
  tally() { return Object.fromEntries(this.options.map((option) => [option, this.votes.get(option) || 0])) }
  /** Return every option tied for the highest count; empty polls have no winners. */
  winners() { const tally = this.tally(), high = Math.max(0, ...Object.values(tally)); return high === 0 ? [] : Object.keys(tally).filter((option) => tally[option] === high) }
}
