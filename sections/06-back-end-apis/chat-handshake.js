import { decodeFrame, encodeTextFrame, websocketAccept } from '../../src/ws-handshake.js';

export function echoFrame(text) {
  const accept = websocketAccept('dGhlIHNhbXBsZSBub25jZQ==');
  const frame = encodeTextFrame(text);
  const decoded = decodeFrame(frame);
  if (decoded.opcode !== 1 || !decoded.fin) throw new Error('Expected a complete text frame');
  return { accept, frame, text: decoded.text };
}
