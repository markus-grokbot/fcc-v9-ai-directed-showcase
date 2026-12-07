// Generic certificate drawing (D-44). Colours, type and spacing come only from CSS
// custom properties so the art follows content/design-tokens.json. The wording is
// generic: it does not copy a course provider's logo, mark, signature or QR code.
import { escapeHtml } from './escape.js';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function formatCertDate(iso) {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(iso);
  if (!match) throw new TypeError(`Invalid date ${iso}`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new TypeError(`Invalid date ${iso}`);
  }
  return `${day} ${months[month - 1]} ${year}`;
}

function artId(id) {
  const safe = String(id).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
  if (!safe) throw new TypeError('Certificate id must contain a letter or digit');
  return safe;
}

// Inline SVG for one earned certificate. The verify URL is not drawn in the art;
// the caller places it beside the figure.
export function renderCertificate({ holder, section, date, id }) {
  const h = escapeHtml;
  const when = formatCertDate(date);
  const markId = artId(id);
  return `<svg class="certificate-art" viewBox="0 0 400 280" role="img" aria-labelledby="cert-title-${markId} cert-desc-${markId}">
  <title id="cert-title-${markId}">Certificate: ${h(section)}</title>
  <desc id="cert-desc-${markId}">Generic illustration for ${h(holder)}: successfully completed the Developer Certification. ${h(section)}, ${h(when)}.</desc>
  <defs>
    <pattern id="cert-grid-${markId}" width="28" height="24" patternUnits="userSpaceOnUse">
      <path d="M14 0 28 12 14 24 0 12 Z" fill="none" stroke="var(--color-cert-pattern)" stroke-width="0.7"/>
      <path d="M28 0 42 12 28 24 14 12 Z" fill="none" stroke="var(--color-cert-pattern)" stroke-width="0.7"/>
      <path d="M0 0 14 12 0 24 -14 12 Z" fill="none" stroke="var(--color-cert-pattern)" stroke-width="0.7"/>
    </pattern>
  </defs>
  <rect x="4" y="4" width="392" height="272" fill="var(--color-cert-paper)" stroke="var(--color-cert-frame)" stroke-width="6"/>
  <rect x="12" y="12" width="376" height="256" fill="none" stroke="var(--color-cert-frame)" stroke-width="2"/>
  <rect x="13" y="13" width="374" height="254" fill="url(#cert-grid-${markId})"/>
  <rect x="13" y="13" width="374" height="47" fill="var(--color-cert-banner)"/>
  <text x="200" y="44" text-anchor="middle" fill="var(--color-cert-banner-text)" font-family="var(--font-mono)" font-size="15" letter-spacing="0.18em">CERTIFICATE</text>
  <text x="200" y="84" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="11">This certifies that</text>
  <text x="200" y="114" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="${holder.length > 22 ? 16 : 22}" font-weight="700">${h(holder)}</text>
  <text x="200" y="136" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="11">successfully completed the</text>
  <text x="200" y="164" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="16" font-weight="700">Developer Certification</text>
  <text x="200" y="188" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="12">${h(section)}</text>
  <text x="200" y="206" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="12">${h(when)}</text>
  <path d="M70 236 H170" fill="none" stroke="var(--color-cert-line)" stroke-width="1"/>
  <path d="M78 230 C 96 218, 120 232, 148 228" fill="none" stroke="var(--color-cert-line)" stroke-width="1.2"/>
  <text x="120" y="250" text-anchor="middle" fill="var(--color-cert-ink)" font-family="var(--font-sans)" font-size="11">Signature</text>
  <g transform="translate(318,236)" fill="var(--color-cert-ribbon)" stroke="var(--color-cert-paper)" stroke-width="1">
    <polygon points="-12,8 -6,8 -8,28 -12,24"/>
    <polygon points="12,8 6,8 8,28 12,24"/>
    <circle r="16"/>
    <circle r="10" fill="none" stroke="var(--color-cert-paper)" stroke-width="1.5"/>
  </g>
</svg>`;
}
