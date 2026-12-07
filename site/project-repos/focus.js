// Per-application deep links: project-repos/?focus=typescript shows the matching repositories and certificates.
// Without JavaScript the page simply shows everything. The pure functions are exported for tests.

export function normalizeFocus(value) {
  const text = String(value ?? '').trim().toLowerCase();
  return /^[a-z0-9-]{1,32}$/.test(text) ? text : '';
}

const words = value => String(value ?? '').toLowerCase().split(/\s+/).filter(Boolean);

// tags: [{ tag, label, stack: [lower-case names], sections: [codes] }]
// repos: [{ stack: [lower-case names], section }], groups: [{ section }], certs: [{ section }]
export function planFocus({ tags, repos, groups, certs, focus }) {
  const tag = tags.find(item => item.tag === focus);
  if (!tag) return { known: false, tag: null, repos: repos.map(() => true), groups: groups.map(() => true), certs: certs.map(() => false), counts: { repos: repos.length, certs: 0 } };
  const repoShown = repos.map(repo => repo.stack.some(name => tag.stack.includes(name)));
  const groupShown = groups.map(group => tag.sections.includes(group.section) || repos.some((repo, index) => repoShown[index] && repo.section === group.section));
  const certShown = certs.map(cert => tag.sections.includes(cert.section));
  return { known: true, tag, repos: repoShown, groups: groupShown, certs: certShown, counts: { repos: repoShown.filter(Boolean).length, certs: certShown.filter(Boolean).length } };
}

export function describeFocus(plan, focus) {
  if (!focus) return '';
  if (!plan.known) return `There is no focus called “${focus}”. Showing all repositories.`;
  const repoWord = plan.counts.repos === 1 ? 'repository' : 'repositories';
  const certWord = plan.counts.certs === 1 ? 'certificate' : 'certificates';
  return `Focus: ${plan.tag.label}. Showing ${plan.counts.repos} ${repoWord} and ${plan.counts.certs} ${certWord}.`;
}

// doc is a Document, or any object with querySelector and querySelectorAll.
export function applyFocus(doc, search) {
  const focus = normalizeFocus(new URLSearchParams(search).get('focus'));
  const bar = doc.querySelector('#focus-bar');
  if (!bar) return null;
  const links = [...doc.querySelectorAll('[data-focus-tag]')];
  const tags = links.map(link => ({ tag: link.dataset.focusTag, label: link.textContent.trim(), stack: words(link.dataset.stack), sections: String(link.dataset.sections ?? '').split(/\s+/).filter(Boolean) }));
  const repoNodes = [...doc.querySelectorAll('[data-repo]')];
  const groupNodes = [...doc.querySelectorAll('[data-group]')];
  const certNodes = [...doc.querySelectorAll('[data-cert-section]')];
  const plan = planFocus({
    tags,
    focus,
    repos: repoNodes.map(node => ({ stack: words(node.dataset.stack), section: node.dataset.section })),
    groups: groupNodes.map(node => ({ section: node.dataset.group })),
    certs: certNodes.map(node => ({ section: node.dataset.certSection }))
  });
  repoNodes.forEach((node, index) => { node.hidden = !plan.repos[index]; });
  groupNodes.forEach((node, index) => { node.hidden = !plan.groups[index]; });
  certNodes.forEach((node, index) => { node.hidden = !plan.certs[index]; });
  const certSection = doc.querySelector('#focus-certs');
  if (certSection) certSection.hidden = !(plan.known && plan.counts.certs > 0);
  links.forEach(link => {
    if (plan.known && link.dataset.focusTag === focus) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  const message = describeFocus(plan, focus);
  bar.hidden = !message;
  const text = doc.querySelector('#focus-message');
  if (text) text.textContent = message;
  return plan;
}

if (typeof document !== 'undefined') applyFocus(document, location.search);
