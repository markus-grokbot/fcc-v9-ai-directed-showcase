// Progress of the December application cycle, derived from content/progress.json.
//
// The cycle is `slots` applications (12). Each application is worth 1/slots. An application's checklist is
// every improvement that is not dropped; its share is closed / checklist (0 when the checklist is empty).
// Progress is the sum of the shares divided by the number of slots. This is the same rule as the
// cycle_progress view in sections/05-relational-databases/progress.sql.

export const STATUSES = ['pending', 'open', 'in_progress', 'closed', 'dropped'];

// One entry per application slot: checklist size, closed count and share.
export function applicationShares({ cycle, applications, improvements }) {
  if (!Number.isInteger(cycle?.slots) || cycle.slots < 1) throw Error('cycle.slots must be a positive whole number');
  if (!Array.isArray(applications) || !Array.isArray(improvements)) throw Error('applications and improvements must be arrays');
  if (applications.length !== cycle.slots) throw Error(`Expected ${cycle.slots} application slots, found ${applications.length}`);
  for (const item of improvements) {
    if (!STATUSES.includes(item.status)) throw Error(`Unknown improvement status for improvement ${item.id}`);
  }
  return applications.map(application => {
    const checklist = improvements.filter(item => item.application === application.slot && item.status !== 'dropped');
    const closed = checklist.filter(item => item.status === 'closed').length;
    return {
      slot: application.slot,
      status: application.status,
      checklist: checklist.length,
      closed,
      share: checklist.length ? closed / checklist.length : 0,
      items: checklist.map(item => ({ id: item.id, title: item.title, status: item.status, scope: item.scope }))
    };
  });
}

// Overall figure. percent has one decimal, like the SQL view.
export function cycleProgress(data) {
  const shares = applicationShares(data);
  const slots = data.cycle.slots;
  const sum = shares.reduce((total, item) => total + item.share, 0);
  const closed = shares.reduce((total, item) => total + item.closed, 0);
  const checklist = shares.reduce((total, item) => total + item.checklist, 0);
  return { slots, closed, checklist, percent: Math.round((sum / slots) * 1000) / 10, shares };
}
