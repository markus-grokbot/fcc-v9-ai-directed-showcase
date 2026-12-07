import { createHmac, timingSafeEqual } from 'node:crypto';

const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const decode = value => JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));

export function signToken(payload, secret, { now = Math.floor(Date.now() / 1000), expiresIn = 3600, notBefore = 0 } = {}) {
  if (!secret) throw new TypeError('secret is required');
  const body = { ...payload, iat: now, exp: now + expiresIn };
  if (notBefore) body.nbf = now + notBefore;
  const input = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(body)}`;
  return `${input}.${createHmac('sha256', secret).update(input).digest('base64url')}`;
}

export function verifyToken(token, secret, { now = Math.floor(Date.now() / 1000) } = {}) {
  try {
    if (typeof token !== 'string' || typeof secret !== 'string') throw new Error('invalid token');
    const parts = token.split('.');
    if (parts.length !== 3) throw new Error('invalid token');
    const [head, body, signature] = parts;
    const header = decode(head);
    if (header.alg !== 'HS256') throw new Error('unsupported algorithm');
    const expected = Buffer.from(createHmac('sha256', secret).update(`${head}.${body}`).digest('base64url'));
    const actual = Buffer.from(signature);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error('invalid signature');
    const payload = decode(body);
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new Error('invalid payload');
    if (typeof payload.exp !== 'number' || !Number.isFinite(payload.exp)) throw new Error('missing exp');
    if (now >= payload.exp) throw new Error('expired');
    if (payload.nbf !== undefined && (typeof payload.nbf !== 'number' || !Number.isFinite(payload.nbf))) throw new Error('invalid nbf');
    if (typeof payload.nbf === 'number' && now < payload.nbf) throw new Error('not yet valid');
    return { header, payload };
  } catch (error) { throw new Error(`token rejected: ${error.message}`); }
}
