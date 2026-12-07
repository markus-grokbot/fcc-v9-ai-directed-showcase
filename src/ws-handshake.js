import { createHash } from 'node:crypto';
// The protocol combines the client key with this fixed handshake GUID.
const MAGIC = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
export function websocketAccept(key) { return createHash('sha1').update(key + MAGIC).digest('base64'); }
export function encodeTextFrame(text) {
  const payload = Buffer.from(text); if (payload.length >= 65536) throw new RangeError('payload too large');
  const head = payload.length < 126 ? Buffer.from([0x81, payload.length]) : Buffer.from([0x81, 126, payload.length >> 8, payload.length & 255]);
  return Buffer.concat([head, payload]);
}
export function decodeFrame(frame) {
  const buffer = Buffer.from(frame);
  if (buffer.length < 2) throw new RangeError('truncated frame');
  const masked = Boolean(buffer[1] & 0x80);
  let length = buffer[1] & 127;
  let offset = 2;
  if (length === 126) {
    if (buffer.length < offset + 2) throw new RangeError('truncated frame');
    length = buffer.readUInt16BE(offset);
    offset += 2;
  } else if (length === 127) {
    throw new RangeError('large frame unsupported');
  }
  let mask;
  if (masked) {
    if (buffer.length < offset + 4) throw new RangeError('truncated mask');
    mask = buffer.subarray(offset, offset + 4);
    offset += 4;
  }
  if (buffer.length < offset + length) throw new RangeError('truncated frame');
  const payload = Buffer.from(buffer.subarray(offset, offset + length));
  if (masked) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
  return { fin: Boolean(buffer[0] & 0x80), opcode: buffer[0] & 15, masked, text: payload.toString('utf8') };
}
