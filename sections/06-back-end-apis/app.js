import { can, roles } from '../../src/authz.js';
import { escapeHtml } from '../../src/escape.js';
import { signToken, verifyToken } from '../../src/token.js';

const profiles = {
  'crew-lead': { title: 'Crew lead', description: 'Coordinates safe work and keeps each job moving.' },
  'bench-worker': { title: 'Bench worker', description: 'Shapes materials and maintains careful joinery.' },
  apprentice: { title: 'Apprentice', description: 'Learns workshop skills through guided practice.' }
};
const json = (res, status, value, extra = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extra });
  res.end(status === 204 ? undefined : JSON.stringify(value));
};
const isJson = req => (req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase() === 'application/json';
const readBody = req => new Promise((resolve, reject) => {
  let tooLarge = false;
  const chunks = []; let size = 0;
  req.on('data', chunk => { size += chunk.length; if (size > 2048) { tooLarge = true; return; } chunks.push(chunk); });
  req.on('end', () => {
    const raw = Buffer.concat(chunks).toString('utf8');
    if (tooLarge) return reject(Object.assign(new Error('Body too large'), { status: 413 }));
    try { resolve(raw ? JSON.parse(raw) : {}); } catch { reject(Object.assign(new Error('Invalid JSON'), { status: 400 })); }
  });
  req.on('error', reject);
});

export function createApp({ data, secret, now = () => Date.now() }) {
  if (!data || !Array.isArray(data.materials) || !Array.isArray(data.tools) || !Array.isArray(data.jobs)) throw new TypeError('data must contain materials, tools, and jobs arrays');
  if (!secret) throw new TypeError('secret is required');
  const loans = new Map();
  const app = async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname;
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    const methodNotAllowed = allow => json(res, 405, { error: 'Method Not Allowed' }, { Allow: allow });
    const auth = () => {
      const match = /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '');
      if (!match) return null;
      try {
        const { payload } = verifyToken(match[1], secret, { now: Math.floor(now() / 1000) });
        return roles.includes(payload.role) ? payload.role : null;
      } catch { return null; }
    };
    try {
      if (path === '/api/health') return req.method === 'GET' ? json(res, 200, { ok: true }) : methodNotAllowed('GET');
      if (path === '/api/materials') {
        if (req.method !== 'GET') return methodNotAllowed('GET');
        const status = url.searchParams.get('status');
        if (status && !['in stock', 'low', 'out'].includes(status)) return json(res, 400, { error: 'Unknown material status' });
        return json(res, 200, status ? data.materials.filter(item => item.status === status) : data.materials);
      }
      let match = path.match(/^\/api\/materials\/([^/]+)$/);
      if (match) {
        if (req.method !== 'GET') return methodNotAllowed('GET');
        const item = data.materials.find(value => value.name.toLowerCase() === decodeURIComponent(match[1]).toLowerCase());
        return item ? json(res, 200, item) : json(res, 404, { error: 'Material not found' });
      }
      if (path === '/api/tools') return req.method === 'GET' ? json(res, 200, data.tools) : methodNotAllowed('GET');
      if (path === '/api/jobs') return req.method === 'GET' ? json(res, 200, data.jobs) : methodNotAllowed('GET');
      match = path.match(/^\/api\/date\/(.*)$/);
      if (match) {
        if (req.method !== 'GET') return methodNotAllowed('GET');
        const input = decodeURIComponent(match[1]);
        const date = input === '' ? new Date(now()) : /^-?\d+$/.test(input) ? new Date(Number(input)) : new Date(input);
        if (!Number.isFinite(date.getTime())) return json(res, 400, { error: 'Invalid Date' });
        return json(res, 200, { unix: date.getTime(), utc: date.toUTCString() });
      }
      match = path.match(/^\/crew\/([^/]+)$/);
      if (match) {
        if (req.method !== 'GET') return methodNotAllowed('GET');
        const key = decodeURIComponent(match[1]);
        const own = (map, name) => (map && Object.hasOwn(map, name) ? map[name] : undefined);
        const profile = own(data.profiles, key) || own(profiles, key);
        if (!profile) return json(res, 404, { error: 'Profile not found' });
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': "default-src 'none'; style-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" });
        return res.end(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(profile.title)}</title></head><body><main><h1>${escapeHtml(profile.title)}</h1><p>${escapeHtml(profile.description)}</p></main></body></html>`);
      }
      if (path === '/api/login') {
        if (req.method !== 'POST') return methodNotAllowed('POST');
        if (!isJson(req)) return json(res, 415, { error: 'Content-Type must be application/json' });
        const body = await readBody(req);
        if (!roles.includes(body.role)) return json(res, 422, { error: 'Validation failed', problems: ['role must be a recognized role'] });
        // Teaching stub only: this demo issues a role token without checking a password.
        const token = signToken({ role: body.role }, secret, { now: Math.floor(now() / 1000), expiresIn: 3600 });
        return json(res, 200, { token });
      }
      if (path === '/api/lend') {
        if (!['GET', 'POST'].includes(req.method)) return methodNotAllowed('GET, POST');
        const role = auth(); if (!role) return json(res, 401, { error: 'Unauthorized' });
        if (req.method === 'GET') return json(res, 200, [...loans.values()]);
        if (!can(role, 'edit')) return json(res, 403, { error: 'Forbidden' });
        if (!isJson(req)) return json(res, 415, { error: 'Content-Type must be application/json' });
        const body = await readBody(req); const problems = [];
        if (typeof body.tool !== 'string' || !data.tools.some(item => item.name === body.tool)) problems.push('tool must name a known tool');
        if (typeof body.borrower !== 'string' || !/^[a-z][a-z -]{1,39}$/i.test(body.borrower)) problems.push('borrower must be a short role label');
        if (problems.length) return json(res, 422, { error: 'Validation failed', problems });
        if (loans.has(body.tool)) return json(res, 409, { error: 'Tool is already lent' });
        const loan = { tool: body.tool, borrower: body.borrower, lentAt: new Date(now()).toISOString() };
        loans.set(body.tool, loan); return json(res, 201, loan);
      }
      match = path.match(/^\/api\/lend\/([^/]+)$/);
      if (match) {
        if (req.method !== 'DELETE') return methodNotAllowed('DELETE');
        const role = auth(); if (!role) return json(res, 401, { error: 'Unauthorized' });
        if (!can(role, 'delete')) return json(res, 403, { error: 'Forbidden' });
        const tool = decodeURIComponent(match[1]);
        if (!loans.has(tool)) return json(res, 404, { error: 'Loan not found' });
        loans.delete(tool); res.writeHead(204, { 'Cache-Control': 'no-store' }); return res.end();
      }
      return json(res, 404, { error: 'Not Found' });
    } catch (error) {
      if (error.status) return json(res, error.status, { error: error.message });
      return json(res, 400, { error: 'Bad Request' });
    }
  };
  return app;
}
