import { pick } from './i18n.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
export function renderItemCard(item, lang = 'en') {
  const title = escapeHtml(pick(item.title, lang));
  const summary = escapeHtml(pick(item.summary, lang));
  return `<article><h2>${title}</h2><p>${summary}</p></article>`;
}
