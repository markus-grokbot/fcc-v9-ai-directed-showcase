import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createApp } from './app.js';

const data = JSON.parse(await readFile(new URL('../../site/data/workshop.json', import.meta.url), 'utf8'));
// No built-in default secret: without WORKSHOP_SECRET a random one is made per run, so tokens do not survive a restart.
const secret = process.env.WORKSHOP_SECRET || randomBytes(32).toString('hex');
const port = Number(process.env.PORT || 3000);
const server = createServer(createApp({ data, secret }));
server.listen(port, '127.0.0.1', () => console.log(`Workshop API listening on http://127.0.0.1:${port}`));
